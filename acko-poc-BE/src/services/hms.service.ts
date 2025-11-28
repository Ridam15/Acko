import { SDK } from '@100mslive/server-sdk';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import config from '../config';
import logger from '../utils/logger';
import {
  throwExternalServiceError,
  throwConfigurationError,
  throwValidationError,
  throwTimeoutError,
  validateNonEmptyString,
  validateStringLength
} from '../utils/errors';

// Validate HMS configuration
if (!config.hms.accessKey || !config.hms.secret) {
  throwConfigurationError('HMS configuration is missing. Please check HMS_ACCESS_KEY and HMS_SECRET environment variables.', 'hms');
}

const hmsSDK = new SDK(
  config.hms.accessKey,
  config.hms.secret
);

// Service-specific logger with enhanced methods
const baseServiceLogger = logger.forService('HMS');
const serviceLogger = {
  info: baseServiceLogger.info.bind(baseServiceLogger),
  warn: baseServiceLogger.warn.bind(baseServiceLogger),
  error: baseServiceLogger.error.bind(baseServiceLogger),
  debug: baseServiceLogger.debug.bind(baseServiceLogger),
  trace: baseServiceLogger.trace.bind(baseServiceLogger),
  fatal: baseServiceLogger.fatal.bind(baseServiceLogger),
  logError: (error: Error, context: Record<string, any> = {}) => {
    logger.logError(error, { service: 'HMS', ...context });
  },
  logBusinessEvent: (event: string, data: Record<string, any> = {}) => {
    logger.logBusinessEvent(event, { service: 'HMS', ...data });
  }
};

// Interface for createRoom function parameters
interface CreateRoomParams {
  name: string;
  description?: string;
  template_id?: string;
  recording_info?: {
    enabled: boolean;
    upload_info?: {
      type: string;
      location: string;
      prefix?: string;
      options?: {
        region: string;
      };
      credentials?: {
        key: string;
        secret: string;
      };
    };
  };
}

/**
 * Creates a new HMS room with configurable options
 * @param params Object containing room configuration options
 * @returns Promise<Room.Object> The newly created room object
 */
export async function createRoom(params: CreateRoomParams) {
  const { name, description, template_id, recording_info } = params;
  
  try {
    // Input validation
    validateNonEmptyString(name, 'room name');
    validateStringLength(name, 1, 100, 'room name');
    
    if (description) {
      validateStringLength(description, 1, 500, 'description');
    }
    
    if (template_id) {
      validateNonEmptyString(template_id, 'template_id');
    }
    
    serviceLogger.info('Creating HMS room', { 
      name, 
      hasDescription: !!description,
      hasTemplate: !!template_id,
      recordingEnabled: recording_info?.enabled !== false
    });
    
    const roomOptions: any = {
      name,
      ...(description && { description }),
      ...(template_id && { template_id }),
      recording_info: recording_info || { enabled: true }
    };
    
    const room = await hmsSDK.rooms.create(roomOptions);
    
    serviceLogger.logBusinessEvent('hms_room_created', {
      roomId: room.id,
      roomName: room.name,
      roomCode: (room as any).room_code
    });
    
    return room;
    
  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'createRoom',
      roomName: name,
      hasDescription: !!description,
      hasTemplate: !!template_id
    });
    
    // Handle specific HMS errors
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        throwTimeoutError(`HMS room creation timed out for room: ${name}`, 30000, 'createRoom');
      } else if (error.message.includes('unauthorized') || error.message.includes('403')) {
        throwExternalServiceError(`HMS authentication failed: ${error.message}`, 'HMS');
      } else if (error.message.includes('already exists') || error.message.includes('409')) {
        throwExternalServiceError(`Room with name '${name}' already exists`, 'HMS');
      } else if (error.message.includes('invalid') || error.message.includes('400')) {
        throwValidationError(`Invalid room parameters: ${error.message}`);
      }
    }
    
    throwExternalServiceError(`Failed to create HMS room '${name}': ${error instanceof Error ? error.message : 'Unknown error'}`, 'HMS');
  }
}

// Interface for updateRoom function parameters
interface UpdateRoomParams {
  name?: string;
  description?: string;
  recording_info?: {
    enabled: boolean;
    upload_info?: {
      type: string;
      location: string;
      prefix?: string;
      options?: {
        region: string;
      };
      credentials?: {
        key: string;
        secret: string;
      };
    };
  };
}

/**
 * Updates an existing HMS room with new configuration
 * @param roomId The ID of the room to update
 * @param params Object containing room update options
 * @returns Promise<Room.Object> The updated room object
 */
export async function updateRoom(roomId: string, params: UpdateRoomParams) {
  try {
    // Input validation
    validateNonEmptyString(roomId, 'roomId');
    validateStringLength(roomId, 1, 100, 'roomId');
    
    if (params.name !== undefined) {
      validateNonEmptyString(params.name, 'name');
      validateStringLength(params.name, 1, 100, 'name');
    }
    
    if (params.description !== undefined) {
      validateStringLength(params.description, 1, 500, 'description');
    }
    
    serviceLogger.info('Updating HMS room', { 
      roomId,
      hasName: params.name !== undefined,
      hasDescription: params.description !== undefined,
      hasRecordingInfo: params.recording_info !== undefined
    });
    
    const updateOptions: any = {};
    if (params.name !== undefined) updateOptions.name = params.name;
    if (params.description !== undefined) updateOptions.description = params.description;
    if (params.recording_info !== undefined) updateOptions.recording_info = params.recording_info;
    
    const updatedRoom = await hmsSDK.rooms.update(roomId, updateOptions);
    
    serviceLogger.logBusinessEvent('hms_room_updated', {
      roomId: updatedRoom.id,
      roomName: updatedRoom.name
    });
    
    return updatedRoom;
    
  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'updateRoom',
      roomId,
      hasName: params.name !== undefined,
      hasDescription: params.description !== undefined
    });
    
    // Handle specific HMS errors
    if (error instanceof Error) {
      if (error.message.includes('not found') || error.message.includes('404')) {
        throwExternalServiceError(`HMS room '${roomId}' not found`, 'HMS');
      } else if (error.message.includes('unauthorized') || error.message.includes('403')) {
        throwExternalServiceError(`HMS authentication failed: ${error.message}`, 'HMS');
      } else if (error.message.includes('timeout')) {
        throwTimeoutError(`HMS room update timed out for room: ${roomId}`, 30000, 'updateRoom');
      }
    }
    
    throwExternalServiceError(`Failed to update HMS room '${roomId}': ${error instanceof Error ? error.message : 'Unknown error'}`, 'HMS');
  }
}

// Interface for generateAuthToken function parameters
interface GenerateAuthTokenParams {
  userId: string;
  roomId: string;
  role: string;
  issuedAt?: number;
  notValidBefore?: number;
  validForSeconds?: number;
}

/**
 * Generates a JWT auth token for HMS using the SDK's built-in method
 * @param params Object containing userId, roomId, role, and optional token config
 * @returns Promise<any> The generated auth token object
 */
export async function generateAuthToken(params: GenerateAuthTokenParams): Promise<any> {
  const { userId, roomId, role, issuedAt, notValidBefore, validForSeconds } = params;
  
  try {
    // Input validation
    validateNonEmptyString(userId, 'userId');
    validateNonEmptyString(roomId, 'roomId');
    validateNonEmptyString(role, 'role');
    validateStringLength(userId, 1, 100, 'userId');
    validateStringLength(roomId, 1, 100, 'roomId');
    validateStringLength(role, 1, 50, 'role');
    
    // Validate role
    const allowedRoles = ['host', 'guest', 'viewer', 'hls-viewer'];
    if (!allowedRoles.includes(role)) {
      throwValidationError(`Invalid role '${role}'. Must be one of: ${allowedRoles.join(', ')}`);
    }
    
    // Validate optional numeric parameters
    if (issuedAt !== undefined && (typeof issuedAt !== 'number' || issuedAt < 0)) {
      throwValidationError('issuedAt must be a positive number');
    }
    if (notValidBefore !== undefined && (typeof notValidBefore !== 'number' || notValidBefore < 0)) {
      throwValidationError('notValidBefore must be a positive number');
    }
    if (validForSeconds !== undefined && (typeof validForSeconds !== 'number' || validForSeconds <= 0)) {
      throwValidationError('validForSeconds must be a positive number');
    }
    
    serviceLogger.info('Generating HMS auth token', { 
      userId, 
      roomId, 
      role,
      hasIssuedAt: issuedAt !== undefined,
      hasNotValidBefore: notValidBefore !== undefined,
      hasValidForSeconds: validForSeconds !== undefined
    });
    
    const tokenConfig: any = {
      roomId,
      role,
      userId
    };
    
    if (issuedAt !== undefined) tokenConfig.issuedAt = issuedAt;
    if (notValidBefore !== undefined) tokenConfig.notValidBefore = notValidBefore;
    if (validForSeconds !== undefined) tokenConfig.validForSeconds = validForSeconds;
    
    const token = await hmsSDK.auth.getAuthToken(tokenConfig);
    
    serviceLogger.logBusinessEvent('hms_auth_token_generated', {
      userId,
      roomId,
      role,
      tokenLength: token?.token?.length || 0
    });
    
    return token;
    
  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'generateAuthToken',
      userId,
      roomId,
      role
    });
    
    // Handle specific HMS errors
    if (error instanceof Error) {
      if (error.message.includes('unauthorized') || error.message.includes('403')) {
        throwExternalServiceError(`HMS authentication failed: ${error.message}`, 'HMS');
      } else if (error.message.includes('not found') || error.message.includes('404')) {
        throwExternalServiceError(`HMS room '${roomId}' not found`, 'HMS');
      } else if (error.message.includes('invalid') || error.message.includes('400')) {
        throwValidationError(`Invalid token parameters: ${error.message}`);
      } else if (error.message.includes('timeout')) {
        throwTimeoutError(`HMS auth token generation timed out for user: ${userId}`, 10000, 'generateAuthToken');
      }
    }
    
    throwExternalServiceError(`Failed to generate HMS auth token for user '${userId}': ${error instanceof Error ? error.message : 'Unknown error'}`, 'HMS');
  }
}

// Export the initialized SDK instance
export default hmsSDK;