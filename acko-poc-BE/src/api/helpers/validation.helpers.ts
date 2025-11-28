import { Response } from 'express';
import { validateNonEmptyString, validateRequired } from '../../utils/errors';
import { ApiResponse } from '../../types/controller.types';

export function validateAuthTokenRequest(body: any): string | null {
  try {
    validateRequired(body.userId, 'userId');
    validateRequired(body.roomId, 'roomId');
    validateRequired(body.role, 'role');
    
    validateNonEmptyString(body.userId, 'userId');
    validateNonEmptyString(body.roomId, 'roomId');
    validateNonEmptyString(body.role, 'role');

    if (body.issuedAt !== undefined && (typeof body.issuedAt !== 'number' || body.issuedAt < 0)) {
      return 'issuedAt must be a positive number';
    }

    if (body.notValidBefore !== undefined && (typeof body.notValidBefore !== 'number' || body.notValidBefore < 0)) {
      return 'notValidBefore must be a positive number';
    }

    if (body.validForSeconds !== undefined && (typeof body.validForSeconds !== 'number' || body.validForSeconds <= 0)) {
      return 'validForSeconds must be a positive number';
    }

    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Validation failed';
  }
}

export function validateCreateRoomRequest(body: any): string | null {
  try {
    validateRequired(body.name, 'name');
    validateNonEmptyString(body.name, 'name');

    if (body.template_id !== undefined) {
      validateNonEmptyString(body.template_id, 'template_id');
    }

    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Validation failed';
  }
}

export function validateUpdateRoomRequest(roomId: string, body: any): string | null {
  if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
    return 'Room ID is required and must be a non-empty string';
  }

  if (!body.name && !body.description && !body.recording_info) {
    return 'At least one field (name, description, or recording_info) must be provided for update';
  }

  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim() === '')) {
    return 'name must be a non-empty string';
  }

  return null;
}

export function sendValidationError(res: Response, message: string): void {
  const response: ApiResponse = {
    success: false,
    message: 'Validation failed',
    error: {
      message,
      type: 'ValidationError'
    }
  };
  res.status(400).json(response);
}

export function sendSuccessResponse<T>(res: Response, message: string, data?: T, statusCode: number = 200): void {
  const response: ApiResponse<T> = {
    success: true,
    message,
    ...(data && { data })
  };
  res.status(statusCode).json(response);
}