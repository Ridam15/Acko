import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import config from '../config';

// Interface for standardized error response
interface ErrorResponse {
  success: false;
  error: {
    message: string;
    type: string;
    code?: string;
    details?: any;
  };
  timestamp: string;
  path: string;
  method: string;
  stack?: string;
}

// Custom error classes for better error categorization
export class ValidationError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class AuthenticationError extends Error {
  constructor(message: string = 'Authentication failed') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends Error {
  constructor(message: string = 'Access denied') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export class ExternalServiceError extends Error {
  constructor(message: string, public service?: string) {
    super(message);
    this.name = 'ExternalServiceError';
  }
}

export class DatabaseError extends Error {
  constructor(message: string, public operation?: string, public table?: string) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class ConfigurationError extends Error {
  constructor(message: string, public configKey?: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export class RateLimitError extends Error {
  constructor(message: string = 'Rate limit exceeded', public retryAfter?: number) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class TimeoutError extends Error {
  constructor(message: string, public timeoutMs?: number, public operation?: string) {
    super(message);
    this.name = 'TimeoutError';
  }
}

export class BusinessLogicError extends Error {
  constructor(message: string, public businessRule?: string, public context?: any) {
    super(message);
    this.name = 'BusinessLogicError';
  }
}

export class NetworkError extends Error {
  constructor(message: string, public statusCode?: number, public url?: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log the error with full context
  logger.error(`Error Handler - Request: ${req.method} ${req.path}`);
  logger.error(`Error Handler - User: ${req.user?.id || 'anonymous'}`);
  logger.error(`Error Handler - Query: ${JSON.stringify(req.query)}`);
  logger.error(`Error Handler - Body: ${JSON.stringify(req.body)}`);
  
  logger.error(`Error Handler - Error: ${err.name} - ${err.message}`);
  if (err.stack) {
    logger.error(`Error Handler - Stack: ${err.stack}`);
  }

  // Default error response
  let statusCode = 500;
  let errorType = 'InternalServerError';
  let errorMessage = 'An unexpected error occurred';
  let errorDetails: any = undefined;

  // Handle different types of errors
  switch (err.name) {
    case 'ValidationError':
      statusCode = 400;
      errorType = 'ValidationError';
      errorMessage = err.message;
      errorDetails = (err as ValidationError).details;
      break;

    case 'NotFoundError':
      statusCode = 404;
      errorType = 'NotFoundError';
      errorMessage = err.message;
      break;

    case 'AuthenticationError':
      statusCode = 401;
      errorType = 'AuthenticationError';
      errorMessage = err.message;
      break;

    case 'AuthorizationError':
      statusCode = 403;
      errorType = 'AuthorizationError';
      errorMessage = err.message;
      break;

    case 'ExternalServiceError':
      statusCode = 502;
      errorType = 'ExternalServiceError';
      errorMessage = err.message;
      errorDetails = { service: (err as ExternalServiceError).service };
      break;

    case 'DatabaseError':
      statusCode = 500;
      errorType = 'DatabaseError';
      errorMessage = err.message;
      errorDetails = { 
        operation: (err as DatabaseError).operation,
        table: (err as DatabaseError).table 
      };
      break;

    case 'ConfigurationError':
      statusCode = 500;
      errorType = 'ConfigurationError';
      errorMessage = err.message;
      errorDetails = { configKey: (err as ConfigurationError).configKey };
      break;

    case 'RateLimitError':
      statusCode = 429;
      errorType = 'RateLimitError';
      errorMessage = err.message;
      errorDetails = { retryAfter: (err as RateLimitError).retryAfter };
      break;

    case 'TimeoutError':
      statusCode = 408;
      errorType = 'TimeoutError';
      errorMessage = err.message;
      errorDetails = { 
        timeoutMs: (err as TimeoutError).timeoutMs,
        operation: (err as TimeoutError).operation 
      };
      break;

    case 'BusinessLogicError':
      statusCode = 422;
      errorType = 'BusinessLogicError';
      errorMessage = err.message;
      errorDetails = { 
        businessRule: (err as BusinessLogicError).businessRule,
        context: (err as BusinessLogicError).context 
      };
      break;

    case 'NetworkError':
      statusCode = (err as NetworkError).statusCode || 502;
      errorType = 'NetworkError';
      errorMessage = err.message;
      errorDetails = { 
        statusCode: (err as NetworkError).statusCode,
        url: (err as NetworkError).url 
      };
      break;

    case 'SyntaxError':
      // Handle JSON parsing errors
      statusCode = 400;
      errorType = 'BadRequest';
      errorMessage = 'Invalid JSON in request body';
      break;

    case 'CastError':
      // Handle MongoDB/Database casting errors
      statusCode = 400;
      errorType = 'ValidationError';
      errorMessage = 'Invalid data format';
      break;

    case 'JsonWebTokenError':
      statusCode = 401;
      errorType = 'AuthenticationError';
      errorMessage = 'Invalid authentication token';
      break;

    case 'TokenExpiredError':
      statusCode = 401;
      errorType = 'AuthenticationError';
      errorMessage = 'Authentication token has expired';
      break;

    default:
      // Handle HTTP errors from external services
      if (err.message.includes('timeout')) {
        statusCode = 408;
        errorType = 'TimeoutError';
        errorMessage = 'Request timeout';
      } else if (err.message.includes('ECONNRESET') || err.message.includes('ENOTFOUND')) {
        statusCode = 502;
        errorType = 'ExternalServiceError';
        errorMessage = 'External service unavailable';
      } else if (err.message.includes('ECONNREFUSED')) {
        statusCode = 503;
        errorType = 'ServiceUnavailable';
        errorMessage = 'Service temporarily unavailable';
      } else {
        // Generic server error
        errorMessage = config.nodeEnv === 'production' 
          ? 'An unexpected error occurred' 
          : err.message;
      }
      break;
  }

  // Create standardized error response
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message: errorMessage,
      type: errorType,
      ...(errorDetails && { details: errorDetails })
    },
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    ...(config.nodeEnv !== 'production' && { stack: err.stack })
  };

  // Set status code and send response
  res.status(statusCode).json(errorResponse);
};

export default errorHandler;