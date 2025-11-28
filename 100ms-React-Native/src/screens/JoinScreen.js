// src/screens/JoinScreen.js

import React, { useState, useRef, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Platform,
  Alert,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Animated,
  Easing,
} from "react-native";
import { PERMISSIONS, requestMultiple } from "react-native-permissions";
import { SafeAreaView } from "react-native-safe-area-context";

const AckoLogo = require("../assets/acko_icon.png");

const JoinScreen = ({ navigation }) => {
  const [userName, setUserName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [focusedInput, setFocusedInput] = useState(null);

  // Animations
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const contentTranslateY = useRef(new Animated.Value(50)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(headerOpacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 4,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(contentTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.exp),
          useNativeDriver: true,
        }),
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleJoin = async () => {
    if (!userName.trim() || !roomCode.trim()) {
      Alert.alert("Error", "Please enter both username and room code");
      return;
    }

    try {
      const permissions = await requestMultiple([
        PERMISSIONS.ANDROID.CAMERA,
        PERMISSIONS.ANDROID.RECORD_AUDIO,
      ]);

      const cameraGranted = permissions[PERMISSIONS.ANDROID.CAMERA] === "granted";
      const audioGranted = permissions[PERMISSIONS.ANDROID.RECORD_AUDIO] === "granted";

      if (cameraGranted && audioGranted) {
        navigation.navigate("Meeting", { userName, roomCode });
      } else {
        Alert.alert(
          "Permission Required",
          "Camera and Microphone permissions are essential for joining a meeting. Please grant them in your device settings."
        );
      }
    } catch (error) {
      console.error("Permission request error:", error);
      Alert.alert("Error", "Failed to request permissions. Please try again or check settings.");
    }
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.spring(buttonScale, {
        toValue: 0.95,
        friction: 4,
        tension: 150,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        friction: 4,
        tension: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior="height"
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          {/* Header with logo + title */}
          <Animated.View
            style={[
              styles.header,
              {
                opacity: headerOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image source={AckoLogo} style={styles.logo} resizeMode="contain" />
            <Text style={styles.headerText}>Meetings</Text>
          </Animated.View>

          {/* Content */}
          <Animated.View
            style={[
              styles.content,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentTranslateY }],
              },
            ]}
          >
            <Text style={styles.title}>Join a Meeting</Text>

            {/* Input: Username */}
            <View
              style={[
                styles.inputWrapper,
                focusedInput === "username" && styles.inputFocused,
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor="#A0A0A0"
                value={userName}
                onChangeText={setUserName}
                onFocus={() => setFocusedInput("username")}
                onBlur={() => setFocusedInput(null)}
                selectionColor="#7d45e2"
                keyboardAppearance="dark"
              />
            </View>

            {/* Input: Room code */}
            <View
              style={[
                styles.inputWrapper,
                focusedInput === "roomCode" && styles.inputFocused,
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Enter room code"
                placeholderTextColor="#A0A0A0"
                value={roomCode}
                onChangeText={setRoomCode}
                onFocus={() => setFocusedInput("roomCode")}
                onBlur={() => setFocusedInput(null)}
                selectionColor="#7d45e2"
                autoCapitalize="none"
                keyboardAppearance="dark"
              />
            </View>

            {/* Join Button */}
            <Animated.View style={{ transform: [{ scale: buttonScale }], width: "100%" }}>
              <TouchableOpacity
                style={styles.button}
                onPress={() => {
                  animateButton();
                  handleJoin();
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.buttonText}>Join Meeting</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Help Button */}
            <TouchableOpacity style={styles.helpButton} activeOpacity={0.7}>
              <Text style={styles.helpButtonText}>Need help?</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#181A20",
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 48,
  },
  logo: {
    width: 90,
    height: 70,
    marginRight: 14,
  },
  headerText: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#F0F0F0",
    letterSpacing: 1,
  },
  content: {
    alignItems: "center",
    width: "100%",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#F0F0F0",
    marginBottom: 28,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  inputWrapper: {
    width: "100%",
    backgroundColor: "#23242A",
    borderRadius: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#35363C",
  },
  inputFocused: {
    borderColor: "#7d45e2",
    shadowColor: "#7d45e2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  input: {
    height: 56,
    paddingHorizontal: 22,
    fontSize: 17,
    color: "#F0F0F0",
  },
  button: {
    backgroundColor: "#7d45e2",
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#7d45e2",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
    marginBottom: 10,
  },
  buttonText: {
    color: "white",
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  helpButton: {
    marginTop: 20,
    padding: 10,
  },
  helpButtonText: {
    color: "#7d45e2",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});

export default JoinScreen;
