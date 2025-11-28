import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView,
  ActivityIndicator,
  Animated 
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../config/api';

const CustomerSessionScreen = ({ navigation }) => {
  const { setSessionData } = useAppContext();
  const { signOut, user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const isMountedRef = useRef(true);
  const timeoutRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    console.log('profile', profile);
    
    // Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('🚪 Signing out user...');
              await signOut();
              console.log('✅ User signed out successfully');
            } catch (error) {
              console.error('❌ Sign out failed:', error.message);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  const createSession = async () => {
    if (loading) return;

    if (!user?.email) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    setLoading(true);

    try {
      const customerName = profile.name;
      
      console.log('Creating session with:', {
        customerName,
        customerEmail: profile.email,
        profileData: profile
      });

      const data = await apiRequest('/api/customer/sessions/mobile', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail: user.email,
          customerPhoneNumber: '',
          caseId: '',
          department: 'General',
          priority: 'medium',
          enableRecording: true,
          enableTranscription: true,
        }),
      });

      if (!isMountedRef.current) return;

      if (data.success) {
        setSessionData(data.data);
        
        timeoutRef.current = setTimeout(() => {
          if (isMountedRef.current) {
            navigation.replace('Lobby', {
              sessionId: data.data.session.id,
              customerName,
              customerToken: data.data.customerToken,
            });
          }
        }, 100);
      } else {
        Alert.alert('Error', data.error || 'Failed to create session');
      }
    } catch (error) {
      if (isMountedRef.current) {
        Alert.alert('Error', 'Failed to connect to server: ' + error.message);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const getFirstName = () => {
    return profile?.name?.split(' ')[0] || 'there';
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.brandContainer}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>🏥</Text>
            </View>
            <View style={styles.brandText}>
              <Text style={styles.brandName}>Searce Support</Text>
              <Text style={styles.brandTagline}>We're here to help</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.logoutButton} 
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutIcon}>👋</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <Animated.View 
        style={[
          styles.mainContent,
          { 
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <Text style={styles.greeting}>Hello, {getFirstName()}! 👋</Text>
          <Text style={styles.welcomeMessage}>
            Need assistance? Start a video call with our support team
          </Text>
          <View style={styles.userBadge}>
            <Text style={styles.userBadgeIcon}>✉️</Text>
            <Text style={styles.userBadgeText}>{user?.email}</Text>
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity 
          style={[styles.callButton, loading && styles.callButtonDisabled]}
          onPress={createSession}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.loadingText}>Connecting...</Text>
            </View>
          ) : (
            <View style={styles.buttonContent}>
              <View style={styles.iconContainer}>
                <Text style={styles.callIcon}>📹</Text>
              </View>
              <Text style={styles.callButtonText}>Start Video Call</Text>
              <Text style={styles.callButtonSubtext}>Tap to connect</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Features Grid */}
        <View style={styles.featuresGrid}>
          <FeatureCard 
            icon="⚡" 
            title="Fast Response" 
            description="Average wait time 2-3 min"
          />
          <FeatureCard 
            icon="🔒" 
            title="Secure & Private" 
            description="End-to-end encrypted"
          />
          <FeatureCard 
            icon="📝" 
            title="Recorded" 
            description="For quality assurance"
          />
          <FeatureCard 
            icon="💬" 
            title="Expert Support" 
            description="Professional assistance"
          />
        </View>

        {/* Info Section */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>What to expect</Text>
          <InfoItem icon="1️⃣" text="You'll enter a virtual waiting room" />
          <InfoItem icon="2️⃣" text="Our agent will join when available" />
          <InfoItem icon="3️⃣" text="Have your case details ready" />
        </View>
      </Animated.View>
    </ScrollView>
  );
};

// Reusable Components
const FeatureCard = ({ icon, title, description }) => (
  <View style={styles.featureCard}>
    <Text style={styles.featureIcon}>{icon}</Text>
    <Text style={styles.featureTitle}>{title}</Text>
    <Text style={styles.featureDescription}>{description}</Text>
  </View>
);

const InfoItem = ({ icon, text }) => (
  <View style={styles.infoItem}>
    <Text style={styles.infoItemIcon}>{icon}</Text>
    <Text style={styles.infoItemText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  scrollContent: {
    paddingBottom: 30,
  },
  
  // Header Styles
  header: {
    backgroundColor: '#fff',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoIcon: {
    fontSize: 24,
  },
  brandText: {
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  brandTagline: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutIcon: {
    fontSize: 20,
  },
  
  // Main Content Styles
  mainContent: {
    padding: 20,
  },
  welcomeCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  welcomeMessage: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
    marginBottom: 16,
  },
  userBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  userBadgeIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  userBadgeText: {
    fontSize: 13,
    color: '#4b5563',
    fontWeight: '500',
  },
  
  // Call Button Styles
  callButton: {
    backgroundColor: '#10b981',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  callButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowOpacity: 0.1,
  },
  buttonContent: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  callIcon: {
    fontSize: 32,
  },
  callButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  callButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  
  // Features Grid
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  featureCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    width: '48%',
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  featureIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
    textAlign: 'center',
  },
  featureDescription: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  
  // Info Card
  infoCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoItemIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  infoItemText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    lineHeight: 20,
  },
});

export default CustomerSessionScreen;