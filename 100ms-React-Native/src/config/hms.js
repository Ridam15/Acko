// HMS (100ms) Configuration
// This file contains configuration for the 100ms HMS SDK

import { HMSConfig } from '@100mslive/react-native-hms';

// HMS Configuration
export const HMS_CONFIG = {
  // Default configuration for HMS SDK
  defaultConfig: {
    // Enable debug mode for development
    debugMode: __DEV__,
    
    // Set log level for debugging
    logLevel: __DEV__ ? 'verbose' : 'error',
    
    // Enable automatic gain control
    enableAGC: true,
    
    // Enable noise suppression
    enableNoiseSuppression: true,
    
    // Enable echo cancellation
    enableEchoCancellation: true,
    
    // Set audio sample rate
    audioSampleRate: 48000,
    
    // Set video resolution
    videoResolution: {
      width: 1280,
      height: 720
    },
    
    // Set video frame rate
    videoFrameRate: 30,
    
    // Enable hardware acceleration
    enableHardwareAcceleration: true,
  },
  
  // Network configuration
  networkConfig: {
    // Set connection timeout
    connectionTimeout: 30000, // 30 seconds
    
    // Set retry attempts
    maxRetryAttempts: 3,
    
    // Set retry delay
    retryDelay: 2000, // 2 seconds
  },
  
  // Error handling configuration
  errorHandling: {
    // Enable automatic error recovery
    enableAutoRecovery: true,
    
    // Maximum recovery attempts
    maxRecoveryAttempts: 3,
    
    // Recovery delay
    recoveryDelay: 5000, // 5 seconds
  }
};

// Helper function to create HMS config
export const createHMSConfig = (token, roomCode, options = {}) => {
  const config = {
    ...HMS_CONFIG.defaultConfig,
    ...options,
    token: token,
    roomCode: roomCode,
  };
  
  console.log('🔧 HMS Config created:', {
    hasToken: !!token,
    hasRoomCode: !!roomCode,
    debugMode: config.debugMode,
    logLevel: config.logLevel
  });
  
  return config;
};

// Helper function to test HMS connectivity
export const testHMSConnectivity = async () => {
  try {
    console.log('🔍 Testing HMS connectivity...');
    
    // Test DNS resolution for 100ms domains
    const domains = [
      'prod-init.100ms.live',
      'api.100ms.live',
      'init.100ms.live'
    ];
    
    const results = {};
    
    for (const domain of domains) {
      try {
        // This is a simple test - in a real app you might want to use a more sophisticated method
        const response = await fetch(`https://${domain}`, {
          method: 'HEAD',
          timeout: 10000,
        });
        results[domain] = {
          reachable: true,
          status: response.status
        };
        console.log(`✅ ${domain} is reachable (status: ${response.status})`);
      } catch (error) {
        results[domain] = {
          reachable: false,
          error: error.message
        };
        console.log(`❌ ${domain} is not reachable: ${error.message}`);
      }
    }
    
    return results;
  } catch (error) {
    console.error('❌ HMS connectivity test failed:', error);
    return { error: error.message };
  }
};

// Helper function to get HMS error message
export const getHMSErrorMessage = (error) => {
  if (!error) return 'Unknown HMS error';
  
  const message = error.message || error.toString();
  
  // Network connectivity errors
  if (message.includes('Unable to resolve host') || 
      message.includes('No address associated with hostname')) {
    return 'Network connectivity issue. Please check your internet connection and try again.';
  }
  
  // Endpoint unreachable errors
  if (message.includes('Endpoint is not reachable') ||
      message.includes('prod-init.100ms.live')) {
    return 'Unable to connect to video service. Please check your internet connection.';
  }
  
  // Authentication errors
  if (message.includes('401') || 
      message.includes('Unauthorized') ||
      message.includes('Invalid token')) {
    return 'Authentication failed. Please try joining again.';
  }
  
  // Room not found errors
  if (message.includes('404') || 
      message.includes('Room not found') ||
      message.includes('Invalid room')) {
    return 'Room not found. Please check the room code and try again.';
  }
  
  // Server errors
  if (message.includes('500') || 
      message.includes('Internal Server Error')) {
    return 'Video service is temporarily unavailable. Please try again later.';
  }
  
  // Timeout errors
  if (message.includes('timeout') || 
      message.includes('TIMEOUT')) {
    return 'Connection timeout. Please check your internet connection and try again.';
  }
  
  // Return original message if it's user-friendly
  return message.length > 100 ? 'Video call connection failed. Please try again.' : message;
};

// Helper function to check if HMS is properly initialized
export const isHMSInitialized = () => {
  try {
    // Check if HMS modules are available
    const HMSModule = require('@100mslive/react-native-hms');
    return !!HMSModule;
  } catch (error) {
    console.error('❌ HMS module not available:', error);
    return false;
  }
};

export default HMS_CONFIG;

