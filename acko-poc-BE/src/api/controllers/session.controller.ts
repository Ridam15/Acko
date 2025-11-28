import { Request, Response, NextFunction } from 'express';
import {
  startCall,
  endCall,
  getSession,
  getActiveSessions,
  getLobbyQueue,
  cancelSession,
  getQueuePosition,
  calculateEstimatedWaitTime,
  uploadTranscription
} from '../../services/session.service';
import {
  StartCallRequest,
  EndCallRequest
} from '../../types/callSession.types';
import logger from '../../utils/logger';
import {
  validateRequestBody,
  validateNonEmptyString,
  validateStringLength,
  validateUUID,
  wrapServiceCallWithContext,
  throwValidationError,
  throwNotFoundError,
  throwBusinessLogicError
} from '../../utils/errors';

/**
 * Agent starts the call (move from lobby to active)
 */
export const startCallHandler = async (
  req: Request<{}, {}, StartCallRequest>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    const { sessionId, agentName, agentEmail } = req.body;

    requestLogger.info('Starting call session', {
      sessionId,
      agentName,
      agentEmail
    });

    // Enhanced validation
    validateRequestBody(req.body, ['sessionId', 'agentName']);
    validateNonEmptyString(sessionId, 'sessionId');
    validateNonEmptyString(agentName, 'agentName');
    validateStringLength(sessionId, 1, 100, 'sessionId');
    validateStringLength(agentName, 1, 100, 'agentName');

    // Validate sessionId format (should be UUID)
    try {
      validateUUID(sessionId, 'sessionId');
    } catch (error) {
      // If not UUID, still allow but log warning
      requestLogger.warn('Session ID is not a valid UUID format', { sessionId });
    }

    // Validate agent email if provided
    if (agentEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(agentEmail)) {
        throwValidationError('Invalid agent email format', { field: 'agentEmail', value: agentEmail });
      }
    }

    // Get the authenticated agent information
    const agent = req.user;
    if (!agent) {
      requestLogger.warn('Unauthorized call start attempt', { 
        type: 'security',
        event: 'unauthorized_call_start',
        sessionId, 
        agentName 
      });
      throw new Error('Authentication required');
    }

    requestLogger.info('Validation passed, starting call', {
      sessionId,
      agentName,
      authenticatedAgent: agent.email
    });

    const result = await wrapServiceCallWithContext(
      () => startCall({
        sessionId,
        agentName,
        agentEmail: agentEmail || agent.email
      }),
      'Session Start Call Service',
      {
        timeout: 15000,
        retries: 1,
        context: { sessionId, agentName }
      }
    );

    requestLogger.info('Call started successfully', {
      type: 'business',
      event: 'call_started',
      sessionId,
      agentName,
      agentEmail: agentEmail || agent.email
    });

    res.json({
      success: true,
      message: 'Call started successfully',
      data: result
    });

  } catch (error) {
    requestLogger.error('Error in startCallHandler', {
      operation: 'startCallHandler',
      sessionId: req.body?.sessionId,
      agentName: req.body?.agentName,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * End the call
 */
export const endCallHandler = async (
  req: Request<{}, {}, EndCallRequest>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    const { sessionId, reason } = req.body;

    requestLogger.info('Ending call session', {
      sessionId,
      reason: reason || 'No reason provided'
    });

    // Enhanced validation
    validateRequestBody(req.body, ['sessionId']);
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');

    // Validate reason if provided
    if (reason && typeof reason !== 'string') {
      throwValidationError('Reason must be a string', { field: 'reason', value: reason });
    }

    if (reason) {
      validateStringLength(reason, 1, 500, 'reason');
    }

    requestLogger.info('Validation passed, ending call');

    const result = await wrapServiceCallWithContext(
      () => endCall({
        sessionId,
        reason
      }),
      'Session End Call Service',
      {
        timeout: 10000,
        retries: 1,
        context: { sessionId, reason }
      }
    );

    requestLogger.info('Call ended successfully', {
      type: 'business',
      event: 'call_ended',
      sessionId,
      reason: reason || 'No reason provided'
    });

    res.json({
      success: true,
      message: 'Call ended successfully',
      data: result
    });

  } catch (error) {
    requestLogger.error('Error in endCallHandler', {
      operation: 'endCallHandler',
      sessionId: req.body?.sessionId,
      reason: req.body?.reason,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * Get session details by ID
 */
export const getSessionHandler = async (
  req: Request<{ sessionId: string }, {}, {}>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    const { sessionId } = req.params;

    requestLogger.info('Getting session details', { sessionId });

    // Enhanced validation
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');

    const session = await wrapServiceCallWithContext(
      async () => getSession(sessionId),
      'Session Get Service',
      {
        timeout: 5000,
        retries: 1,
        context: { sessionId }
      }
    );

    if (!session) {
      requestLogger.warn('Session not found', { sessionId });
      return res.status(404).json({
        success: false,
        error: { message: 'Session not found' }
      });
    }

    requestLogger.info('Session retrieved successfully', { 
      sessionId,
      status: (session as any).status,
      participantCount: (session as any).participants?.length || 0
    });

    res.json({
      success: true,
      data: session
    });

  } catch (error) {
    requestLogger.error('Error in getSessionHandler', {
      operation: 'getSessionHandler',
      sessionId: req.params?.sessionId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * Get all active sessions (for agent dashboard)
 */
export const getActiveSessionsHandler = async (
  req: Request<{}, {}, {}>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    requestLogger.info('Getting all active sessions');

    const sessions = await wrapServiceCallWithContext(
      async () => getActiveSessions(),
      'Session Get Active Service',
      {
        timeout: 5000,
        retries: 1
      }
    );

    requestLogger.info('Active sessions retrieved', { 
      sessionCount: (sessions as any).length,
      sessionIds: (sessions as any).map((s: any) => s.id)
    });

    res.json({
      success: true,
      data: { sessions }
    });

  } catch (error) {
    requestLogger.error('Error in getActiveSessionsHandler', {
      operation: 'getActiveSessionsHandler',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * Get lobby queue (sessions waiting for agent)
 */
export const getLobbyQueueHandler = async (
  req: Request<{}, {}, {}>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    requestLogger.info('Getting lobby queue');

    const queue = await getLobbyQueue();

    const enhancedQueue = queue.map((session, index) => {
      const position = index + 1;
      const estimatedWaitTime = calculateEstimatedWaitTime(session.id);
      
      // Calculate waiting time in seconds
      let waitingTime = 0;
      if (session.lobby.customerWaitingAt) {
        waitingTime = Math.floor((new Date().getTime() - session.lobby.customerWaitingAt.getTime()) / 1000);
      }
      
      return {
        ...session,
        position,
        estimatedWaitTime,
        waitingTime,
        totalInQueue: queue.length
      };
    });


    res.json({
      success: true,
      data: { 
        queue: enhancedQueue,
        totalInQueue: queue.length,
        lastUpdated: new Date().toISOString()
      }
    });


  } catch (error) {
    requestLogger.error('Error in getLobbyQueueHandler', {
      operation: 'getLobbyQueueHandler',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
};

/**
 * Cancel a session (customer or agent initiated)
 */
export const cancelSessionHandler = async (
  req: Request<{}, {}, { sessionId: string; reason: string }>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  try {
    
    const { sessionId, reason } = req.body;

    if (!sessionId?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Session ID is required' }
      });
    }

    if (!reason?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Reason is required' }
      });
    }

    requestLogger.info(`Cancelling session: ${sessionId}, reason: ${reason}`);

    const result = await cancelSession(sessionId, reason);

    res.json({
      success: true,
      message: 'Session cancelled successfully',
      data: result
    });

  } catch (error) {
    requestLogger.error('Error in cancelSessionHandler:');
    requestLogger.error(error);
    next(error);
  }
};

/**
 * Upload transcription text to GCS
 */
export const uploadTranscriptionHandler = async (
  req: Request<{}, {}, { sessionId: string; transcriptionText: string }>,
  res: Response,
  next: NextFunction
) => {
  const correlationId = req.correlationId;
  const requestLogger = logger.withCorrelation(correlationId || '');
  
  try {
    const { sessionId, transcriptionText } = req.body;

    requestLogger.info('Uploading transcription', {
      sessionId,
      textLength: transcriptionText?.length || 0
    });

    // Enhanced validation
    validateRequestBody(req.body, ['sessionId', 'transcriptionText']);
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');
    
    if (typeof transcriptionText !== 'string') {
      throwValidationError('Transcription text must be a string');
    }

    // Allow empty transcription (0-byte files are valid)
    const normalizedText = transcriptionText || '';

    requestLogger.info('Validation passed, uploading transcription');

    const result = await wrapServiceCallWithContext(
      () => uploadTranscription(sessionId, normalizedText),
      'Upload Transcription Service',
      {
        timeout: 60000, // 60 seconds for GCS upload
        retries: 1,
        context: { sessionId, textLength: normalizedText.length }
      }
    );

    if (!result.success) {
      requestLogger.error('Transcription upload failed', {
        sessionId,
        error: result.error
      });
      
      return res.status(500).json({
        success: false,
        message: 'Failed to upload transcription',
        error: result.error || 'Unknown error'
      });
    }

    requestLogger.info('Transcription uploaded successfully', {
      type: 'business',
      event: 'transcription_uploaded',
      sessionId,
      gcsPath: result.gcsPath
    });

    res.json({
      success: true,
      message: 'Transcription uploaded successfully',
      data: {
        gcsPath: result.gcsPath
      }
    });

  } catch (error) {
    requestLogger.error('Error in uploadTranscriptionHandler', {
      operation: 'uploadTranscriptionHandler',
      sessionId: req.body?.sessionId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    next(error);
  }
}; 