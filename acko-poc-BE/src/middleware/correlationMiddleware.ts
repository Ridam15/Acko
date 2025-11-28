import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

// Extend Express Request interface to include correlation ID
declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
      startTime?: number;
    }
  }
}

/**
 * Redact sensitive data from request body for logging
 */
const redactSensitiveData = (data: any): any => {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sensitiveFields = [
    'idToken', 'accessToken', 'refreshToken', 'password', 'secret', 'key',
    'authorization', 'cookie', 'token', 'auth', 'credential', 'apiKey'
  ];

  const redacted = { ...data };
  
  for (const field of sensitiveFields) {
    if (redacted[field]) {
      redacted[field] = '[REDACTED]';
    }
  }

  // Recursively redact nested objects
  for (const key in redacted) {
    if (redacted[key] && typeof redacted[key] === 'object') {
      redacted[key] = redactSensitiveData(redacted[key]);
    }
  }

  return redacted;
};

/**
 * Middleware to add correlation ID to requests for better tracking
 */
export const correlationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Generate or use existing correlation ID
  const correlationId = req.headers['x-correlation-id'] as string || logger.generateCorrelationId();
  
  // Add correlation ID to request
  req.correlationId = correlationId;
  req.startTime = Date.now();
  
  // Add correlation ID to response headers
  res.setHeader('x-correlation-id', correlationId);
  
  // Create request-scoped logger
  const requestLogger = logger.withCorrelation(correlationId);
  
  // Log request start with redacted sensitive data
  requestLogger.info({
    type: 'request_start',
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent'],
    ip: req.ip,
    body: req.method !== 'GET' ? redactSensitiveData(req.body) : undefined
  });
  
  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(body: any) {
    const duration = Date.now() - (req.startTime || 0);
    
    // Log response with redacted sensitive data
    const redactedBody = redactSensitiveData(body);
    
    requestLogger.info({
      type: 'request_end',
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      responseSize: JSON.stringify(body).length,
      responseBody: res.statusCode >= 400 ? redactedBody : undefined // Only log response body for errors
    });
    
    return originalJson.call(this, body);
  };
  
  next();
};

export default correlationMiddleware;
