import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet } from '../config/api';

function AuthGuard({ children }) {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if agent is authenticated
    // For now, we'll use a simple localStorage check
    // In a real app, this would validate with the backend
    const checkAuth = async () => {
      try {
        // Check if there's a stored Firebase token
        const firebaseToken = localStorage.getItem('firebaseToken');
        
        if (firebaseToken) {
          // Validate token with backend
          const response = await apiGet('/api/firebase/current-user');
          
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.data.profile) {
              setIsAuthenticated(true);
            } else {
              localStorage.removeItem('firebaseToken');
              navigate('/login');
            }
          } else {
            localStorage.removeItem('firebaseToken');
            navigate('/login');
          }
        } else {
          // Redirect to login if no token
          navigate('/login');
        }
      } catch (error) {
        console.error('Auth validation error:', error);
        // On error, redirect to login
        navigate('/login');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner">🔄</div>
        <p>Authenticating...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="auth-error">
        <h2>🔒 Authentication Required</h2>
        <p>Please log in to access the agent dashboard.</p>
        <button onClick={() => navigate('/login')}>
          Go to Login
        </button>
      </div>
    );
  }

  return children;
}

export default AuthGuard;
