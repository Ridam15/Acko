// Authentication Context for web frontend (Agent)
import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import authService from '../services/authService';
import { setAuthTokenGetter } from '../config/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

/**
 * AuthProvider component that provides authentication context
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize authentication state
  useEffect(() => {
    let handleAuthStateChange;
    let isInitialized = false;
    
    const initAuth = async () => {
      if (isInitialized) return;
      isInitialized = true;
      
      try {
        setLoading(true);
        setError(null);
        
        // Set up auth token getter for API configuration
        setAuthTokenGetter(() => authService.getCurrentUserToken());
        
        // Initialize auth state listener
        await authService.initAuthStateListener();
        
        // Set up auth state change listener
        handleAuthStateChange = async (authState) => {
          console.log('🔄 Auth state changed:', authState);
          setUser(authState.user);
          
          if (authState.isAuthenticated && authState.user) {
            try {
              const userProfile = await authService.getCurrentUserProfile();
              setProfile(userProfile);
              console.log('🔄 Updated profile:', userProfile);
            } catch (profileError) {
              console.warn('Failed to load user profile:', profileError.message);
              setProfile(null);
            }
          } else {
            setProfile(null);
          }
        };
        
        // Add the listener
        authService.addAuthStateListener(handleAuthStateChange);
        
        // Get initial state
        if (authService.isUserAuthenticated()) {
          const currentUser = authService.getCurrentUser();
          setUser(currentUser);
          
          try {
            const userProfile = await authService.getCurrentUserProfile();
            setProfile(userProfile);
          } catch (profileError) {
            console.warn('Failed to load user profile:', profileError.message);
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (error) {
        console.error('Auth initialization failed:', error.message);
        setError(error.message);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
    
    // Cleanup function
    return () => {
      if (handleAuthStateChange) {
        authService.removeAuthStateListener(handleAuthStateChange);
      }
    };
  }, []); // Keep empty dependency array but add initialization guard

  // Sign in function
  const signIn = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await authService.signIn(email, password);
      
      // Don't manually set state here - let the auth state listener handle it
      // The authService.signIn() will trigger the auth state listener
      // which will update the state automatically
      
      return result;
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Sign up function
  const signUp = async (email, password, name, role = 'agent') => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await authService.signUp(email, password, name, role);
      
      // Don't manually set state here - let the auth state listener handle it
      // The authService.signUp() will trigger the auth state listener
      // which will update the state automatically
      
      return result;
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Sign out function
  const signOut = async () => {
    try {
      setLoading(true);
      setError(null);
      
      await authService.signOut();
      
      // Don't manually set state here - let the auth state listener handle it
      // The authService.signOut() will trigger the auth state listener
      // which will update the state automatically
      
      return { success: true };
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Refresh user profile
  const refreshProfile = async () => {
    try {
      if (authService.isUserAuthenticated()) {
        const userProfile = await authService.getCurrentUserProfile();
        setProfile(userProfile);
        return userProfile;
      }
      throw new Error('User not authenticated');
    } catch (error) {
      console.error('Failed to refresh profile:', error.message);
      setError(error.message);
      throw error;
    }
  };

  // Get current user token
  const getToken = () => {
    return authService.getCurrentUserToken();
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return profile?.profile?.role === role;
  };

  // Check if user is agent
  const isAgent = () => {
    return hasRole('agent');
  };

  // Check if user is customer
  const isCustomer = () => {
    return hasRole('customer');
  };

  const value = useMemo(() => ({
    user,
    profile,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    getToken,
    hasRole,
    isAgent,
    isCustomer,
    isAuthenticated: authService.isUserAuthenticated()
  }), [user, profile, loading, error, signIn, signUp, signOut, refreshProfile, getToken, hasRole, isAgent, isCustomer]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// AuthProvider expects children prop
export default AuthContext;
