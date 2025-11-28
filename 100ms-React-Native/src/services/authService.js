// Authentication service for React Native app (Customer)
// Using backend-only authentication to avoid Firebase client SDK issues
import { apiPost, apiGet } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.userToken = null;
    this.isAuthenticated = false;
  }

  // Sign in with email and password (Backend-only)
  async signIn(email, password) {
    try {
      console.log('🔐 Signing in user:', email);
      
      // Use the signin endpoint for existing users
      const response = await apiPost('/api/firebase/signin', {
        email,
        password
      });
      
      if (response.success) {
        this.currentUser = response.data.user;
        this.userToken = response.data.token; // Use the token from backend response
        this.isAuthenticated = true;
        
        // Store user data in AsyncStorage
        await AsyncStorage.setItem('user', JSON.stringify(this.currentUser));
        await AsyncStorage.setItem('userToken', this.userToken);
        
        console.log('✅ User signed in successfully:', this.currentUser);
        return {
          success: true,
          user: this.currentUser,
          profile: response.data.profile,
          token: this.userToken
        };
      } else {
        throw new Error('Sign in failed');
      }
    } catch (error) {
      console.error('❌ Sign in failed:', error.message);
      
      // Provide user-friendly error messages
      if (error.message && error.message.includes('401')) {
        throw new Error('Invalid email or password. Please check your credentials and try again.');
      } else if (error.message && error.message.includes('Invalid credentials')) {
        throw new Error('Invalid email or password. Please check your credentials and try again.');
      }
      
      throw error;
    }
  }

  // Sign up with email and password (Backend-only)
  async signUp(email, password, name, role = 'customer') {
    try {
      console.log('📝 Creating new user:', email);
      
      // Create user profile via mobile signup endpoint
      const response = await apiPost('/api/firebase/mobile/signup', {
        email,
        password,
        name,
        role
      });
      
      if (response.success) {
        this.currentUser = response.data.user;
        this.userToken = response.data.token; // Use the token from backend response
        this.isAuthenticated = true;
        
        // Store user data in AsyncStorage
        await AsyncStorage.setItem('user', JSON.stringify(this.currentUser));
        await AsyncStorage.setItem('userToken', this.userToken);
        
        console.log('✅ User created successfully:', this.currentUser);
        return {
          success: true,
          user: this.currentUser,
          profile: response.data.profile,
          token: this.userToken
        };
      } else {
        throw new Error('User creation failed');
      }
    } catch (error) {
      console.error('❌ Sign up failed:', error.message);
      
      // Provide user-friendly error messages
      if (error.message && error.message.includes('400')) {
        throw new Error('An account with this email already exists. Please try signing in instead.');
      } else if (error.message && error.message.includes('Email already exists')) {
        throw new Error('An account with this email already exists. Please try signing in instead.');
      }
      
      throw error;
    }
  }

  // Sign out
  async signOut() {
    try {
      console.log('🚪 Signing out user');
      
      // Clear stored data
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('userToken');
      
      this.currentUser = null;
      this.userToken = null;
      this.isAuthenticated = false;
      
      console.log('✅ User signed out successfully');
      return { success: true };
    } catch (error) {
      console.error('❌ Sign out failed:', error.message);
      throw error;
    }
  }

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  }

  // Get current user token
  getCurrentUserToken() {
    return this.userToken;
  }

  // Check if user is authenticated
  isUserAuthenticated() {
    return this.isAuthenticated && this.currentUser !== null;
  }

  // Get current user profile from backend
  async getCurrentUserProfile() {
    try {
      if (!this.isAuthenticated || !this.userToken) {
        throw new Error('User not authenticated');
      }

      const response = await apiGet('/api/firebase/current-user', {
        headers: {
          'Authorization': `Bearer ${this.userToken}`
        }
      });

      if (response.success) {
        return response.data;
      } else {
        throw new Error('Failed to get user profile');
      }
    } catch (error) {
      console.error('❌ Failed to get user profile:', error.message);
      throw error;
    }
  }

  // Initialize auth state listener (Backend-only)
  async initAuthStateListener() {
    try {
      // Check if user data exists in AsyncStorage
      const storedUser = await AsyncStorage.getItem('user');
      const storedToken = await AsyncStorage.getItem('userToken');
      
      if (storedUser && storedToken) {
        this.currentUser = JSON.parse(storedUser);
        this.userToken = storedToken;
        this.isAuthenticated = true;
        console.log('✅ Auth state restored:', this.currentUser);
      } else {
        this.currentUser = null;
        this.userToken = null;
        this.isAuthenticated = false;
        console.log('👤 No authenticated user');
      }
    } catch (error) {
      console.error('❌ Auth state restoration failed:', error.message);
      this.currentUser = null;
      this.userToken = null;
      this.isAuthenticated = false;
    }
  }

  // Refresh token (Backend-only)
  async refreshToken() {
    try {
      if (this.isAuthenticated && this.userToken) {
        // Generate new mock token in the format expected by backend
        this.userToken = `mock_token_${Date.now()}_${this.currentUser.uid}`;
        await AsyncStorage.setItem('userToken', this.userToken);
        return this.userToken;
      }
      throw new Error('No authenticated user');
    } catch (error) {
      console.error('❌ Token refresh failed:', error.message);
      throw error;
    }
  }
}

// Create and export a singleton instance
const authService = new AuthService();
export default authService;
