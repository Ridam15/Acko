import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useHMSStore, selectIsConnectedToRoom } from '@100mslive/react-sdk';

function RouteProtection({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isConnectedToRoom = useHMSStore(selectIsConnectedToRoom);
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    const validateRouteAccess = async () => {
      try {
        // Get current path
        const currentPath = location.pathname;
        console.log('🛡️ Route Protection: Validating access to', currentPath);

        // Check if user is trying to access restricted routes while in meeting
        const restrictedRoutes = ['/queue', '/join'];
        const isRestrictedRoute = restrictedRoutes.some(route => 
          currentPath.startsWith(route)
        );

        if (isRestrictedRoute) {
          // Check if user is in a meeting
          const activeMeeting = sessionStorage.getItem('activeMeeting');
          const currentSession = sessionStorage.getItem('currentSession');
          
          let isInMeeting = false;
          
          // Check HMS connection state
          if (isConnectedToRoom) {
            isInMeeting = true;
            console.log('🚫 HMS connection detected, blocking access to restricted route');
          }
          
          // Check persistent meeting marker
          if (activeMeeting) {
            try {
              const meeting = JSON.parse(activeMeeting);
              const timeSinceValidation = Date.now() - meeting.timestamp;
              
              // If validation was recent (within 5 minutes), trust it
              if (timeSinceValidation < 5 * 60 * 1000 && meeting.validated) {
                isInMeeting = true;
                console.log('🚫 Recent active meeting marker found, blocking access');
              }
            } catch (error) {
              console.error('Error parsing active meeting marker:', error);
              sessionStorage.removeItem('activeMeeting');
            }
          }
          
          // Check current session
          if (currentSession) {
            try {
              const session = JSON.parse(currentSession);
              if (session.status === 'active') {
                isInMeeting = true;
                console.log('🚫 Active session found, blocking access');
              }
            } catch (error) {
              console.error('Error parsing current session:', error);
            }
          }

          if (isInMeeting) {
            // Determine the correct meeting URL
            let meetingUrl = '/meeting/';
            
            if (activeMeeting) {
              const meeting = JSON.parse(activeMeeting);
              meetingUrl = `/meeting/${meeting.sessionId}`;
            } else if (currentSession) {
              const session = JSON.parse(currentSession);
              meetingUrl = `/meeting/${session.id}`;
            }
            
            console.log('🔄 Redirecting to meeting:', meetingUrl);
            navigate(meetingUrl, { replace: true });
            return;
          }
        }

        // Check if user is trying to access login while authenticated
        if (currentPath === '/login') {
          const agentSession = localStorage.getItem('agentSession');
          if (agentSession) {
            try {
              const sessionData = JSON.parse(agentSession);
              const loginTime = new Date(sessionData.loginTime);
              const now = new Date();
              const hoursDiff = (now.getTime() - loginTime.getTime()) / (1000 * 60 * 60);
              
              if (hoursDiff < 24) {
                console.log('🔄 User already authenticated, redirecting to queue');
                navigate('/queue', { replace: true });
                return;
              }
            } catch (error) {
              console.error('Error parsing agent session:', error);
              localStorage.removeItem('agentSession');
            }
          }
        }

        // Route access is valid
        console.log('✅ Route access validated');
        setIsValidating(false);

      } catch (error) {
        console.error('❌ Route validation error:', error);
        setIsValidating(false);
      }
    };

    validateRouteAccess();
  }, [location.pathname, navigate, isConnectedToRoom]);

  // Re-validate when HMS connection state changes
  useEffect(() => {
    if (!isValidating) {
      const currentPath = location.pathname;
      const restrictedRoutes = ['/queue', '/join'];
      const isRestrictedRoute = restrictedRoutes.some(route => 
        currentPath.startsWith(route)
      );

      if (isRestrictedRoute && isConnectedToRoom) {
        console.log('🔗 HMS connection established, redirecting to meeting');
        const activeMeeting = sessionStorage.getItem('activeMeeting');
        let meetingUrl = '/meeting/';
        
        if (activeMeeting) {
          const meeting = JSON.parse(activeMeeting);
          meetingUrl = `/meeting/${meeting.sessionId}`;
        }
        
        navigate(meetingUrl, { replace: true });
      }
    }
  }, [isConnectedToRoom, location.pathname, navigate, isValidating]);

  if (isValidating) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner">🛡️</div>
        <p>Validating route access...</p>
      </div>
    );
  }

  return children;
}

export default RouteProtection;
