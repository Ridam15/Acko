// Centralized Error Handler for React Native App
import { Alert } from 'react-native';

// Error categories for better handling
export const ERROR_CATEGORIES = {
  NETWORK: 'network',
  AUTH: 'auth',
  VALIDATION: 'validation',
  SERVER: 'server',
  UNKNOWN: 'unknown'
};

// User-friendly error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network connection failed. Please check your internet connection and try again.',
  AUTH_FAILED: 'Authentication failed. Please check your credentials and try again.',
  ACCESS_DENIED: 'Access denied. You do not have permission to perform this action.',
  REQUIRED_FIELD: 'This field is required.',
  PASSWORDS_DO_NOT_MATCH: 'Passwords do not match.',
  PASSWORD_TOO_SHORT: 'Password must be at least 6 characters long.',
  OPERATION_FAILED: 'Operation failed. Please try again.',
  TOKEN_EXPIRED: 'Your session has expired. Please sign in again.',
  SERVER_ERROR: 'Server error occurred. Please try again later.',
  HMS_CONNECTION_ERROR: 'Video call service is temporarily unavailable. Please try again later.',
  HMS_ENDPOINT_ERROR: 'Unable to connect to video service. Please check your internet connection.',
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.'
};

// Track processed errors to prevent duplicate handling
const processedErrors = new Set();

/**
 * Parses error messages to extract user-friendly information
 */
const parseErrorMessage = (error) => {
  if (!error) return ERROR_MESSAGES.UNKNOWN_ERROR;
  
  const message = error.message || error.toString();
  
  // Network errors
  if (message.includes('Network request failed') || 
      message.includes('fetch') || 
      message.includes('timeout')) {
    return ERROR_MESSAGES.NETWORK_ERROR;
  }
  
  // HMS (100ms.live) errors
  if (message.includes('Unable to resolve host') ||
      message.includes('No address associated with hostname') ||
      message.includes('api.100ms.live') ||
      message.includes('prod-init.100ms.live') ||
      message.includes('Endpoint is not reachable') ||
      message.includes('getRoomLayout error')) {
    return ERROR_MESSAGES.HMS_CONNECTION_ERROR;
  }
  
  // Authentication errors
  if (message.includes('401') || 
      message.includes('Unauthorized') || 
      message.includes('Invalid credentials') ||
      message.includes('Authentication failed')) {
    return ERROR_MESSAGES.AUTH_FAILED;
  }
  
  // Server errors
  if (message.includes('500') || 
      message.includes('Internal Server Error') ||
      message.includes('Server error')) {
    return ERROR_MESSAGES.SERVER_ERROR;
  }
  
  // Validation errors
  if (message.includes('400') || 
      message.includes('Bad Request') ||
      message.includes('validation') ||
      message.includes('required')) {
    return ERROR_MESSAGES.OPERATION_FAILED;
  }
  
  // Return original message if it's user-friendly, otherwise return generic message
  return message.length > 100 ? ERROR_MESSAGES.UNKNOWN_ERROR : message;
};

/**
 * Categorizes errors based on their content
 */
const getErrorCategory = (message) => {
  if (message.includes('Network') || message.includes('connection')) {
    return ERROR_CATEGORIES.NETWORK;
  }
  if (message.includes('Authentication') || message.includes('credentials')) {
    return ERROR_CATEGORIES.AUTH;
  }
  if (message.includes('required') || message.includes('validation')) {
    return ERROR_CATEGORIES.VALIDATION;
  }
  if (message.includes('Server') || message.includes('500')) {
    return ERROR_CATEGORIES.SERVER;
  }
  return ERROR_CATEGORIES.UNKNOWN;
};

/**
 * Handles errors with different strategies based on category
 */
const handleError = (error, options = {}) => {
  const {
    showAlert = true,
    title = 'Error',
    onRetry = null,
    fallbackMessage = null,
    preventDuplicate = true
  } = options;

  const userMessage = parseErrorMessage(error);
  const category = getErrorCategory(userMessage);

  // Create a unique key for this error to prevent duplicate processing
  const errorKey = `${error.message || error.toString()}_${title}_${Date.now()}`;

  // Check if we've already processed this error recently (within 1 second)
  if (preventDuplicate) {
    const recentErrors = Array.from(processedErrors).filter(
      key => Date.now() - parseInt(key.split('_').pop()) < 1000
    );

    if (recentErrors.some(key => key.includes(error.message || error.toString()))) {
      // Skip duplicate error processing
      return {
        message: userMessage,
        category,
        originalError: error,
        skipped: true
      };
    }

    // Add this error to processed set
    processedErrors.add(errorKey);

    // Clean up old entries (keep only last 10)
    if (processedErrors.size > 10) {
      const entries = Array.from(processedErrors);
      entries.slice(0, entries.length - 10).forEach(key => processedErrors.delete(key));
    }
  }

  // Log error for debugging (only once per error)
  if (__DEV__) {
    console.error('🚨 Error handled:', {
      original: error,
      userMessage,
      category,
      options,
      errorKey
    });
  }

  // Show alert if requested
  if (showAlert) {
    const alertTitle = fallbackMessage ? title : title;
    const alertMessage = fallbackMessage || userMessage;

    const buttons = [{ text: 'OK', style: 'default' }];

    // Add retry button for network errors
    if (onRetry && category === ERROR_CATEGORIES.NETWORK) {
      buttons.unshift({
        text: 'Retry',
        onPress: onRetry,
        style: 'default'
      });
    }

    Alert.alert(alertTitle, alertMessage, buttons, { cancelable: true });
  }

  return {
    message: userMessage,
    category,
    originalError: error,
    errorKey
  };
};

/**
 * Shows an error alert to the user
 */
const showErrorAlert = (error, title = 'Error') => {
  const userMessage = parseErrorMessage(error);
  const category = getErrorCategory(userMessage);

  // Log the original error for debugging (only in development)
  if (__DEV__) {
    console.error('🚨 Error occurred:', {
      original: error,
      userMessage,
      category
    });
  }

  // Always show alert to user - ensure it's always visible
  Alert.alert(
    title,
    userMessage,
    [
      {
        text: 'OK',
        style: category === ERROR_CATEGORIES.AUTH ? 'default' : 'cancel'
      }
    ],
    {
      cancelable: true,
      // Ensure alert is always shown
      onDismiss: () => {
        // Optional: Add any cleanup or additional handling here
      }
    }
  );

  return userMessage;
};

/**
 * Handles API errors with retry mechanism
 */
const handleApiError = (error, retryFunction = null) => {
  const userMessage = parseErrorMessage(error);
  const category = getErrorCategory(userMessage);

  // Log error for debugging
  if (__DEV__) {
    console.error('🚨 API Error:', {
      original: error,
      userMessage,
      category
    });
  }

  const buttons = [{ text: 'OK', style: 'default' }];

  // Add retry button for network errors
  if (retryFunction && category === ERROR_CATEGORIES.NETWORK) {
    buttons.unshift({
      text: 'Retry',
      onPress: retryFunction,
      style: 'default'
    });
  }

  Alert.alert('Connection Error', userMessage, buttons, { cancelable: true });

  return {
    message: userMessage,
    category,
    originalError: error
  };
};

/**
 * Handles validation errors
 */
const handleValidationError = (error, fieldName = '') => {
  const userMessage = parseErrorMessage(error);
  
  // Log error for debugging
  if (__DEV__) {
    console.error('🚨 Validation Error:', {
      original: error,
      userMessage,
      fieldName
    });
  }

  Alert.alert('Validation Error', userMessage, [{ text: 'OK', style: 'default' }], { cancelable: true });

  return userMessage;
};

export {
  handleError,
  showErrorAlert,
  handleApiError,
  handleValidationError,
  parseErrorMessage,
  getErrorCategory
};
