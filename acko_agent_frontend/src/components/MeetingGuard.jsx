import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useHMSStore, selectIsConnectedToRoom } from '@100mslive/react-sdk';

/**
 * MeetingGuard component that prevents access to queue when agent is in a meeting
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
function MeetingGuard({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isConnectedToRoom = useHMSStore(selectIsConnectedToRoom);
  const [isLoading, setIsLoading] = useState(true);
  const [isInMeeting, setIsInMeeting] = useState(false);
  const [meetingSessionId, setMeetingSessionId] = useState(null);

  // Check meeting status using local state only
  const checkMeetingStatus = useCallback(async () => {
    try {
      console.log('🔍 Checking meeting status...');
      
      // Check local HMS connection state
      if (isConnectedToRoom) {
        console.log('🔗 HMS connection detected locally');
        setIsInMeeting(true);
        setIsLoading(false);
        return;
      }

      // Check if there's a persistent active meeting marker
      const activeMeeting = sessionStorage.getItem('activeMeeting');
      if (activeMeeting) {
        try {
          const meeting = JSON.parse(activeMeeting);
          const timeSinceValidation = Date.now() - meeting.timestamp;
          
          // If validation was recent (within 5 minutes), trust it
          if (timeSinceValidation < 5 * 60 * 1000 && meeting.validated) {
            console.log('⏰ Recent active meeting marker found');
            setIsInMeeting(true);
            setMeetingSessionId(meeting.sessionId);
            
            if (!location.pathname.includes('/meeting/')) {
              navigate(`/meeting/${meeting.sessionId}`, { replace: true });
            }
            
            setIsLoading(false);
            return;
          } else {
            // Stale marker, remove it
            sessionStorage.removeItem('activeMeeting');
          }
        } catch (error) {
          console.error('Error parsing active meeting marker:', error);
          sessionStorage.removeItem('activeMeeting');
        }
      }

      // No active meeting found
      console.log('✅ No active meeting detected');
      setIsInMeeting(false);
      setMeetingSessionId(null);
      sessionStorage.removeItem('activeMeeting');
      setIsLoading(false);

    } catch (error) {
      console.error('❌ Meeting status check error:', error);
      setIsLoading(false);
    }
  }, [navigate, location.pathname, isConnectedToRoom]);

  // Initial check on mount
  useEffect(() => {
    checkMeetingStatus();
  }, [checkMeetingStatus]);

  // Monitor HMS connection state changes
  useEffect(() => {
    if (isConnectedToRoom && !isInMeeting) {
      console.log('🔗 HMS connection established, checking meeting status...');
      checkMeetingStatus();
    } else if (!isConnectedToRoom && isInMeeting) {
      console.log('🔌 HMS connection lost, clearing meeting state...');
      setIsInMeeting(false);
      setMeetingSessionId(null);
      sessionStorage.removeItem('activeMeeting');
    }
  }, [isConnectedToRoom, isInMeeting, checkMeetingStatus]);

  // Handle page visibility changes (prevents bypass via tab switching)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('👁️ Page became visible, re-validating meeting status...');
        checkMeetingStatus();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkMeetingStatus]);

  // Handle beforeunload to maintain state
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isInMeeting && meetingSessionId) {
        // Ensure active meeting marker is preserved
        sessionStorage.setItem('activeMeeting', JSON.stringify({
          meetingId: meetingSessionId,
          sessionId: meetingSessionId,
          timestamp: Date.now(),
          validated: true
        }));
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isInMeeting, meetingSessionId]);

  if (isLoading) {
    return (
      <div className="loading-page-container">
        <div className="loading-content">
          <div className="loading-text">Checking meeting status...</div>
        </div>
      </div>
    );
  }

  if (isInMeeting) {
    return (
      <div className="auth-error">
        <h2>🚫 Access Restricted</h2>
        <p>You are currently in an active meeting and cannot access the queue.</p>
        <p>Please end the current meeting before accessing other pages.</p>
        <div className="mt-4 space-y-2">
          <button 
            onClick={() => navigate(`/meeting/${meetingSessionId}`, { replace: true })}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Return to Meeting
          </button>
          <button 
            onClick={() => {
              // Force clear meeting state (emergency override)
              sessionStorage.removeItem('activeMeeting');
              sessionStorage.removeItem('currentSession');
              window.location.reload();
            }}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded ml-2"
          >
            Force Clear Meeting State
          </button>
        </div>
      </div>
    );
  }

  return children;
}

export default MeetingGuard;
