// src/screens/RejoinScreen.js

import React, { useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Animated,
  Easing,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import SessionManager from "../utils/SessionManager";

const AckoIcon = require("../assets/acko_icon.png");

const RejoinScreen = ({ route, navigation }) => {
  const { userName, roomCode, sessionData } = route.params || {};
  
  // State management
  const [isRejoining, setIsRejoining] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionValid, setSessionValid] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Animations
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(40)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start animations
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 4,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.exp),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Check session validity
    checkSessionValidity();
  }, []);

  /**
   * Check if the session is still valid and can be rejoined
   */
  const checkSessionValidity = async () => {
    try {
      setIsCheckingSession(true);
      
      // Get session status using SessionManager
      const sessionStatus = await SessionManager.getSessionStatus();
      console.log('RejoinScreen - Session status:', sessionStatus);
      
      if (!sessionStatus.hasSessionData) {
        console.log('RejoinScreen - No session data found');
        setErrorMessage('No session data found');
        setSessionValid(false);
        return;
      }

      if (sessionStatus.isSessionExpired) {
        console.log('RejoinScreen - Session expired');
        setErrorMessage('Session has expired');
        setSessionValid(false);
      } else if (sessionStatus.isSessionValid) {
        console.log('RejoinScreen - Session valid');
        setSessionValid(true);
        setErrorMessage('');
      } else {
        console.log('RejoinScreen - Session invalid');
        setErrorMessage('Session data is invalid');
        setSessionValid(false);
      }
      
    } catch (error) {
      console.error('Error checking session validity:', error);
      setErrorMessage('Failed to check session status');
      setSessionValid(false);
    } finally {
      setIsCheckingSession(false);
    }
  };

  /**
   * Animate button press
   */
  const animateButton = (action) => {
    Animated.sequence([
      Animated.spring(buttonScale, {
        toValue: 0.95,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start(() => action());
  };

  /**
   * Handle rejoin meeting
   */
  const handleRejoin = async () => {
    if (!sessionValid) {
      Alert.alert(
        'Cannot Rejoin',
        'The session is no longer available. Please start a new meeting.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setIsRejoining(true);
      
      // Get stored session data using SessionManager
      const sessionInfo = await SessionManager.getSessionData();
      
      if (!sessionInfo) {
        throw new Error('No session data available');
      }

      console.log('RejoinScreen - Session info for navigation:', {
        userName: userName || sessionInfo.userName,
        roomCode: roomCode || sessionInfo.roomCode,
        customerToken: sessionInfo.customerToken ? 'EXISTS' : 'MISSING',
        hasSessionData: !!sessionInfo
      });

      // Navigate to meeting with session data
      navigation.replace("Meeting", {
        userName: userName || sessionInfo.userName,
        roomCode: roomCode || sessionInfo.roomCode,
        customerToken: sessionInfo.customerToken, // Add the missing customerToken
        sessionData: sessionInfo,
        isRejoin: true
      });
      
    } catch (error) {
      console.error('Error rejoining meeting:', error);
      Alert.alert(
        'Rejoin Failed',
        'Unable to rejoin the meeting. Please try again or start a new meeting.',
        [
          { text: 'Try Again', onPress: () => setIsRejoining(false) },
          { text: 'Start New', onPress: handleBack }
        ]
      );
    }
  };

  /**
   * Handle back to main page
   */
  const handleBack = () => {
    // Clear stored session data using SessionManager
    SessionManager.clearSessionData();
    navigation.replace("SimpleJoin");
  };

  /**
   * Handle refresh session check
   */
  const handleRefresh = () => {
    checkSessionValidity();
  };

  // Debug logging for render
  console.log('RejoinScreen - Render state:', {
    isCheckingSession: Boolean(isCheckingSession),
    sessionValid: Boolean(sessionValid),
    errorMessage: String(errorMessage || ''),
    isRejoining: Boolean(isRejoining)
  });

  // Safety checks to ensure all values are properly typed
  const safeIsCheckingSession = Boolean(isCheckingSession);
  const safeSessionValid = Boolean(sessionValid);
  const safeErrorMessage = String(errorMessage || '');
  const safeIsRejoining = Boolean(isRejoining);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Logo Animation */}
        <Animated.Image
          source={AckoIcon}
          style={[
            styles.icon,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
          resizeMode="contain"
        />

        {/* Text + Buttons Animation */}
        <Animated.View
          style={{
            opacity: contentOpacity,
            transform: [{ translateY: contentTranslateY }],
            alignItems: "center",
            width: "100%",
          }}
        >
          <Text style={styles.title}>Meeting Ended</Text>
          <Text style={styles.subtitle}>You have left the meeting.</Text>

          {/* Session Status */}
          {safeIsCheckingSession ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="small" color="#7d45e2" />
              <Text style={styles.statusText}>Checking session status...</Text>
            </View>
          ) : (
            <View style={styles.statusContainer}>
              <Text style={[
                styles.statusText,
                { color: safeSessionValid ? '#4CAF50' : '#F44336' }
              ]}>
                {safeSessionValid ? 'Session available for rejoin' : 'Session no longer available'}
              </Text>
              {safeErrorMessage && safeErrorMessage.length > 0 ? (
                <Text style={styles.errorText}>{safeErrorMessage}</Text>
              ) : null}
            </View>
          )}

          {/* Rejoin Button */}
          <Animated.View style={{ transform: [{ scale: buttonScale }], width: "100%", maxWidth: 300 }}>
            <TouchableOpacity 
              style={[
                styles.button, 
                (!safeSessionValid || safeIsRejoining) ? styles.buttonDisabled : null
              ]} 
              onPress={handleRejoin} 
              activeOpacity={0.85}
              disabled={!safeSessionValid || safeIsRejoining}
            >
              {safeIsRejoining ? (
                <View style={styles.buttonContent}>
                  <ActivityIndicator size="small" color="white" style={{ marginRight: 10 }} />
                  <Text style={styles.buttonText}>Rejoining...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Rejoin Meeting</Text>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Refresh Button */}
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={handleRefresh} 
            activeOpacity={0.75}
            disabled={safeIsCheckingSession}
          >
            <Text style={styles.refreshButtonText}>Refresh Status</Text>
          </TouchableOpacity>

          {/* Back Button */}
          <TouchableOpacity style={styles.secondaryButton} onPress={handleBack} activeOpacity={0.75}>
            <Text style={styles.secondaryButtonText}>Go to Main Page</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#181A20",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  icon: {
    width: 120,
    height: 120,
    marginBottom: 30,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#F0F0F0",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#A0A0A0",
    marginBottom: 20,
    textAlign: "center",
  },
  statusContainer: {
    alignItems: "center",
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#F44336",
    textAlign: "center",
    marginTop: 5,
  },
  button: {
    backgroundColor: "#7d45e2",
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 15,
    width: "100%",
    shadowColor: "#7d45e2",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
  },
  buttonDisabled: {
    backgroundColor: "#666",
    shadowOpacity: 0.1,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },
  refreshButton: {
    backgroundColor: "transparent",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    width: "100%",
    maxWidth: 300,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#7d45e2",
  },
  refreshButtonText: {
    color: "#7d45e2",
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    width: "100%",
    maxWidth: 300,
    borderWidth: 1,
    borderColor: "#7d45e2",
  },
  secondaryButtonText: {
    color: "#7d45e2",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default RejoinScreen;
