import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { apiRequest, testApiConnection } from '../config/api';

const NetworkTest = () => {
  const [testResults, setTestResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const addTestResult = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setTestResults(prev => [...prev, { message, type, timestamp }]);
  };

  const clearResults = () => {
    setTestResults([]);
  };

  const testConnectivity = async () => {
    setIsLoading(true);
    addTestResult('🔍 Starting connectivity test...', 'info');
    
    try {
      const result = await testApiConnection();
      if (result.success) {
        addTestResult(`✅ API is accessible at: ${result.url}`, 'success');
      } else {
        addTestResult(`❌ API connectivity failed: ${result.error}`, 'error');
      }
    } catch (error) {
      addTestResult(`❌ Test failed: ${error.message}`, 'error');
    }
    
    setIsLoading(false);
  };

  const testSessionsEndpoint = async () => {
    setIsLoading(true);
    addTestResult('🔍 Testing /api/sessions endpoint...', 'info');
    
    try {
      const data = await apiRequest('/api/sessions');
      addTestResult(`✅ Sessions endpoint working: ${JSON.stringify(data)}`, 'success');
    } catch (error) {
      addTestResult(`❌ Sessions endpoint failed: ${error.message}`, 'error');
    }
    
    setIsLoading(false);
  };

  const testHealthCheck = async () => {
    setIsLoading(true);
    addTestResult('🔍 Testing health check endpoint...', 'info');
    
    try {
      const data = await apiRequest('/healthcheck');
      addTestResult(`✅ Health check working: ${JSON.stringify(data)}`, 'success');
    } catch (error) {
      addTestResult(`❌ Health check failed: ${error.message}`, 'error');
    }
    
    setIsLoading(false);
  };

  const runAllTests = async () => {
    clearResults();
    addTestResult('🚀 Running all network tests...', 'info');
    
    await testConnectivity();
    await testHealthCheck();
    await testSessionsEndpoint();
    
    addTestResult('✅ All tests completed', 'info');
  };

  const getResultStyle = (type) => {
    switch (type) {
      case 'success':
        return styles.successText;
      case 'error':
        return styles.errorText;
      default:
        return styles.infoText;
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Network Connectivity Test</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={runAllTests}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Testing...' : 'Run All Tests'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={testConnectivity}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Test Connectivity</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={testHealthCheck}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Test Health Check</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={testSessionsEndpoint}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Test Sessions</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearResults}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>Clear Results</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {testResults.map((result, index) => (
          <Text key={index} style={[styles.resultText, getResultStyle(result.type)]}>
            [{result.timestamp}] {result.message}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  resultText: {
    fontSize: 14,
    marginBottom: 5,
    fontFamily: 'monospace',
  },
  successText: {
    color: '#34C759',
  },
  errorText: {
    color: '#FF3B30',
  },
  infoText: {
    color: '#007AFF',
  },
});

export default NetworkTest;