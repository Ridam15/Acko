# Acko Customer Android App

This is the customer-facing Android application for Acko's video calling system. Customers use this app to request video calls with support agents.

## Features

- **Simple Join**: Just enter your name and join the support queue
- **Virtual Lobby**: Real-time waiting room with status updates  
- **Video Calling**: HD video calls with Acko support agents
- **Seamless Flow**: Automatic session creation and room management

## Platform Support

- **Android**: Full support with React Native
- **iOS**: Removed for simplicity (Android-only implementation)

## Setup

1. **Prerequisites**:
   ```bash
   # Ensure you have Android development environment set up
   # - Android Studio
   # - Android SDK
   # - Android device/emulator
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run on Android**:
   ```bash
   npx react-native run-android
   ```

## Key Screens

- **SimpleJoinScreen**: Enter name and join support queue
- **CustomerLobbyScreen**: Wait for agent in virtual lobby  
- **MeetingScreen**: Video call with agent
- **Legacy screens**: CustomerSessionScreen, AuthScreen, JoinRoomScreen (for testing)

## Environment

- Backend API: `http://localhost:3000`
- Agent Dashboard: `http://localhost:5173`

## Usage

1. Open the Android app
2. Enter your name
3. Tap "Join Support Call" 
4. Wait in lobby for an agent to connect
5. Participate in video call with agent
6. Call ends automatically when agent disconnects

**Simple 3-step process**: Name → Join → Video Call

This app works in conjunction with the Acko Agent Dashboard (web app) and Backend API.
