import { Request, Response, NextFunction } from 'express';
import { generateAuthToken } from '../../services/hms.service';
import { 
  validateRequestBody,
  validateNonEmptyString,
  wrapServiceCall,
  wrapServiceCallWithContext,
  validateEmail,
  validateStringLength,
  throwValidationError,
  throwNotFoundError,
  throwExternalServiceError
} from '../../utils/errors';
import logger from '../../utils/logger';
import {
  GenerateAuthTokenRequest,
  HMSWebhookEvent
} from '../../types/controller.types';
import {
  validateAuthTokenRequest,
  sendValidationError,
  sendSuccessResponse
} from '../helpers/validation.helpers';
import { 
  handleRecordingSuccess, 
  handleTranscriptionSuccess, 
  handleRecordingReady, 
  handleTranscriptionStarted,
  handleSessionOpen,
  handlePeerJoin,
  handlePeerLeave,
  handleRoomEnd,
  handleSessionClose
} from '../helpers/webhook.helpers';

/**
 * Generates HMS auth token for client SDKs to join a room
 */
export const generateAuthTokenHandler = async (
  req: Request<{}, {}, GenerateAuthTokenRequest>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    requestLogger.info('Starting auth token generation', {
      userId: req.body.userId,
      roomId: req.body.roomId,
      role: req.body.role
    });

    const { userId, roomId, role, issuedAt, notValidBefore, validForSeconds } = req.body;

    // Enhanced validation
    validateRequestBody(req.body, ['userId', 'roomId', 'role']);
    validateNonEmptyString(userId, 'userId');
    validateNonEmptyString(roomId, 'roomId');
    validateNonEmptyString(role, 'role');
    validateStringLength(userId, 1, 100, 'userId');
    validateStringLength(roomId, 1, 100, 'roomId');
    validateStringLength(role, 1, 50, 'role');

    // Validate role is one of the allowed values
    const allowedRoles = ['host', 'guest', 'viewer', 'hls-viewer'];
    if (!allowedRoles.includes(role)) {
      throwValidationError(`Invalid role. Must be one of: ${allowedRoles.join(', ')}`, {
        field: 'role',
        value: role,
        allowedValues: allowedRoles
      });
    }

    // Validate optional numeric parameters
    if (issuedAt !== undefined && (typeof issuedAt !== 'number' || issuedAt < 0)) {
      throwValidationError('issuedAt must be a positive number', { field: 'issuedAt', value: issuedAt });
    }
    if (notValidBefore !== undefined && (typeof notValidBefore !== 'number' || notValidBefore < 0)) {
      throwValidationError('notValidBefore must be a positive number', { field: 'notValidBefore', value: notValidBefore });
    }
    if (validForSeconds !== undefined && (typeof validForSeconds !== 'number' || validForSeconds <= 0)) {
      throwValidationError('validForSeconds must be a positive number', { field: 'validForSeconds', value: validForSeconds });
    }

    requestLogger.info('Validation passed, generating auth token');

    const tokenData = await wrapServiceCallWithContext(
      () => generateAuthToken({
        userId,
        roomId,
        role,
        issuedAt,
        notValidBefore,
        validForSeconds
      }),
      'HMS Auth Token Service',
      {
        timeout: 10000,
        retries: 2,
        context: { userId, roomId, role }
      }
    );

    requestLogger.info('Auth token generated successfully', {
      type: 'business',
      event: 'auth_token_generated',
      userId,
      roomId,
      role,
      tokenLength: tokenData?.token?.length || 0
    });

    sendSuccessResponse(res, 'Auth token generated successfully', {
      authToken: tokenData,
      userId,
      roomId,
      role
    });

  } catch (error) {
    requestLogger.error('Error in generateAuthToken', {
      operation: 'generateAuthToken',
      userId: req.body.userId,
      roomId: req.body.roomId,
      role: req.body.role,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * Handles HMS webhook events
 */
export const hmsWebhookHandler = async (
  req: Request<{}, {}, HMSWebhookEvent>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    const webhookEvent = req.body;
    
    // Validate webhook event structure
    if (!webhookEvent || typeof webhookEvent !== 'object') {
      throwValidationError('Invalid webhook event: must be an object');
    }
    
    if (!webhookEvent.type || typeof webhookEvent.type !== 'string') {
      throwValidationError('Invalid webhook event: type is required and must be a string');
    }
    
    if (!webhookEvent.id || typeof webhookEvent.id !== 'string') {
      throwValidationError('Invalid webhook event: id is required and must be a string');
    }
    
    requestLogger.info('Received HMS webhook event', {
      eventType: webhookEvent.type,
      eventId: webhookEvent.id,
      timestamp: webhookEvent.timestamp,
      hasData: !!webhookEvent.data
    });

    // Route to appropriate handler based on event type
    const eventHandlers: Record<string, (data: any) => Promise<void> | void> = {
      'beam.recording.success': handleRecordingSuccess,
      'recording.success': handleRecordingReady,
      'transcription.success': handleTranscriptionSuccess,
      'transcription.started.success': handleTranscriptionStarted,
      'session.open': handleSessionOpen,
      'session.open.success': handleSessionOpen, // Handle both session.open and session.open.success
      'peer.join': handlePeerJoin,
      'peer.join.success': handlePeerJoin, // Handle both peer.join and peer.join.success
      'peer.leave': handlePeerLeave,
      'peer.leave.success': handlePeerLeave, // Handle both peer.leave and peer.leave.success
      'room.end': handleRoomEnd,
      'room.end.success': handleRoomEnd, // Handle both room.end and room.end.success
      'session.close': handleSessionClose,
      'session.close.success': handleSessionClose // Handle both session.close and session.close.success
    };

    const handler = eventHandlers[webhookEvent.type];
    
    if (handler) {
      requestLogger.info('Processing webhook event', { eventType: webhookEvent.type });
      
      await wrapServiceCallWithContext(
        async () => {
          const result = handler(webhookEvent.data);
          if (result instanceof Promise) {
            await result;
          }
        },
        `HMS Webhook Handler: ${webhookEvent.type}`,
        {
          timeout: 30000,
          retries: 1,
          context: { 
            eventType: webhookEvent.type,
            eventId: webhookEvent.id 
          }
        }
      );
      
      requestLogger.info('Webhook processed successfully', {
        type: 'business',
        event: 'webhook_processed',
        eventType: webhookEvent.type,
        eventId: webhookEvent.id
      });
    } else {
      requestLogger.warn('Unhandled webhook event type', { 
        eventType: webhookEvent.type,
        eventId: webhookEvent.id 
      });
    }

    res.json({
      success: true,
      message: 'Webhook event received and processed',
      event_type: webhookEvent.type,
      event_id: webhookEvent.id
    });

  } catch (error) {
    requestLogger.error('Error in hmsWebhookHandler', {
      operation: 'hmsWebhookHandler',
      eventType: req.body?.type,
      eventId: req.body?.id,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};