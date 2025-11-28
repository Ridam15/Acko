// Authentication Context for React Native app (Customer)
import React, { createContext, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize authentication state
  useEffect(() => {
    const initAuth = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Initialize auth state listener
        await authService.initAuthStateListener();
        
        // Get current user and profile
        if (authService.isUserAuthenticated()) {
          const currentUser = authService.getCurrentUser();
          setUser(currentUser);
          setIsAuthenticated(true);
          
          // Only try to get profile if user is authenticated and has a token
          if (authService.getCurrentUserToken()) {
            try {
              const userProfile = await authService.getCurrentUserProfile();
              setProfile(userProfile);
            } catch (profileError) {
              console.warn('Failed to load user profile:', profileError.message);
              // Don't fail authentication if profile loading fails
              // The user is still authenticated, just profile data is missing
              setProfile(null);
            }
          } else {
            console.warn('User authenticated but no token available, skipping profile fetch');
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Auth initialization failed:', error.message);
        setError(error.message);
        setUser(null);
        setProfile(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Sign in function
  const signIn = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await authService.signIn(email, password);
      
      console.log('🔐 AuthContext: Setting user and profile after signin:', result);
      setUser(result.user);
      setProfile(result.profile);
      setIsAuthenticated(true);
      
      return result;
    } catch (error) {
      setError(error.message);
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Sign up function
  const signUp = async (email, password, name, role = 'customer') => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await authService.signUp(email, password, name, role);
      
      console.log('📝 AuthContext: Setting user and profile after signup:', result);
      setUser(result.user);
      setProfile(result.profile);
      setIsAuthenticated(true);
      
      return result;
    } catch (error) {
      setError(error.message);
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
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
      
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
      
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
    console.log('🔍 hasRole check:', { role, profile, profileRole: profile?.role });
    return profile?.role === role;
  };

  // Check if user is agent
  const isAgent = () => {
    return hasRole('agent');
  };

  // Check if user is customer
  const isCustomer = () => {
    return hasRole('customer');
  };

  const value = {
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
    isAuthenticated
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
