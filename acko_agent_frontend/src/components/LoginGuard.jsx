import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet } from '../config/api';

function LoginGuard({ children }) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        // Check if agent is already authenticated
        const firebaseToken = localStorage.getItem('firebaseToken');
        
        if (firebaseToken) {
          // Validate token with backend
          const response = await apiGet('/api/firebase/current-user');
          
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.data.profile) {
              // User is already logged in, redirect to queue
              console.log('User already authenticated, redirecting to queue');
              navigate('/queue', { replace: true });
              return;
            } else {
              // Invalid token, remove it
              localStorage.removeItem('firebaseToken');
            }
          } else {
            // Invalid token, remove it
            localStorage.removeItem('firebaseToken');
          }
        }
        
        // User is not authenticated, allow access to login page
        setIsLoading(false);
      } catch (error) {
        console.error('Auth status check error:', error);
        // On error, allow access to login page
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner">🔄</div>
        <p>Checking authentication status...</p>
      </div>
    );
  }

  return children;
}

export default LoginGuard;
