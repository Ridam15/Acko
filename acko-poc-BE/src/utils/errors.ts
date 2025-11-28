import { 
  ValidationError, 
  NotFoundError, 
  AuthenticationError, 
  AuthorizationError, 
  ExternalServiceError 
} from '../middleware/errorHandler';

// Additional custom error classes for better error categorization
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

/**
 * Utility functions for throwing standardized errors throughout the application
 */

/**
 * Throws a validation error with optional details
 * @param message Error message
 * @param details Additional validation details
 */
export function throwValidationError(message: string, details?: any): never {
  throw new ValidationError(message, details);
}

/**
 * Throws a not found error
 * @param resource Resource that was not found
 */
export function throwNotFoundError(resource: string = 'Resource'): never {
  throw new NotFoundError(`${resource} not found`);
}

/**
 * Throws an authentication error
 * @param message Custom authentication error message
 */
export function throwAuthenticationError(message: string = 'Authentication required'): never {
  throw new AuthenticationError(message);
}

/**
 * Throws an authorization error
 * @param message Custom authorization error message
 */
export function throwAuthorizationError(message: string = 'Access denied'): never {
  throw new AuthorizationError(message);
}

/**
 * Throws an external service error
 * @param message Error message
 * @param service Name of the external service
 */
export function throwExternalServiceError(message: string, service?: string): never {
  throw new ExternalServiceError(message, service);
}

/**
 * Throws a database error
 * @param message Error message
 * @param operation Database operation that failed
 * @param table Table/collection name
 */
export function throwDatabaseError(message: string, operation?: string, table?: string): never {
  throw new DatabaseError(message, operation, table);
}

/**
 * Throws a configuration error
 * @param message Error message
 * @param configKey Configuration key that's missing/invalid
 */
export function throwConfigurationError(message: string, configKey?: string): never {
  throw new ConfigurationError(message, configKey);
}

/**
 * Throws a rate limit error
 * @param message Error message
 * @param retryAfter Seconds to wait before retrying
 */
export function throwRateLimitError(message: string = 'Rate limit exceeded', retryAfter?: number): never {
  throw new RateLimitError(message, retryAfter);
}

/**
 * Throws a timeout error
 * @param message Error message
 * @param timeoutMs Timeout in milliseconds
 * @param operation Operation that timed out
 */
export function throwTimeoutError(message: string, timeoutMs?: number, operation?: string): never {
  throw new TimeoutError(message, timeoutMs, operation);
}

/**
 * Throws a business logic error
 * @param message Error message
 * @param businessRule Business rule that was violated
 * @param context Additional context
 */
export function throwBusinessLogicError(message: string, businessRule?: string, context?: any): never {
  throw new BusinessLogicError(message, businessRule, context);
}

/**
 * Throws a network error
 * @param message Error message
 * @param statusCode HTTP status code
 * @param url URL that failed
 */
export function throwNetworkError(message: string, statusCode?: number, url?: string): never {
  throw new NetworkError(message, statusCode, url);
}

/**
 * Validates that a required field is present and not empty
 * @param value The value to validate
 * @param fieldName Name of the field for error message
 * @param customMessage Custom error message
 */
export function validateRequired(value: any, fieldName: string, customMessage?: string): void {
  if (value === undefined || value === null || value === '') {
    const message = customMessage || `${fieldName} is required`;
    throwValidationError(message, { field: fieldName, value });
  }
}

/**
 * Validates that a string field is non-empty after trimming
 * @param value The string value to validate
 * @param fieldName Name of the field for error message
 * @param customMessage Custom error message
 */
export function validateNonEmptyString(value: string, fieldName: string, customMessage?: string): void {
  if (typeof value !== 'string' || value.trim() === '') {
    const message = customMessage || `${fieldName} must be a non-empty string`;
    throwValidationError(message, { field: fieldName, value, type: typeof value });
  }
}

/**
 * Validates that a value is one of the allowed values
 * @param value The value to validate
 * @param allowedValues Array of allowed values
 * @param fieldName Name of the field for error message
 */
export function validateEnum(value: any, allowedValues: any[], fieldName: string): void {
  if (!allowedValues.includes(value)) {
    throwValidationError(
      `${fieldName} must be one of: ${allowedValues.join(', ')}`,
      { field: fieldName, value, allowedValues }
    );
  }
}

/**
 * Validates that a value is a valid UUID
 * @param value The value to validate
 * @param fieldName Name of the field for error message
 */
export function validateUUID(value: string, fieldName: string): void {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(value)) {
    throwValidationError(
      `${fieldName} must be a valid UUID`,
      { field: fieldName, value }
    );
  }
}

/**
 * Validates that a session exists, throws NotFoundError if not
 * @param session The session object or null
 * @param sessionId The session ID for error context
 */
export function validateSessionExists(session: any, sessionId: string): void {
  if (!session) {
    throwNotFoundError(`Call session '${sessionId}'`);
  }
}

/**
 * Wraps async service calls with proper error handling
 * @param serviceCall The async service function to call
 * @param serviceName Name of the service for error context
 * @returns Promise with wrapped error handling
 */
export async function wrapServiceCall<T>(
  serviceCall: () => Promise<T>,
  serviceName: string
): Promise<T> {
  try {
    return await serviceCall();
  } catch (error) {
    if (error instanceof ValidationError || 
        error instanceof NotFoundError || 
        error instanceof AuthenticationError || 
        error instanceof AuthorizationError) {
      // Re-throw our custom errors as-is
      throw error;
    }
    
    // Wrap other errors as external service errors
    const message = error instanceof Error ? error.message : 'Unknown error';
    throwExternalServiceError(`${serviceName} error: ${message}`, serviceName);
  }
}

/**
 * Validates request body has required fields
 * @param body Request body object
 * @param requiredFields Array of required field names
 */
export function validateRequestBody(body: any, requiredFields: string[]): void {
  if (!body || typeof body !== 'object') {
    throwValidationError('Request body is required and must be an object');
  }

  for (const field of requiredFields) {
    validateRequired(body[field], field);
  }
}

/**
 * Validates URL parameters
 * @param params Request params object
 * @param requiredParams Array of required parameter names
 */
export function validateUrlParams(params: any, requiredParams: string[]): void {
  for (const param of requiredParams) {
    validateRequired(params[param], param);
    if (typeof params[param] === 'string') {
      validateNonEmptyString(params[param], param);
    }
  }
}

/**
 * Enhanced service call wrapper with comprehensive error handling
 * @param serviceCall The async service function to call
 * @param serviceName Name of the service for error context
 * @param options Additional options for error handling
 * @returns Promise with wrapped error handling
 */
export async function wrapServiceCallWithContext<T>(
  serviceCall: () => Promise<T>,
  serviceName: string,
  options: {
    timeout?: number;
    retries?: number;
    retryDelay?: number;
    context?: Record<string, any>;
  } = {}
): Promise<T> {
  const { timeout = 30000, retries = 0, retryDelay = 1000, context = {} } = options;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    let timeoutId: NodeJS.Timeout | null = null;
    
    try {
      // Create timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new TimeoutError(`Service call timed out after ${timeout}ms`, timeout, serviceName));
        }, timeout);
      });
      
      // Race between service call and timeout
      const result = await Promise.race([serviceCall(), timeoutPromise]);
      
      // Clear timeout if service call completed successfully
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      return result;
      
    } catch (error) {
      // Clear timeout on error
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      lastError = error as Error;
      
      // Don't retry for certain error types
      if (error instanceof ValidationError || 
          error instanceof AuthenticationError || 
          error instanceof AuthorizationError ||
          error instanceof NotFoundError ||
          error instanceof BusinessLogicError) {
        throw error;
      }
      
      // If this is the last attempt, throw the error
      if (attempt === retries) {
        break;
      }
      
      // Wait before retrying
      if (retryDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
      }
    }
  }
  
  // Wrap the final error with service context
  const message = lastError instanceof Error ? lastError.message : 'Unknown error';
  throwExternalServiceError(`${serviceName} failed after ${retries + 1} attempts: ${message}`, serviceName);
}

/**
 * Validates email format
 * @param email Email string to validate
 * @param fieldName Field name for error message
 */
export function validateEmail(email: string, fieldName: string = 'email'): void {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throwValidationError(`${fieldName} must be a valid email address`, { field: fieldName, value: email });
  }
}

/**
 * Validates phone number format (basic validation)
 * @param phone Phone number string to validate
 * @param fieldName Field name for error message
 */
export function validatePhoneNumber(phone: string, fieldName: string = 'phone'): void {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
    throwValidationError(`${fieldName} must be a valid phone number`, { field: fieldName, value: phone });
  }
}

/**
 * Validates that a number is within a range
 * @param value Number to validate
 * @param min Minimum value
 * @param max Maximum value
 * @param fieldName Field name for error message
 */
export function validateNumberRange(value: number, min: number, max: number, fieldName: string): void {
  if (typeof value !== 'number' || isNaN(value)) {
    throwValidationError(`${fieldName} must be a valid number`, { field: fieldName, value });
  }
  if (value < min || value > max) {
    throwValidationError(`${fieldName} must be between ${min} and ${max}`, { field: fieldName, value, min, max });
  }
}

/**
 * Validates that a string length is within limits
 * @param value String to validate
 * @param minLength Minimum length
 * @param maxLength Maximum length
 * @param fieldName Field name for error message
 */
export function validateStringLength(value: string, minLength: number, maxLength: number, fieldName: string): void {
  if (typeof value !== 'string') {
    throwValidationError(`${fieldName} must be a string`, { field: fieldName, value, type: typeof value });
  }
  if (value.length < minLength || value.length > maxLength) {
    throwValidationError(`${fieldName} must be between ${minLength} and ${maxLength} characters`, { 
      field: fieldName, 
      value, 
      length: value.length, 
      minLength, 
      maxLength 
    });
  }
}

/**
 * Validates that a value is a valid date
 * @param value Date value to validate
 * @param fieldName Field name for error message
 */
export function validateDate(value: any, fieldName: string): void {
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    throwValidationError(`${fieldName} must be a valid date`, { field: fieldName, value });
  }
}

/**
 * Validates that a value is a valid URL
 * @param value URL string to validate
 * @param fieldName Field name for error message
 */
export function validateURL(value: string, fieldName: string): void {
  try {
    new URL(value);
  } catch {
    throwValidationError(`${fieldName} must be a valid URL`, { field: fieldName, value });
  }
}