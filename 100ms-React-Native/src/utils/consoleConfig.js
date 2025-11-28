// Console configuration for React Native app
// This file handles console output and suppresses development warnings in production

import { Platform } from 'react-native';

// Disable console errors in production
if (!__DEV__) {
  // Override console methods to prevent errors from showing on screen
  const originalError = console.error;
  const originalWarn = console.warn;
  const originalLog = console.log;

  console.error = (...args) => {
    // Only log to native console, don't display on screen
    originalError.apply(console, args);
  };

  console.warn = (...args) => {
    // Only log to native console, don't display on screen
    originalWarn.apply(console, args);
  };

  console.log = (...args) => {
    // Only log to native console, don't display on screen
    originalLog.apply(console, args);
  };
}

// Suppress React warnings in production and development
const originalWarn = console.warn;
console.warn = (...args) => {
  // Filter out React warnings
  const message = args[0];
  if (
    typeof message === 'string' &&
    (message.includes('Warning:') ||
     message.includes('Can\'t perform a React state update') ||
     message.includes('memory leak') ||
     message.includes('unmounted component') ||
     message.includes('componentWillReceiveProps') ||
     message.includes('componentWillMount') ||
     message.includes('componentWillUpdate') ||
     message.includes('componentWillUnmount') ||
     message.includes('in CustomerSessionScreen') ||
     message.includes('in CustomerLobbyScreen') ||
     message.includes('in AuthScreen') ||
     message.includes('in StaticContainer') ||
     message.includes('in EnsureSingleNavigator') ||
     message.includes('in SceneView') ||
     message.includes('in RCTView') ||
     message.includes('in View') ||
     message.includes('in DebugContainer') ||
     message.includes('in MaybeNestedStack') ||
     message.includes('in RNSScreen') ||
     message.includes('in AnimatedComponent') ||
     message.includes('in AnimatedComponentWrapper') ||
     message.includes('in MaybeFreeze') ||
     message.includes('in Screen') ||
     message.includes('in ReactNativeModal') ||
     message.includes('in BottomSheet') ||
     message.includes('Unable to resolve host') ||
     message.includes('No address associated with hostname') ||
     message.includes('api.100ms.live') ||
     message.includes('prod-init.100ms.live') ||
     message.includes('Endpoint is not reachable') ||
     message.includes('getRoomLayout error'))
  ) {
    // Suppress these warnings
    return;
  }
  originalWarn.apply(console, args);
};

// Disable YellowBox warnings in development (optional)
if (__DEV__) {
  // For newer React Native versions, use LogBox
  try {
    const { LogBox } = require('react-native');
    // Ignore specific warnings if needed
    LogBox.ignoreLogs([
      'Warning: Can\'t perform a React state update on an unmounted component',
      'Warning: Memory leak',
      'Warning: componentWillReceiveProps',
      'Warning: componentWillMount',
      'Warning: componentWillUpdate',
      'Warning: componentWillUnmount',
      'ReactNativeModal',
      'BottomSheet'
    ]);
  } catch (e) {
    // LogBox might not be available in older versions
    console.log('LogBox not available');
  }
}

// Enhanced logging for development
if (__DEV__) {
  // Add timestamp to console logs for better debugging
  const originalLog = console.log;
  const originalError = console.error;
  
  console.log = (...args) => {
    const timestamp = new Date().toISOString();
    originalLog(`[${timestamp}]`, ...args);
  };
  
  console.error = (...args) => {
    const timestamp = new Date().toISOString();
    originalError(`[${timestamp}] ERROR:`, ...args);
  };
}

export default {
  // Export configuration for use in other files
  isDevelopment: __DEV__,
  platform: Platform.OS,
};
