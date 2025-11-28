// API Configuration for Android App
// Use environment variables for IP address configuration
import { API_BASE_URL } from '@env';
// Fallback URL if environment variable is not loaded
// const FALLBACK_URL = 'https://hello-acko-281319555566.asia-south1.run.app';
const FALLBACK_URL = 'https://dd36d1509bc6.ngrok-free.app';


// Debug environment variable loading
console.log('🔍 Environment variable API_BASE_URL:', API_BASE_URL);
console.log('🔍 Fallback URL:', FALLBACK_URL);

// Force use the correct IP address for now
// const selectedBaseUrl = 'https://hello-acko-281319555566.asia-south1.run.app';
const selectedBaseUrl = 'https://dd36d1509bc6.ngrok-free.app';

console.log('🔍 Selected BASE_URL (forced):', selectedBaseUrl);

const API_CONFIG = {
  // Use environment variable for base URL, with fallback
  BASE_URL: selectedBaseUrl,
  
  // API Endpoints
  ENDPOINTS: {
    SESSIONS: '/api/sessions',
    JOIN_LOBBY: '/api/sessions/join-lobby',
    START_CALL: '/api/sessions/start-call',
    END_CALL: '/api/sessions/end-call',
    LOBBY_STATUS: '/api/sessions/lobby/status',
    GENERATE_TOKEN: '/api/calls/generate-auth-token',
    HEALTHCHECK: '/healthcheck',
  },
  
  // Request timeout in milliseconds
  TIMEOUT: 30000,
  
  // Default headers
  HEADERS: {
    'Content-Type': 'application/json',
  },
};

// Helper function to build full API URL
export const getApiUrl = (endpoint) => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Helper function to test API connectivity
const testApiConnectivity = async (baseUrl) => {
  try {
    console.log(`🔍 Testing ${baseUrl}/healthcheck...`);
    const response = await fetch(`${baseUrl}/healthcheck`, {
      method: 'GET',
      timeout: 10000, // Increased timeout for physical devices
      headers: API_CONFIG.HEADERS,
    });
    
    if (response.ok) {
      console.log(`✅ ${baseUrl} is reachable and responding`);
      return true;
    } else {
      console.log(`❌ ${baseUrl} responded with status: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ ${baseUrl} failed: ${error.message}`);
    console.log(`   Error type: ${error.name}`);
    console.log(`   Error code: ${error.code || 'N/A'}`);
    return false;
  }
};

// Alternative URLs to try if the primary URL fails
const ALTERNATIVE_URLS = [
  'https://dd36d1509bc6.ngrok-free.app',
  'https://hello-acko-281319555566.asia-south1.run.app',
  'http://134.231.216.251:3000',
  'http://49.36.243.166:3000', // Current machine IP
  'http://10.173.150.216:3000', // Current machine IP
  'http://10.245.32.16:3000', // Previous IP
  'http://192.168.31.9:3000',    // IP from logs
  'http://192.168.0.141:3000',
  'http://10.240.1.64:3000',
  'http://192.168.193.181:3000',
  'http://192.168.1.141:3000',
  'http://10.0.2.2:3000', // Android emulator
  'http://localhost:3000'
];

// Helper function to find working API URL
const findWorkingApiUrl = async () => {
  console.log('Testing API connectivity...');
  
  for (const baseUrl of ALTERNATIVE_URLS) {
    console.log(`Testing ${baseUrl}...`);
    const isWorking = await testApiConnectivity(baseUrl);
    if (isWorking) {
      console.log(`✅ Found working API URL: ${baseUrl}`);
      return baseUrl;
    }
  }
  
  throw new Error('No working API URL found. Please check if the backend server is running.');
};

// Helper function to make API requests with error handling and automatic fallback
export const apiRequest = async (endpoint, options = {}) => {
  let workingBaseUrl = API_CONFIG.BASE_URL;
  
  const config = {
    timeout: API_CONFIG.TIMEOUT,
    headers: API_CONFIG.HEADERS,
    ...options,
  };
  
  try {
    // First try with the configured base URL
    let url = `${workingBaseUrl}${endpoint}`;
    console.log(`Making API request to: ${url}`);
    
    const response = await fetch(url, config);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`API response from ${endpoint}:`, data);
    return data;
  } catch (error) {
    console.error(`API request failed for ${endpoint} with primary URL:`, error.message);
    
    // Try to find a working URL and retry
    try {
      console.log('Attempting to find alternative API URL...');
      workingBaseUrl = await findWorkingApiUrl();
      const fallbackUrl = `${workingBaseUrl}${endpoint}`;
      
      console.log(`Retrying with fallback URL: ${fallbackUrl}`);
      const response = await fetch(fallbackUrl, config);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log(`API response from ${endpoint} (fallback):`, data);
      
      // Update the base URL for future requests
      API_CONFIG.BASE_URL = workingBaseUrl;
      console.log(`Updated base URL to: ${workingBaseUrl}`);
      
      return data;
    } catch (fallbackError) {
      console.error(`All API requests failed for ${endpoint}:`, fallbackError.message);
      throw new Error(`Network request failed: ${fallbackError.message}`);
    }
  }
};

// Function to get network information for debugging
export const getNetworkInfo = () => {
  const info = {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    onLine: navigator.onLine,
    connection: navigator.connection ? {
      effectiveType: navigator.connection.effectiveType,
      downlink: navigator.connection.downlink,
      rtt: navigator.connection.rtt
    } : 'Not available',
    timestamp: new Date().toISOString()
  };
  
  console.log('📱 Device Network Info:', info);
  return info;
};

// Function to test API connectivity manually
export const testApiConnection = async () => {
  try {
    console.log('🔍 Testing API connectivity...');
    console.log('📱 Device info:', getNetworkInfo());
    
    const workingUrl = await findWorkingApiUrl();
    console.log(`✅ API is accessible at: ${workingUrl}`);
    return { success: true, url: workingUrl };
  } catch (error) {
    console.error('❌ API connectivity test failed:', error.message);
    console.log('💡 Troubleshooting tips:');
    console.log('   1. Make sure your phone and computer are on the same WiFi network');
    console.log('   2. Check if your computer\'s firewall is blocking port 3000');
    console.log('   3. Try using your computer\'s IP address instead of localhost');
    console.log('   4. Restart both your phone and computer\'s WiFi');
    return { success: false, error: error.message };
  }
};

// Convenience functions for common HTTP methods
export const apiGet = async (endpoint, options = {}) => {
  return apiRequest(endpoint, {
    method: 'GET',
    ...options
  });
};

export const apiPost = async (endpoint, data, options = {}) => {
  return apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
    ...options
  });
};

export const apiPut = async (endpoint, data, options = {}) => {
  return apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...options
  });
};

export const apiDelete = async (endpoint, options = {}) => {
  return apiRequest(endpoint, {
    method: 'DELETE',
    ...options
  });
};

export default API_CONFIG; 