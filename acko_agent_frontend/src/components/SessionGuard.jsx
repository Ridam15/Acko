import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useHMSActions } from '@100mslive/react-sdk';
import { apiGet } from '../config/api';

function SessionGuard({ children }) {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const hmsActions = useHMSActions();
  
  // State management
  const [sessionData, setSessionData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasRedirected, setHasRedirected] = useState(false);
  
  // Refs to prevent multiple executions
  const hasValidated = useRef(false);
  const isJoiningHMS = useRef(false);

  // Single session validation function
  const validateSession = useCallback(async () => {
    // Prevent multiple validations
    if (hasValidated.current || !sessionId) {
      return;
    }
    
    hasValidated.current = true;
    console.log('🔍 SessionGuard: Starting session validation for:', sessionId);
    
      try {
        setIsLoading(true);
        setError(null);

      // First, check if we have cached session data
      const cachedSession = sessionStorage.getItem('currentSession');
      const cachedAgentToken = sessionStorage.getItem(`agentToken_${sessionId}`);
      
      if (cachedSession && cachedAgentToken) {
        try {
          const parsedSession = JSON.parse(cachedSession);
          console.log('📱 SessionGuard: Using cached session data');
          
          // Validate cached session is for the same sessionId
          if (parsedSession.id === sessionId) {
            setSessionData({ ...parsedSession, agentToken: cachedAgentToken });
            setIsLoading(false);
            
            // Attempt HMS join with cached data
            await joinHMSRoom(parsedSession, cachedAgentToken);
            return;
          } else {
            console.log('🔄 SessionGuard: Cached session ID mismatch, fetching fresh data');
            sessionStorage.removeItem('currentSession');
          }
        } catch (parseError) {
          console.error('❌ SessionGuard: Error parsing cached session:', parseError);
          sessionStorage.removeItem('currentSession');
        }
      }

      // Fetch fresh session data from backend
      console.log('🌐 SessionGuard: Fetching session from backend...');
      
      let response;
      let data;
      
      try {
        response = await apiGet(`/api/sessions/${sessionId}`);
        
        if (!response.ok) {
          // Handle 404 specifically
          if (response.status === 404) {
            throw new Error(`Session not found: ${sessionId}`);
          }
          
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Session validation failed (${response.status})`);
        }

        data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'Session validation failed');
        }
      } catch (apiError) {
        console.error('❌ SessionGuard: API request failed:', apiError);
        
        // If it's a 404 or network error, treat as session not found
        if (apiError.message.includes('404') || 
            apiError.message.includes('Not Found') ||
            apiError.message.includes('Network request failed')) {
          throw new Error(`Session not found: ${sessionId}`);
        }
        
        // Re-throw other errors
        throw apiError;
      }

      const session = data.data;
      
      // Validate session status
      if (session.status !== 'active') {
        throw new Error(`Session is not active (status: ${session.status})`);
      }

      // Get agent token
      const agentToken = sessionStorage.getItem(`agentToken_${sessionId}`);
      if (!agentToken) {
        throw new Error('No agent token found - please start the call from the queue');
      }

      // Create session data with token
        const sessionWithToken = {
          ...session,
          agentToken: agentToken
        };
        
      // Store session data
        setSessionData(sessionWithToken);
        sessionStorage.setItem('currentSession', JSON.stringify(sessionWithToken));

      console.log('✅ SessionGuard: Session validated successfully');
      
      // Attempt HMS join
      await joinHMSRoom(session, agentToken);

    } catch (err) {
      console.error('❌ SessionGuard: Session validation failed:', err);
      setError(err.message);
      
      // Clean up invalid session data
      sessionStorage.removeItem('currentSession');
      sessionStorage.removeItem(`agentToken_${sessionId}`);
      sessionStorage.removeItem('activeMeeting');
      
      // Redirect to queue immediately for session not found errors
      if (!hasRedirected) {
        setHasRedirected(true);
        console.log('🔄 SessionGuard: Redirecting to queue due to session error:', err.message);
        
        // Immediate redirect for session not found
        if (err.message.includes('Session not found') || err.message.includes('404')) {
          console.log('🚀 SessionGuard: Immediate redirect for session not found');
          navigate('/queue', { replace: true });
        } else {
          // Delayed redirect for other errors
          setTimeout(() => {
            navigate('/queue', { replace: true });
          }, 1500);
        }
      }
      } finally {
        setIsLoading(false);
    }
  }, [sessionId, navigate, hmsActions]);

  // HMS room joining function
  const joinHMSRoom = useCallback(async (session, agentToken) => {
    if (isJoiningHMS.current) {
      console.log('⚠️ SessionGuard: HMS join already in progress, skipping');
      return;
    }
    
    isJoiningHMS.current = true;
    
    try {
      console.log('🎥 SessionGuard: Attempting to join HMS room...');
      
      // Validate HMS actions
      if (!hmsActions || typeof hmsActions.join !== 'function') {
        throw new Error('HMS SDK not ready - please refresh the page');
      }
      
      // Add a small delay to ensure HMS SDK is fully initialized
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Join HMS room
      await hmsActions.join({
        userName: session.agentName || 'Agent',
        authToken: agentToken
      });
      
      console.log('✅ SessionGuard: Successfully joined HMS room');
      
      // Wait for peer to be available before proceeding
      await waitForLocalPeer();
      
    } catch (error) {
      console.error('❌ SessionGuard: HMS join failed:', error);
      setError(`Failed to join video call: ${error.message}`);
    } finally {
      isJoiningHMS.current = false;
    }
  }, [hmsActions]);

  // Wait for local peer to be available
  const waitForLocalPeer = useCallback(async () => {
    const maxAttempts = 30; // 3 seconds max wait
    let attempts = 0;
    
    return new Promise((resolve, reject) => {
      const checkPeer = () => {
        attempts++;
        
        try {
          // Try to access local peer through HMS store
          const localPeer = hmsActions.getLocalPeer();
          
          if (localPeer && localPeer.id) {
            console.log('✅ SessionGuard: Local peer is available:', localPeer.id);
            resolve();
            return;
          }
        } catch (error) {
          // Ignore peer access errors during initialization
          console.log('⏳ SessionGuard: Waiting for local peer...', attempts);
        }
        
        if (attempts >= maxAttempts) {
          console.warn('⚠️ SessionGuard: Local peer not available after timeout');
          // Don't reject, just resolve to continue
          resolve();
          return;
        }
        
        // Check again in 100ms
        setTimeout(checkPeer, 100);
      };
      
      checkPeer();
    });
  }, [hmsActions]);

  // Main effect - runs only once per sessionId
  useEffect(() => {
    // Reset validation state when sessionId changes
    hasValidated.current = false;
    isJoiningHMS.current = false;
    setHasRedirected(false);
    
    // Start validation
    validateSession();
  }, [sessionId, validateSession]);

  // Loading state
  if (isLoading) {
    return (
      <div className="session-loading">
        <div className="loading-spinner">🔄</div>
        <p>Validating session...</p>
        <p className="text-sm text-gray-500">Session ID: {sessionId}</p>
      </div>
    );
  }

  // Error state with redirect
  if (error) {
    return (
      <div className="session-error">
        <h2>❌ Session Error</h2>
        <p className="text-red-600 mb-4">{error}</p>
        <div className="space-y-2">
          <p className="text-sm text-gray-500">
            Session ID: {sessionId}
          </p>
          <p className="text-sm text-gray-500">
            {hasRedirected ? 'Redirecting to queue...' : 'Will redirect automatically'}
          </p>
          <button 
            onClick={() => navigate('/queue', { replace: true })}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Go to Queue Now
          </button>
        </div>
      </div>
    );
  }

  // No session data state
  if (!sessionData) {
    return (
      <div className="session-error">
        <h2>❌ No Session Data</h2>
        <p>Unable to load session data for session: {sessionId}</p>
        <button 
          onClick={() => navigate('/queue', { replace: true })}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
        >
          Go to Queue
        </button>
      </div>
    );
  }

  // Success state - render children with session data
  return (
    <div className="session-guard">
      {React.cloneElement(children, { 
        currentSession: sessionData,
        onCallEnd: () => {
          // Clean up session data
          sessionStorage.removeItem('currentSession');
          sessionStorage.removeItem(`agentToken_${sessionId}`);
          sessionStorage.removeItem('activeMeeting');
          
          console.log('🧹 SessionGuard: Session ended, cleaning up and redirecting');
          navigate('/queue', { replace: true });
        }
      })}
    </div>
  );
}

export default SessionGuard;
