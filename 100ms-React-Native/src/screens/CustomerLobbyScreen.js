import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  Animated,
  ActivityIndicator,
  ScrollView 
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { apiRequest } from '../config/api';

const CustomerLobbyScreen = ({ route, navigation }) => {
  const { sessionId, customerName, customerToken } = route.params || {};
  const { sessionData, setSessionData } = useAppContext();
  
  const [lobbyStatus, setLobbyStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [queuePosition, setQueuePosition] = useState(null);
  const [previousPosition, setPreviousPosition] = useState(null);
  const [positionChanged, setPositionChanged] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  
  const isMountedRef = useRef(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  console.log('CustomerLobbyScreen loaded:', { sessionId, customerName, hasToken: !!customerToken });

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Pulse animation for waiting indicator
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Join lobby on mount
  useEffect(() => {
    joinLobby();
  }, [sessionId, customerName]);

  // Poll lobby status
  useEffect(() => {
    const interval = setInterval(pollLobbyStatus, 3000);
    pollLobbyStatus(); // Initial poll
    
    return () => clearInterval(interval);
  }, [sessionId]);

  // Stop polling if session is cancelled
  useEffect(() => {
    if (lobbyStatus?.status === 'call_cancelled' || lobbyStatus?.sessionStatus === 'cancelled') {
      console.log('🛑 Session cancelled - stopping polling');
      // The handleSessionCancelled will be called by the polling function
    }
  }, [lobbyStatus]);

  const joinLobby = async () => {
    try {
      console.log('Joining lobby...');
      const response = await apiRequest('/api/customer/sessions/mobile/join-lobby', {
        method: 'POST',
        body: JSON.stringify({ sessionId, customerName }),
      });
      
      if (response.success && isMountedRef.current) {
        console.log('Successfully joined lobby');
        if (response.data) setSessionData(response.data);
      }
    } catch (error) {
      console.error('Failed to join lobby:', error);
      if (isMountedRef.current) {
        Alert.alert('Connection Error', 'Failed to join lobby. Please try again.');
      }
    }
  };

  const pollLobbyStatus = async () => {
    try {
      const response = await apiRequest(
        `/api/customer/sessions/mobile/lobby/status?sessionId=${sessionId}`
      );
      
      if (!response.success || !isMountedRef.current) return;

      setLobbyStatus(response.data);
      if (response.data.position) {
        const newPosition = response.data.position;
        if (previousPosition && newPosition !== previousPosition) {
          console.log(`📈 Queue position changed: ${previousPosition} → ${newPosition}`);
          setPositionChanged(true);
          
          // Show improvement notification if position got better
          if (newPosition < previousPosition) {
            console.log(`🎉 Position improved! Moved from #${previousPosition} to #${newPosition}`);
            setToastMessage(`🎉 Position improved! Now #${newPosition}`);
            setTimeout(() => setToastMessage(''), 3000);
          }
          
          // Reset position changed flag after 3 seconds
          setTimeout(() => setPositionChanged(false), 3000);
        }
        setPreviousPosition(newPosition);
        setQueuePosition(newPosition);
      }
      
      const status = response.data.status;
      const sessionStatus = response.data.sessionStatus;
      
      console.log('Status check:', { status, sessionStatus });
      
      if (status === 'agent_joined' || status === 'active') {
        console.log('Agent joined! Status:', status);
        joinMeeting();
      } else if (status === 'cancelled' || status === 'call_cancelled' || sessionStatus === 'cancelled') {
        console.log('🛑 Session cancelled detected! Status:', status, 'SessionStatus:', sessionStatus);
        console.log('🛑 Calling handleSessionCancelled...');
        handleSessionCancelled();
      }
    } catch (error) {
      console.error('Error polling lobby status:', error);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  const refreshSessionData = async () => {
    try {
      console.log('Refreshing session data...');
      const response = await apiRequest(`/api/sessions/${sessionId}`);
      if (response.success) {
        console.log('Session data refreshed');
        setSessionData(response.data);
        return response.data;
      }
    } catch (error) {
      console.error('Failed to refresh session data:', error);
    }
    return null;
  };

  const validateRoomCode = (code) => {
    return code && typeof code === 'string' && code.length === 24 && /^[a-f0-9]+$/i.test(code);
  };

  const joinMeeting = async () => {
    try {
      let roomCode = sessionData?.session?.roomId || sessionData?.session?.roomCode;
      
      if (!validateRoomCode(roomCode)) {
        console.log('Invalid room code, refreshing...');
        const freshData = await refreshSessionData();
        if (freshData) {
          roomCode = freshData.session?.roomId || freshData.session?.roomCode;
        }
      }
      
      if (!validateRoomCode(roomCode)) {
        console.error('Room code invalid:', roomCode);
        Alert.alert(
          'Room Code Invalid', 
          'The meeting room code is invalid. Please try again.',
          [{ text: 'Go Back', onPress: () => navigation.replace('CustomerSession') }]
        );
        return;
      }
      
      const finalToken = customerToken || sessionData?.customerToken;
      
      console.log('Joining meeting:', { roomCode, hasToken: !!finalToken });
      
      navigation.replace('Meeting', {
        userName: customerName,
        roomCode,
        customerToken: finalToken,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to join meeting: ' + error.message);
    }
  };

  const handleSessionCancelled = () => {
    console.log('🛑 Session cancelled - navigating to main screen');
    if (isMountedRef.current) {
      // Navigate immediately without showing alert to avoid blocking
      navigation.replace('CustomerSession');
    }
  };

  const handleCancel = async () => {
    Alert.alert(
      'Cancel Session',
      'Are you sure you want to cancel your support request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('Cancelling session:', sessionId);
              
              // Call the mobile-specific cancel API
              const response = await apiRequest('/api/customer/sessions/mobile/cancel', {
                method: 'POST',
                body: JSON.stringify({
                  sessionId: sessionId,
                  reason: 'customer_cancelled'
                }),
              });
              
              if (response.success) {
                console.log('Session cancelled successfully');
                // Navigate back to main screen
                navigation.replace('CustomerSession');
              } else {
                console.error('Failed to cancel session:', response.error);
                Alert.alert('Error', 'Failed to cancel session. Please try again.');
              }
            } catch (error) {
              console.error('Error cancelling session:', error);
              Alert.alert('Error', 'Failed to cancel session. Please try again.');
            }
          }
        }
      ]
    );
  };

  // Error state - missing params
  if (!sessionId || !customerName) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Session Information Missing</Text>
        <Text style={styles.errorText}>Please try starting a new session</Text>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => navigation.replace('CustomerSession')}
        >
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Connecting to lobby...</Text>
      </View>
    );
  }

  const isAgentConnecting = lobbyStatus?.status === 'agent_joined';

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View 
        style={[
          styles.header,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>🏥</Text>
        </View>
        <Text style={styles.headerTitle}>Searce Support Lobby</Text>
        <Text style={styles.headerSubtitle}>
          {isAgentConnecting ? 'Connecting you now...' : 'Please wait for an agent'}
        </Text>
      </Animated.View>

      {/* Status Card */}
      <Animated.View 
        style={[
          styles.statusCard,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <Animated.View 
          style={[
            styles.statusIconContainer,
            { transform: [{ scale: pulseAnim }] }
          ]}
        >
          <View style={[
            styles.statusIconCircle,
            isAgentConnecting && styles.statusIconCircleActive
          ]}>
            <Text style={styles.statusIconText}>
              {isAgentConnecting ? '🎉' : '⏳'}
            </Text>
          </View>
        </Animated.View>
        
        <Text style={[
          styles.statusTitle,
          isAgentConnecting && styles.statusTitleActive
        ]}>
          {isAgentConnecting ? 'Agent is ready!' : 'You\'re in the queue'}
        </Text>
        
        <Text style={styles.statusMessage}>
          {isAgentConnecting 
            ? 'Your support agent will connect with you shortly'
            : 'An Searce Health support agent will join you soon'
          }
        </Text>

        {lobbyStatus ? (
          <View style={styles.statusDetails}>
            <StatusBadge 
              icon="📊" 
              label="Status" 
              value={formatStatus(lobbyStatus.status)} 
            />
            {lobbyStatus.position && lobbyStatus.position > 0 ? (
              <StatusBadge 
                icon="🎯" 
                label="Queue Position" 
                value={`#${lobbyStatus.position}${lobbyStatus.totalInQueue ? ` of ${lobbyStatus.totalInQueue}` : ''}`}
                highlight={positionChanged}
              />
            ) : null}
            {lobbyStatus.estimatedWaitTime ? (
              <StatusBadge 
                icon="⏱️" 
                label="Est. Wait" 
                value={lobbyStatus.estimatedWaitTime} 
              />
            ) : null}
            {lobbyStatus.waitingTime > 0 ? (
              <StatusBadge 
                icon="⏰" 
                label="Waiting Time" 
                value={formatWaitingTime(lobbyStatus.waitingTime)} 
              />
            ) : null}
          </View>
        ) : null}
      </Animated.View>

      {/* Session Details */}
      <Animated.View 
        style={[
          styles.detailsCard,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <Text style={styles.cardTitle}>Session Details</Text>
        
        <DetailRow icon="👤" label="Your Name" value={customerName || 'N/A'} />
        <DetailRow icon="🔑" label="Session ID" value={sessionId ? sessionId.slice(0, 8) + '...' : 'N/A'} />
        
        {sessionData?.session?.metadata?.caseId ? (
          <DetailRow 
            icon="📋" 
            label="Case ID" 
            value={sessionData.session.metadata.caseId} 
          />
        ) : null}
        
        {sessionData?.session?.metadata?.department ? (
          <DetailRow 
            icon="🏢" 
            label="Department" 
            value={sessionData.session.metadata.department} 
          />
        ) : null}
      </Animated.View>

      {/* What to Expect */}
      <Animated.View 
        style={[
          styles.expectCard,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <Text style={styles.expectTitle}>What to expect</Text>
        
        <ExpectItem icon="🎥" text="HD video call with our support agent" />
        <ExpectItem icon="🔊" text="Clear two-way audio communication" />
        <ExpectItem icon="📝" text="Session recorded for quality assurance" />
        <ExpectItem icon="⏱️" text="Typical duration: 10-15 minutes" />
      </Animated.View>

      {/* Cancel Button */}
      <TouchableOpacity 
        style={styles.cancelButton}
        onPress={handleCancel}
        activeOpacity={0.7}
      >
        <Text style={styles.cancelButtonText}>Cancel Request</Text>
      </TouchableOpacity>

      {/* Toast Notification */}
      {toastMessage ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
};

// Reusable Components
const StatusBadge = ({ icon, label, value, highlight = false }) => (
  <View style={[styles.statusBadge, highlight && styles.statusBadgeHighlight]}>
    <Text style={styles.statusBadgeIcon}>{icon}</Text>
    <View style={styles.statusBadgeContent}>
      <Text style={styles.statusBadgeLabel}>{label}</Text>
      <Text style={[styles.statusBadgeValue, highlight && styles.statusBadgeValueHighlight]}>{value}</Text>
    </View>
  </View>
);

const DetailRow = ({ icon, label, value }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailLeft}>
      <Text style={styles.detailIcon}>{icon}</Text>
      <Text style={styles.detailLabel}>{label}</Text>
    </View>
    <Text style={styles.detailValue}>{value || 'N/A'}</Text>
  </View>
);

const ExpectItem = ({ icon, text }) => (
  <View style={styles.expectItem}>
    <Text style={styles.expectIcon}>{icon}</Text>
    <Text style={styles.expectText}>{text}</Text>
  </View>
);

// Helper Functions
const formatStatus = (status) => {
  const statusMap = {
    'waiting_for_agent': 'Waiting for Agent',
    'agent_joined': 'Agent Joined',
    'active': 'Active',
    'cancelled': 'Cancelled',
    'call_cancelled': 'Cancelled',
    'call_ended': 'Call Ended',
    'session_not_found': 'Session Not Found'
  };
  return statusMap[status] || status;
};

const formatWaitingTime = (seconds) => {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 30,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  
  // Loading & Error States
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  
  // Header Styles
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  headerIconText: {
    fontSize: 36,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#6b7280',
    fontWeight: '500',
  },
  
  // Status Card Styles
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  statusIconContainer: {
    marginBottom: 20,
  },
  statusIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#dbeafe',
  },
  statusIconCircleActive: {
    backgroundColor: '#dcfce7',
    borderColor: '#bbf7d0',
  },
  statusIconText: {
    fontSize: 48,
  },
  statusTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  statusTitleActive: {
    color: '#16a34a',
  },
  statusMessage: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  statusDetails: {
    width: '100%',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  statusBadgeIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  statusBadgeContent: {
    flex: 1,
  },
  statusBadgeLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  statusBadgeValue: {
    fontSize: 16,
    color: '#1a1a1a',
    fontWeight: '700',
  },
  statusBadgeHighlight: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 2,
  },
  statusBadgeValueHighlight: {
    color: '#d97706',
    fontWeight: '800',
  },
  
  // Toast Styles
  toast: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  toastText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  
  // Details Card Styles
  detailsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  detailLabel: {
    fontSize: 15,
    color: '#6b7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 15,
    color: '#1a1a1a',
    fontWeight: '700',
  },
  
  // Expect Card Styles
  expectCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  expectTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 16,
  },
  expectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  expectIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  expectText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  
  // Button Styles
  primaryButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CustomerLobbyScreen;