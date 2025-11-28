import React, { useEffect } from "react";
import { StatusBar, Alert, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
// HMS Provider not needed for basic HMS integration
import AppNavigator from "./src/navigation/AppNavigator";
import { AppProvider } from "./src/context/AppContext";
import { AuthProvider } from "./src/context/AuthContext";
import ErrorBoundary from "./src/components/ErrorBoundary";
import "./src/utils/consoleConfig";
import "./src/utils/blurViewErrorHandler";

// Global Error Handler Component
const GlobalErrorHandler = ({ children }) => {
  useEffect(() => {
    // Disable YellowBox warnings in development
    if (__DEV__) {
      // For newer React Native versions, use LogBox
      try {
        const { LogBox } = require('react-native');
        LogBox.ignoreAllLogs(true);
        
        // Also ignore specific warnings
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

    // Global error handler for JavaScript errors
    const originalHandler = ErrorUtils.getGlobalHandler();
    
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      // Log error for debugging in development
      if (__DEV__) {
        console.error('🚨 Global Error Handler:', {
          error: error.message || error,
          stack: error.stack,
          isFatal,
          timestamp: new Date().toISOString()
        });
      }
      
      // Show user-friendly alert
      const errorMessage = error.message || error.toString() || 'An unexpected error occurred';
      
      Alert.alert(
        'Application Error',
        `Something went wrong. Please try again.\n\nError: ${errorMessage}`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Optional: Add any cleanup or recovery logic here
              if (isFatal) {
                // For fatal errors, you might want to restart the app
                // This is optional and depends on your app's requirements
                console.log('Fatal error occurred, app may need to restart');
              }
            }
          }
        ],
        { cancelable: false }
      );
      
      // Call original handler to maintain default behavior
      if (originalHandler) {
        originalHandler(error, isFatal);
      }
    });

    // Handle unhandled promise rejections (React Native compatible)
    const handleUnhandledRejection = (reason, promise) => {
      // Log error for debugging in development
      if (__DEV__) {
        console.error('🚨 Unhandled Promise Rejection:', {
          reason: reason,
          promise: promise,
          timestamp: new Date().toISOString()
        });
      }
      
      // Show user-friendly alert
      const errorMessage = reason?.message || reason?.toString() || 'An unexpected error occurred';
      
      Alert.alert(
        'Application Error',
        `Something went wrong. Please try again.\n\nError: ${errorMessage}`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Optional: Add any cleanup or recovery logic here
              console.log('Unhandled promise rejection handled');
            }
          }
        ],
        { cancelable: false }
      );
    };

    // Set up promise rejection handler for React Native
    // Note: React Native doesn't have window.addEventListener
    // We'll use a different approach for promise rejections
    const originalUnhandledRejection = global.onunhandledrejection;
    global.onunhandledrejection = handleUnhandledRejection;

    // Cleanup function
    return () => {
      // Restore original error handler
      if (originalHandler) {
        ErrorUtils.setGlobalHandler(originalHandler);
      }
      
      // Restore original promise rejection handler
      if (originalUnhandledRejection) {
        global.onunhandledrejection = originalUnhandledRejection;
      }
    };
  }, []);

  return children;
};

const App = () => {
  return (
    <GlobalErrorHandler>
      <ErrorBoundary>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <AuthProvider>
              <AppProvider>
                <StatusBar barStyle="dark-content" />
                <AppNavigator />
              </AppProvider>
            </AuthProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </ErrorBoundary>
    </GlobalErrorHandler>
  );
};

export default App;
