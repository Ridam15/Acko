// Authentication service for web frontend (Agent)
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { apiPost, apiGet } from '../config/api';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.userToken = null;
    this.isAuthenticated = false;
    this.authStateListeners = [];
  }

  // Sign in with email and password
  async signIn(email, password) {
    try {
      console.log('🔐 Signing in user:', email);
      
      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Get the ID token
      const idToken = await user.getIdToken();
      
      // Verify token with backend and get user profile
      const response = await apiPost('/api/firebase/verify-token', {
        idToken: idToken
      });
      
      const responseData = await response.json();
      console.log('🔐 Response:', response);
      console.log('🔐 Response Data:', responseData);
      
      if (responseData.success) {
        this.currentUser = responseData.data.user;
        this.userToken = idToken;
        this.isAuthenticated = true;
        
        // Store token in localStorage for persistence
        localStorage.setItem('firebaseToken', idToken);
        localStorage.setItem('userProfile', JSON.stringify(responseData.data.profile));
        
        console.log('✅ User signed in successfully:', this.currentUser);
        this.notifyAuthStateListeners();
        
        return {
          success: true,
          user: this.currentUser,
          profile: responseData.data.profile,
          token: idToken
        };
      } else {
        throw new Error('Token verification failed');
      }
    } catch (error) {
      console.error('❌ Sign in failed:', error.message);
      throw error;
    }
  }

  // Sign up with email and password
  async signUp(email, password, name, role = 'agent') {
    try {
      console.log('📝 Creating new user:', email);
      
      // Create user with Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update the user's display name
      await updateProfile(user, {
        displayName: name
      });
      
      // Get the ID token
      const idToken = await user.getIdToken();
      
      // Create user profile via backend (only send necessary data)
      const response = await apiPost('/api/firebase/signup', {
        email,
        name,
        role,
        uid: user.uid
      });
      
      const responseData = await response.json();
      
      if (responseData.success) {
        this.currentUser = responseData.data.user;
        this.userToken = idToken;
        this.isAuthenticated = true;
        
        // Store token in localStorage for persistence
        localStorage.setItem('firebaseToken', idToken);
        localStorage.setItem('userProfile', JSON.stringify(responseData.data.profile));
        
        console.log('✅ User created successfully:', this.currentUser);
        this.notifyAuthStateListeners();
        
        return {
          success: true,
          user: this.currentUser,
          profile: responseData.data.profile,
          token: idToken
        };
      } else {
        // If user profile creation failed, delete the Firebase user to avoid orphaned accounts
        try {
          await user.delete();
          console.log('🗑️ Deleted orphaned Firebase user due to profile creation failure');
        } catch (deleteError) {
          console.warn('⚠️ Failed to delete orphaned Firebase user:', deleteError.message);
        }
        throw new Error(responseData.error?.message || 'User creation failed');
      }
    } catch (error) {
      console.error('❌ Sign up failed:', error.message);
      
      // Handle specific Firebase errors
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('An account with this email already exists. Please try signing in instead.');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Password should be at least 6 characters long.');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      }
      
      throw error;
    }
  }

  // Sign out
  async signOut() {
    try {
      console.log('🚪 Signing out user');
      
      await signOut(auth);
      
      this.currentUser = null;
      this.userToken = null;
      this.isAuthenticated = false;
      
      // Clear localStorage
      localStorage.removeItem('firebaseToken');
      localStorage.removeItem('userProfile');
      
      console.log('✅ User signed out successfully');
      this.notifyAuthStateListeners();
      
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
    // Return memory token if available, otherwise try localStorage
    return this.userToken || localStorage.getItem('firebaseToken');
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

      // apiGet automatically includes Authorization header via getAuthToken()
      const response = await apiGet('/api/firebase/current-user');

      const responseData = await response.json();

      if (responseData.success) {
        return responseData.data;
      } else {
        throw new Error('Failed to get user profile');
      }
    } catch (error) {
      console.error('❌ Failed to get user profile:', error.message);
      throw error;
    }
  }

  // Initialize auth state listener
  initAuthStateListener() {
    return new Promise((resolve) => {
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          try {
            // Get fresh token
            const idToken = await user.getIdToken();
            
            // Store token immediately
            localStorage.setItem('firebaseToken', idToken);
            
            this.currentUser = { uid: user.uid, email: user.email };
            this.userToken = idToken;
            this.isAuthenticated = true;
            
            console.log('✅ Auth state restored from Firebase:', this.currentUser);
            
            // Try to load cached profile first
            try {
              const cachedProfile = localStorage.getItem('userProfile');
              if (cachedProfile) {
                const profileData = JSON.parse(cachedProfile);
                this.currentUser = { ...this.currentUser, ...profileData };
                console.log('📦 Loaded cached profile');
              }
            } catch (cacheError) {
              console.warn('Could not load cached profile:', cacheError);
            }
            
            this.notifyAuthStateListeners();
          } catch (error) {
            console.error('❌ Error in auth state restoration:', error.message);
            // Don't sign out on errors - keep the user authenticated if Firebase says so
          }
        } else {
          this.currentUser = null;
          this.userToken = null;
          this.isAuthenticated = false;
          console.log('👤 No authenticated user');
          this.notifyAuthStateListeners();
        }
        
        resolve();
      });
    });
  }

  // Add auth state listener
  addAuthStateListener(callback) {
    this.authStateListeners.push(callback);
  }

  // Remove auth state listener
  removeAuthStateListener(callback) {
    this.authStateListeners = this.authStateListeners.filter(listener => listener !== callback);
  }

  // Notify all auth state listeners
  notifyAuthStateListeners() {
    this.authStateListeners.forEach(callback => {
      try {
        callback({
          user: this.currentUser,
          isAuthenticated: this.isAuthenticated,
          token: this.userToken
        });
      } catch (error) {
        console.error('Error in auth state listener:', error);
      }
    });
  }

  // Refresh token
  async refreshToken() {
    try {
      if (auth.currentUser) {
        const idToken = await auth.currentUser.getIdToken(true); // Force refresh
        this.userToken = idToken;
        return idToken;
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
