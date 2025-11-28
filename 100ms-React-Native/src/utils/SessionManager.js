// src/utils/SessionManager.js

import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * SessionManager Utility
 * 
 * This utility handles storing and retrieving meeting session data
 * for the React Native client app. It ensures proper session management
 * and handles edge cases like token expiration and network issues.
 * 
 * Fallback: If AsyncStorage is not available, uses in-memory storage
 */
class SessionManager {
  static SESSION_KEY = 'meetingSessionData';
  static TOKEN_KEY = 'meetingToken';
  static USER_DATA_KEY = 'userData';
  
  // Fallback in-memory storage
  static memoryStorage = {};

  /**
   * Safe AsyncStorage wrapper with fallback
   */
  static async safeAsyncStorage(operation, key, value = null) {
    try {
      if (operation === 'getItem') {
        return await AsyncStorage.getItem(key);
      } else if (operation === 'setItem') {
        await AsyncStorage.setItem(key, value);
        return true;
      } else if (operation === 'removeItem') {
        await AsyncStorage.removeItem(key);
        return true;
      } else if (operation === 'multiRemove') {
        await AsyncStorage.multiRemove(value);
        return true;
      }
    } catch (error) {
      console.warn('AsyncStorage not available, using memory storage:', error.message);
      
      // Fallback to memory storage
      if (operation === 'getItem') {
        return this.memoryStorage[key] || null;
      } else if (operation === 'setItem') {
        this.memoryStorage[key] = value;
        return true;
      } else if (operation === 'removeItem') {
        delete this.memoryStorage[key];
        return true;
      } else if (operation === 'multiRemove') {
        value.forEach(k => delete this.memoryStorage[k]);
        return true;
      }
    }
    return null;
  }

  /**
   * Store session data when joining a meeting
   * @param {Object} sessionData - The session data to store
   */
  static async storeSessionData(sessionData) {
    try {
      const sessionWithTimestamp = {
        ...sessionData,
        storedAt: new Date().toISOString(),
        expiresAt: sessionData.expiresAt || this.calculateExpirationTime(),
      };

      await this.safeAsyncStorage('setItem', this.SESSION_KEY, JSON.stringify(sessionWithTimestamp));
      console.log('✅ Session data stored successfully');
      return true;
    } catch (error) {
      console.error('❌ Error storing session data:', error);
      return false;
    }
  }

  /**
   * Retrieve stored session data
   * @returns {Object|null} The stored session data or null if not found/expired
   */
  static async getSessionData() {
    try {
      const storedData = await this.safeAsyncStorage('getItem', this.SESSION_KEY);
      
      if (!storedData) {
        console.log('📱 No session data found');
        return null;
      }

      const sessionData = JSON.parse(storedData);
      
      // Check if session has expired
      if (this.isSessionExpired(sessionData)) {
        console.log('⏰ Session has expired, clearing data');
        await this.clearSessionData();
        return null;
      }

      console.log('✅ Session data retrieved successfully');
      return sessionData;
    } catch (error) {
      console.error('❌ Error retrieving session data:', error);
      return null;
    }
  }

  /**
   * Clear all session data
   */
  static async clearSessionData() {
    try {
      await this.safeAsyncStorage('multiRemove', null, [this.SESSION_KEY, this.TOKEN_KEY, this.USER_DATA_KEY]);
      console.log('🧹 Session data cleared successfully');
      return true;
    } catch (error) {
      console.error('❌ Error clearing session data:', error);
      return false;
    }
  }

  /**
   * Check if session is still valid
   * @param {Object} sessionData - The session data to check
   * @returns {boolean} True if session is valid, false otherwise
   */
  static isSessionValid(sessionData) {
    if (!sessionData) return false;
    
    // Check if session has expired
    if (this.isSessionExpired(sessionData)) {
      return false;
    }

    // Check if required fields are present
    const requiredFields = ['userName', 'roomCode'];
    return requiredFields.every(field => sessionData[field]);
  }

  /**
   * Check if session has expired
   * @param {Object} sessionData - The session data to check
   * @returns {boolean} True if expired, false otherwise
   */
  static isSessionExpired(sessionData) {
    if (!sessionData.expiresAt) return false;
    
    const now = new Date();
    const expiresAt = new Date(sessionData.expiresAt);
    
    return now > expiresAt;
  }

  /**
   * Calculate expiration time (default: 2 hours from now)
   * @returns {string} ISO string of expiration time
   */
  static calculateExpirationTime() {
    const now = new Date();
    const expirationTime = new Date(now.getTime() + (2 * 60 * 60 * 1000)); // 2 hours
    return expirationTime.toISOString();
  }

  /**
   * Store user data for future use
   * @param {Object} userData - User data to store
   */
  static async storeUserData(userData) {
    try {
      await this.safeAsyncStorage('setItem', this.USER_DATA_KEY, JSON.stringify(userData));
      console.log('✅ User data stored successfully');
      return true;
    } catch (error) {
      console.error('❌ Error storing user data:', error);
      return false;
    }
  }

  /**
   * Retrieve stored user data
   * @returns {Object|null} The stored user data or null if not found
   */
  static async getUserData() {
    try {
      const storedData = await this.safeAsyncStorage('getItem', this.USER_DATA_KEY);
      return storedData ? JSON.parse(storedData) : null;
    } catch (error) {
      console.error('❌ Error retrieving user data:', error);
      return null;
    }
  }

  /**
   * Store meeting token
   * @param {string} token - The meeting token to store
   */
  static async storeToken(token) {
    try {
      await this.safeAsyncStorage('setItem', this.TOKEN_KEY, token);
      console.log('✅ Token stored successfully');
      return true;
    } catch (error) {
      console.error('❌ Error storing token:', error);
      return false;
    }
  }

  /**
   * Retrieve stored meeting token
   * @returns {string|null} The stored token or null if not found
   */
  static async getToken() {
    try {
      return await this.safeAsyncStorage('getItem', this.TOKEN_KEY);
    } catch (error) {
      console.error('❌ Error retrieving token:', error);
      return null;
    }
  }

  /**
   * Get session status for debugging
   * @returns {Object} Session status information
   */
  static async getSessionStatus() {
    try {
      const sessionData = await this.getSessionData();
      const userData = await this.getUserData();
      const token = await this.getToken();

      return {
        hasSessionData: !!sessionData,
        hasUserData: !!userData,
        hasToken: !!token,
        isSessionValid: this.isSessionValid(sessionData),
        isSessionExpired: sessionData ? this.isSessionExpired(sessionData) : false,
        sessionData: sessionData,
        userData: userData,
        tokenExists: !!token,
      };
    } catch (error) {
      console.error('❌ Error getting session status:', error);
      return {
        hasSessionData: false,
        hasUserData: false,
        hasToken: false,
        isSessionValid: false,
        isSessionExpired: false,
        error: error.message,
      };
    }
  }
}

export default SessionManager;
