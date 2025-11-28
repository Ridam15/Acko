// src/screens/MeetingScreen.js

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet, PermissionsAndroid, Platform, ActivityIndicator } from 'react-native';
import { HMSPrebuilt } from '@100mslive/react-native-room-kit';
import SessionManager from '../utils/SessionManager';

// Request permissions for camera and microphone
const requestPermissions = async () => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      ]);
      
      const cameraGranted = granted[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED;
      const audioGranted = granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;
      
      console.log('🎥 Camera permission:', cameraGranted ? 'GRANTED' : 'DENIED');
      console.log('🎤 Audio permission:', audioGranted ? 'GRANTED' : 'DENIED');
      
      return { camera: cameraGranted, audio: audioGranted };
    } catch (err) {
      console.error('🚨 Permission request error:', err);
      return { camera: false, audio: false };
    }
  }
  
  // iOS permissions are handled by the HMS SDK
  return { camera: true, audio: true };
};

// Error Boundary Component for HMS
class HMSErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🚨 HMS Error Boundary caught error:', error);
    console.error('🚨 Error Info:', errorInfo);
    
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
            HMS Component Error
          </Text>
          <Text style={{ textAlign: 'center', marginBottom: 20 }}>
            The video component encountered an error
          </Text>
          <TouchableOpacity 
            style={{ backgroundColor: '#007bff', padding: 15, borderRadius: 8 }}
            onPress={() => this.setState({ hasError: false, error: null })}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const MeetingScreen = ({ route, navigation }) => {
  const { userName, roomCode, customerToken, sessionData, isRejoin } = route.params;
  const [connectionError, setConnectionError] = useState(null);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [checkingPermissions, setCheckingPermissions] = useState(true);
  const isMountedRef = useRef(true);
  const timeoutRef = useRef(null);

  // Debug logging for received parameters
  console.log('MeetingScreen - Received params:', {
    userName: userName || 'MISSING',
    roomCode: roomCode || 'MISSING',
    customerToken: customerToken ? 'EXISTS' : 'MISSING',
    isRejoin: isRejoin || false,
    hasSessionData: !!sessionData
  });

  const handleRoomLeave = () => {
    // Clear session data when leaving meeting
    SessionManager.clearSessionData();
    
    // Navigate to CustomerSessionScreen
    navigation.replace('CustomerSession');
  };

  const handleConnectionError = (error) => {
    console.error('HMS Connection Error:', error);
    
    let errorMessage = 'Connection failed';
    if (error && error.message) {
      errorMessage = error.message;
    }
    
    if (isMountedRef.current) {
      setConnectionError(errorMessage);
      
      Alert.alert(
        'Connection Failed',
        errorMessage,
        [
          { text: 'Try Again', onPress: () => {
            if (isMountedRef.current) {
              setConnectionError(null);
            }
          }},
          { text: 'Go Back', onPress: handleRoomLeave }
        ]
      );
    }
  };

  // Check permissions on component mount
  const checkPermissions = async () => {
    console.log('🔐 Checking permissions...');
    if (isMountedRef.current) {
      setCheckingPermissions(true);
    }
    
    const permissions = await requestPermissions();
    
    if (permissions.camera && permissions.audio) {
      console.log('✅ All permissions granted');
      if (isMountedRef.current) {
        setPermissionsGranted(true);
      }
    } else {
      console.log('❌ Some permissions denied');
      if (isMountedRef.current) {
        setConnectionError('Camera and microphone permissions are required for video calls.');
      }
    }
    
    if (isMountedRef.current) {
      setCheckingPermissions(false);
    }
  };

  // Component mount effect
  useEffect(() => {
    console.log('MeetingScreen mounted');
    console.log('Params:', { 
      userName, 
      customerToken: customerToken ? 'EXISTS' : 'MISSING',
      roomCode: roomCode ? roomCode : 'MISSING',
      isRejoin: isRejoin || false
    });
    
    // Store session data when joining (not when rejoining)
    if (!isRejoin && userName && roomCode) {
      SessionManager.storeSessionData({
        userName,
        roomCode,
        customerToken,
        sessionData,
        joinedAt: new Date().toISOString()
      });
    }
    
    // Check permissions immediately
    checkPermissions();

    return () => {
      console.log('MeetingScreen unmounted');
      isMountedRef.current = false;
      // Clear any pending timeouts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Show permission checking screen
  if (checkingPermissions) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
        <Text style={{ color: '#fff', fontSize: 18, marginBottom: 10 }}>Checking Permissions...</Text>
        <Text style={{ color: '#aaa', fontSize: 14 }}>Camera and microphone access required</Text>
      </View>
    );
  }

  // Show permission denied screen
  if (!permissionsGranted) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#000' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' }}>
          Permissions Required
        </Text>
        <Text style={{ color: '#aaa', fontSize: 14, marginBottom: 20, textAlign: 'center' }}>
          Camera and microphone permissions are required for video calls
        </Text>
        <TouchableOpacity 
          style={{ backgroundColor: '#007bff', padding: 15, borderRadius: 8, marginBottom: 10 }}
          onPress={checkPermissions}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Grant Permissions</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={{ backgroundColor: '#6c757d', padding: 15, borderRadius: 8 }}
          onPress={handleRoomLeave}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Check authentication
  if (!customerToken) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>No authentication token provided</Text>
        <TouchableOpacity onPress={handleRoomLeave}>
          <Text>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (connectionError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorMessage}>{connectionError}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => {
          setConnectionError(null);
        }}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton} onPress={handleRoomLeave}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Check if required props are available before rendering HMS component
  console.log('🔐 HMS Authentication Check:', {
    hasAuthToken: !!customerToken,
    hasRoomCode: !!roomCode,
    hasUserName: !!userName,
    authTokenLength: customerToken ? customerToken.length : 0,
    roomCodeValue: roomCode
  });

  // Wait for required props before rendering HMS component
  if (!customerToken && !roomCode) {
    console.log('⏳ Waiting for authentication data...');
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={{ color: '#fff', marginTop: 10, fontSize: 16 }}>
          Loading authentication...
        </Text>
      </View>
    );
  }

  if (!userName) {
    console.log('⏳ Waiting for user name...');
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={{ color: '#fff', marginTop: 10, fontSize: 16 }}>
          Loading user data...
        </Text>
      </View>
    );
  }

  // HMS Prebuilt component with proper authentication
  console.log('✅ Rendering HMS component with valid props');
  console.log('🔍 HMS Component Props:', {
    hasToken: !!customerToken,
    tokenLength: customerToken ? customerToken.length : 0,
    hasRoomCode: !!roomCode,
    roomCodeValue: roomCode,
    userName: userName,
    permissionsGranted: permissionsGranted,
    connectionError: connectionError
  });
  
  return (
    <View style={{ flex: 1 }}>
      <HMSPrebuilt
        token={customerToken}
        roomCode={!customerToken ? roomCode : undefined}
        options={{ 
          userName,
          // Add HMS configuration options to help with connectivity
          captureNetworkQualityInPreview: false,
          // Try to use alternative endpoints if available
          endpoint: undefined, // Let HMS SDK choose the best endpoint
        }}
        onLeave={() => {
          console.log('🚪 User left HMS room');
          handleRoomLeave();
        }}
        onError={(error) => {
          console.error('🚨 HMS onError:', error);
          console.error('🚨 Error details:', {
            code: error.code,
            message: error.message,
            description: error.description,
            action: error.action,
            name: error.name
          });
          
          // Enhanced error handling for DNS issues
          if (error.code === 2003 || error.message?.includes('Unable to resolve host')) {
            console.error('🌐 DNS Resolution Error - Network connectivity issue');
            console.error('💡 Suggestions:');
            console.error('   1. Check device internet connection');
            console.error('   2. Try switching between WiFi and mobile data');
            console.error('   3. Check if corporate firewall is blocking HMS domains');
            console.error('   4. Try on a different network');
          }
          
          handleConnectionError(error);
        }}
        onJoin={(data) => {
          console.log('✅ Successfully joined HMS room');
          console.log('📊 Join data:', data);
          
          // Store session data when successfully joined
          if (userName && roomCode) {
            SessionManager.storeSessionData({
              userName,
              roomCode,
              customerToken,
              sessionData,
              joinedAt: new Date().toISOString(),
              hmsJoinData: data
            });
          }
        }}
        onPreview={(data) => {
          console.log('📹 HMS Preview started:', data);
        }}
        onDestroy={(data) => {
          console.log('🗑️ HMS Component destroyed:', data);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  connectingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  connectingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  connectingSubtext: {
    color: '#fff',
    fontSize: 14,
    marginTop: 5,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc3545',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  retryButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: '#6c757d',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MeetingScreen;