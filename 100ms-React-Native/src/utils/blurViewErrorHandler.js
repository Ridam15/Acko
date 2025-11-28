/**
 * Global BlurView Error Handler
 * This module handles BlurView errors globally to prevent app crashes
 */

import { Platform } from 'react-native';

// Global error handler for BlurView
const handleBlurViewError = (error) => {
  if (error.message && error.message.includes('BlurView')) {
    console.warn('🚨 BlurView Error Caught:', error.message);
    console.warn('This error is likely from HMS SDK internal usage of BlurView');
    console.warn('The app will continue to function normally');
    
    // Return true to indicate the error was handled
    return true;
  }
  return false;
};

// Set up global error handling
const originalConsoleError = console.error;
console.error = (...args) => {
  const errorMessage = args.join(' ');
  if (errorMessage.includes('BlurView')) {
    console.warn('🚨 BlurView Error (Suppressed):', errorMessage);
    return;
  }
  originalConsoleError.apply(console, args);
};

// Handle unhandled promise rejections
const originalUnhandledRejection = global.onunhandledrejection;
global.onunhandledrejection = (event) => {
  if (event.reason && event.reason.message && event.reason.message.includes('BlurView')) {
    console.warn('🚨 BlurView Promise Rejection (Suppressed):', event.reason.message);
    event.preventDefault();
    return;
  }
  if (originalUnhandledRejection) {
    originalUnhandledRejection(event);
  }
};

export { handleBlurViewError };
