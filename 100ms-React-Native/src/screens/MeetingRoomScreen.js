// src/screens/MeetingRoomScreen.js

import React from 'react';
import { View, Text } from 'react-native';
import { HMSPrebuilt } from '@100mslive/react-native-room-kit';
import { useAppContext } from '../context/AppContext';


const MeetingRoomScreen = ({ route }) => {
  const { username } = useAppContext();
  const { roomCode } = route.params || {};
  
  if (!roomCode) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>No room code provided</Text>
      </View>
    );
  }
  
  return (
    <HMSPrebuilt roomCode={roomCode} userName={username} />
  );
};

export default MeetingRoomScreen;