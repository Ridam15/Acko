// API Configuration
const API_CONFIG = {
  // Base URL for API requests - using environment variable
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://hello-acko-281319555566.asia-south1.run.app',
  
  // Alternative URLs to try if primary fails
  FALLBACK_URLS: import.meta.env.VITE_API_FALLBACK_URLS 
    ? import.meta.env.VITE_API_FALLBACK_URLS.split(',').map(url => url.trim())
    : [
      'https://hello-acko-281319555566.asia-south1.run.app',
        'http://localhost:3000',  // For local development
        'http://127.0.0.1:3000',
      ],
  
  // Request timeout in milliseconds
  TIMEOUT: 10000,
  
  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000
};

// Function to get authentication token
let getAuthToken = null;

// Function to set the auth token getter
export const setAuthTokenGetter = (tokenGetter) => {
  getAuthToken = tokenGetter;
};

// Function to update base URL dynamically
export const updateBaseUrl = (newUrl) => {
  API_CONFIG.BASE_URL = newUrl;
  console.log(`🔄 Updated API base URL to: ${newUrl}`);
};

// Function to get current base URL
export const getBaseUrl = () => API_CONFIG.BASE_URL;

// Enhanced fetch function with fallback URLs and retry logic
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  // Get authentication token if available
  let authHeaders = {};
  if (getAuthToken) {
    try {
      const token = getAuthToken();
      if (token) {
        authHeaders['Authorization'] = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get auth token:', error.message);
    }
  }
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers
    },
    timeout: API_CONFIG.TIMEOUT,
    ...options
  };

  let lastError = null;
  
  // Try primary URL first
  try {
    console.log(`🌐 Making API request to: ${url}`);
    const response = await fetch(url, defaultOptions);
    
    if (response.ok) {
      return response;
    } else {
      // For 404 errors, don't try fallback URLs as the resource doesn't exist
      if (response.status === 404) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.warn(`⚠️ Primary API request failed: ${error.message}`);
    lastError = error;
    
    // Don't try fallback URLs for 404 errors
    if (error.message.includes('404')) {
      throw error;
    }
  }

  // Try fallback URLs
  for (const fallbackUrl of API_CONFIG.FALLBACK_URLS) {
    if (fallbackUrl === API_CONFIG.BASE_URL) continue; // Skip if already tried
    
    try {
      const fallbackEndpoint = `${fallbackUrl}${endpoint}`;
      console.log(`🔄 Trying fallback URL: ${fallbackEndpoint}`);
      
      const response = await fetch(fallbackEndpoint, defaultOptions);
      
      if (response.ok) {
        console.log(`✅ Fallback URL successful: ${fallbackUrl}`);
        // Update base URL for future requests
        API_CONFIG.BASE_URL = fallbackUrl;
        return response;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.warn(`⚠️ Fallback URL failed (${fallbackUrl}): ${error.message}`);
      lastError = error;
    }
  }

  // All URLs failed
  console.error(`❌ All API URLs failed. Last error: ${lastError.message}`);
  throw new Error(`Network request failed: Unable to reach any API endpoint. Last error: ${lastError.message}`);
};

// Convenience methods for common HTTP methods
export const apiGet = (endpoint, options = {}) => 
  apiRequest(endpoint, { ...options, method: 'GET' });

export const apiPost = (endpoint, data, options = {}) => 
  apiRequest(endpoint, { 
    ...options, 
    method: 'POST', 
    body: JSON.stringify(data) 
  });

export const apiPut = (endpoint, data, options = {}) => 
  apiRequest(endpoint, { 
    ...options, 
    method: 'PUT', 
    body: JSON.stringify(data) 
  });

export const apiDelete = (endpoint, options = {}) => 
  apiRequest(endpoint, { ...options, method: 'DELETE' });

// Health check function
export const checkApiHealth = async () => {
  try {
    const response = await apiGet('/healthcheck');
    const data = await response.json();
    console.log('🏥 API Health Check:', data);
    return { healthy: true, data };
  } catch (error) {
    console.error('❌ API Health Check Failed:', error.message);
    return { healthy: false, error: error.message };
  }
};

// Test all API endpoints
export const testApiConnectivity = async () => {
  console.log('🔍 Testing API connectivity...');
  
  const results = [];
  
  for (const url of [API_CONFIG.BASE_URL, ...API_CONFIG.FALLBACK_URLS]) {
    try {
      const response = await fetch(`${url}/healthcheck`, {
        method: 'GET',
        timeout: 5000
      });
      
      if (response.ok) {
        const data = await response.json();
        results.push({ url, status: 'success', data });
        console.log(`✅ ${url} - OK`);
      } else {
        results.push({ url, status: 'error', error: `HTTP ${response.status}` });
        console.log(`❌ ${url} - HTTP ${response.status}`);
      }
    } catch (error) {
      results.push({ url, status: 'error', error: error.message });
      console.log(`❌ ${url} - ${error.message}`);
    }
  }
  
  return results;
};

export default API_CONFIG;
