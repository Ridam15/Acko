import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  ActivityIndicator 
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { apiRequest } from '../config/api';

const SimpleJoinScreen = ({ navigation }) => {
  const { setSessionData } = useAppContext();
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const isMountedRef = useRef(true);

  // Cleanup function to prevent memory leaks
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleJoinCall = async () => {
    if (!customerName.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setLoading(true);

    try {
      // Create session with backend (automatically creates HMS room)
      const data = await apiRequest('/api/customer/sessions/mobile', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          department: 'General Support',
          priority: 'medium',
          enableRecording: true,
          enableTranscription: true,
        }),
      });

      if (data.success) {
        // Store session data in context
        setSessionData(data.data);
        
        // Navigate directly to lobby (waiting for agent)
        navigation.replace('Lobby', {
          sessionId: data.data.session.id,
          customerName: customerName.trim(),
          customerToken: data.data.customerToken,
        });
      } else {
        Alert.alert('Error', data.error || 'Failed to join. Please try again.');
      }
    } catch (error) {
      if (isMountedRef.current) {
        Alert.alert('Error', 'Failed to connect to server. Please check your internet connection.');
      }
      console.error('Join error:', error);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🏥</Text>
        <Text style={styles.title}>Searce Support</Text>
        <Text style={styles.subtitle}>Connect with our support team</Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.label}>Your Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          value={customerName}
          onChangeText={setCustomerName}
          editable={!loading}
          autoCapitalize="words"
          returnKeyType="next"
        />

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email address"
          value={customerEmail}
          onChangeText={setCustomerEmail}
          editable={!loading}
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={handleJoinCall}
        />

        <TouchableOpacity 
          style={[styles.joinButton, loading && styles.joinButtonDisabled]}
          onPress={handleJoinCall}
          disabled={loading || !customerName.trim()}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.joinButtonText}>Connecting...</Text>
            </View>
          ) : (
            <Text style={styles.joinButtonText}>📞 Join Support Call</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.debugButton}
          onPress={() => navigation.navigate('NetworkTest')}
        >
          <Text style={styles.debugButtonText}>🔧 Test Network Connection</Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>✨ What happens next?</Text>
          <Text style={styles.infoText}>
            • You'll be placed in a waiting room{'\n'}
            • An Searce agent will join when available{'\n'}
            • Average wait time: 2-3 minutes{'\n'}
            • Your call will be recorded for quality
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Need immediate assistance? Call us at 1800-XXX-XXXX
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
    backgroundColor: '#fff',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logo: {
    fontSize: 60,
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  formContainer: {
    flex: 1,
    padding: 30,
    justifyContent: 'center',
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 15,
    padding: 18,
    fontSize: 16,
    color: '#333',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  joinButton: {
    backgroundColor: '#007bff',
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#007bff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  joinButtonDisabled: {
    backgroundColor: '#6c757d',
    shadowOpacity: 0.1,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  debugButton: {
    backgroundColor: '#6c757d',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#5a6268',
  },
  debugButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#e7f3ff',
    padding: 20,
    borderRadius: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#007bff',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0056b3',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#495057',
    lineHeight: 22,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
  },
});

export default SimpleJoinScreen; 