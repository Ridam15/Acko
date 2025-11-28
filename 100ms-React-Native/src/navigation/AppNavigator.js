// src/navigation/AppNavigator.js

import React from 'react';
// Import navigation core functionalities.
import { NavigationContainer } from '@react-navigation/native';
// Import the stack navigator, which allows transitioning between screens.
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

// Import the screens you've created.
import AuthScreen from '../screens/AuthScreen';
import JoinRoomScreen from '../screens/JoinRoomScreen';
import MeetingRoomScreen from '../screens/MeetingRoomScreen';
import MeetingScreen from '../screens/MeetingScreen';
import CustomerSessionScreen from '../screens/CustomerSessionScreen';
import CustomerLobbyScreen from '../screens/CustomerLobbyScreen';
import SimpleJoinScreen from '../screens/SimpleJoinScreen';
import RejoinScreen from '../screens/RejoinScreen';
import NetworkTest from '../components/NetworkTest';

// Import authentication context
import { useAuth } from '../context/AuthContext';

// Create a new Stack navigator instance.
const Stack = createNativeStackNavigator();

// Loading screen component
const LoadingScreen = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#007bff" />
  </View>
);

/**
 * The main navigator for the application.
 * It defines all the screens and their presentation options.
 */
const AppNavigator = () => {
  const { isAuthenticated, loading, isCustomer, profile } = useAuth();

  console.log('🧭 AppNavigator: Auth state:', { isAuthenticated, loading, isCustomer: isCustomer() });
  console.log('🧭 AppNavigator: Profile data:', { profile });

  // Show loading screen while checking authentication
  if (loading) {
    return <LoadingScreen />;
  }

  // Determine the initial route based on authentication state
  const getInitialRoute = () => {
    if (isAuthenticated && isCustomer()) {
      console.log('🧭 AppNavigator: User is authenticated customer, routing to CustomerSession');
      return "CustomerSession";
    }
    console.log('🧭 AppNavigator: User not authenticated, routing to Auth');
    return "Auth";
  };

  return (
    // The NavigationContainer is the root component that manages the navigation tree.
    <NavigationContainer>
      {/* The Stack.Navigator contains all the screens in the stack. */}
      <Stack.Navigator
        // `initialRouteName` sets the first screen to be displayed when the app loads.
        initialRouteName={getInitialRoute()}
        // `screenOptions` apply default styles/behaviors to all screens in this navigator.
        screenOptions={{
          headerStyle: { backgroundColor: '#007bff' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
          animation: 'slide_from_right', // A nice transition animation.
        }}
      > 
        {/* Define the "Auth" screen. */}
        <Stack.Screen
          name="Auth"
          component={AuthScreen}
          options={{ headerShown: false }} // Hide header for auth screen
        />
        {/* Define the "JoinRoom" screen. */}
        <Stack.Screen
          name="JoinRoom"
          component={JoinRoomScreen}
          options={{ headerShown: false }}
        />
        {/* Define the "MeetingRoom" screen. */}
        <Stack.Screen
          name="MeetingRoom"
          component={MeetingRoomScreen}
          // We hide the header for the meeting room to have a full-screen video experience.
          options={{ headerShown: false }}
        />
        {/* Define the "CustomerSession" screen. */}
        <Stack.Screen
          name="CustomerSession"
          component={CustomerSessionScreen}
          options={{ headerShown: false }}
        />
        {/* Define the "Lobby" screen. */}
        <Stack.Screen
          name="Lobby"
          component={CustomerLobbyScreen}
          options={{ headerShown: false, headerBackVisible: false }}
        />
        {/* Define the "Meeting" screen for video calls. */}
        <Stack.Screen
          name="Meeting"
          component={MeetingScreen}
          options={{ headerShown: false }}
        />
        {/* Define the "SimpleJoin" screen. */}
        <Stack.Screen
          name="SimpleJoin"
          component={SimpleJoinScreen}
          options={{ headerShown: false }}
        />
        {/* Define the "NetworkTest" screen for debugging. */}
        <Stack.Screen
          name="NetworkTest"
          component={NetworkTest}
          options={{ headerShown: false }}
        />
        {/* Define the "Rejoin" screen for rejoining meetings. */}
        <Stack.Screen
          name="Rejoin"
          component={RejoinScreen}
          options={{ 
            title: 'Rejoin Meeting',
            headerBackVisible: false,
            headerShown: false 
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});

export default AppNavigator;