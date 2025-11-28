import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiGet, apiPost } from '../config/api';
import '../styles/components/LobbyQueue.css';

/**
 * LobbyQueue component that displays the customer lobby queue for agents
 * Optimized to prevent unnecessary re-renders and use CSS animations
 */
function LobbyQueue({ refreshTrigger }) {
  const navigate = useNavigate();
  const { getToken, profile } = useAuth();
  const [lobbyQueue, setLobbyQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const intervalRef = useRef(null);
  const mountedRef = useRef(true);

  // Memoized fetch function to prevent recreation on every render
  const fetchLobbyQueue = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setIsRefreshing(true);
      
      const token = getToken();
      
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      const response = await apiGet('/api/sessions/lobby/queue');
      
      const data = await response.json();
      
      // Only update state if component is still mounted
      if (!mountedRef.current) return;
      
      if (data.success) {
        // Only update if data has changed to prevent unnecessary re-renders
        setLobbyQueue(prevQueue => {
          const newQueue = data.data.queue;
          if (JSON.stringify(prevQueue) !== JSON.stringify(newQueue)) {
            return newQueue;
          }
          return prevQueue;
        });
        setError(null);
      } else {
        setError('Failed to fetch lobby queue');
      }
    } catch (err) {
      if (mountedRef.current) {
        setError('Error fetching lobby queue: ' + err.message);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [getToken]);

  // Setup auto-refresh with cleanup
  useEffect(() => {
    mountedRef.current = true;
    
    // Initial fetch
    fetchLobbyQueue();
    
    // Setup interval for silent background refreshes
    intervalRef.current = setInterval(() => {
      fetchLobbyQueue(true); // Silent refresh
    }, 5000);
    
    // Cleanup function
    return () => {
      mountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchLobbyQueue, refreshTrigger]);

  // Format wait time with memoization
  const formatWaitTime = useCallback((session) => {
    if (!session.lobby.customerWaitingAt) return 'Just joined';
    
    const waitTime = Math.floor(
      (Date.now() - new Date(session.lobby.customerWaitingAt).getTime()) / 1000
    );
    
    if (waitTime < 60) return `${waitTime}s`;
    const minutes = Math.floor(waitTime / 60);
    const seconds = waitTime % 60;
    return `${minutes}m ${seconds}s`;
  }, []);

  // Get priority color
  const getPriorityColor = useCallback((priority) => {
    switch (priority) {
      case 'high': return '#FF4757';
      case 'medium': return '#FFA502';
      case 'low': return '#00C9A7';
      default: return '#6C757D';
    }
  }, []);

  // Handle manual refresh
  const handleManualRefresh = useCallback(() => {
    fetchLobbyQueue();
  }, [fetchLobbyQueue]);

  // Handle start call
  const handleStartCall = useCallback(async (session) => {
    const agentName = profile.profile.name;
    if (!agentName) return;

    try {
      const token = getToken();
      
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      const response = await apiPost('/api/sessions/start-call', {
        sessionId: session.id,
        agentName: agentName.trim()
      });

      const data = await response.json();
      
      if (data.success) {
        // Store the agent token in sessionStorage
        if (data.data.agentToken) {
          sessionStorage.setItem(`agentToken_${session.id}`, data.data.agentToken);
          console.log('Stored agent token for session:', session.id);
        }
        
        // Navigate to meeting page
        navigate(`/meeting/${session.id}`);
        
        // Silent refresh queue
        fetchLobbyQueue(true);
      } else {
        setError('Failed to start call: ' + data.error);
      }
    } catch (err) {
      setError('Error starting call: ' + err.message);
    }
  }, [getToken, navigate, fetchLobbyQueue]);

  // Handle cancel session
  const handleCancelSession = useCallback(async (session) => {
    if (!window.confirm(`Are you sure you want to cancel the session for ${session.customerName}?`)) {
      return;
    }

    try {
      const token = getToken();
      
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      const response = await apiPost('/api/sessions/cancel', {
        sessionId: session.id,
        reason: 'agent_cancelled'
      });

      const data = await response.json();
      
      if (data.success) {
        console.log('Session cancelled successfully');
        // Silent refresh queue
        fetchLobbyQueue(true);
      } else {
        setError('Failed to cancel session: ' + data.error);
      }
    } catch (err) {
      setError('Error cancelling session: ' + err.message);
    }
  }, [getToken, fetchLobbyQueue]);

  // Initial loading state
  if (loading && lobbyQueue.length === 0) {
    return (
      <div className="loading-page-container">
        <div className="loading-content">
          <div className="loading-text">Loading queue...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="queue-page-container">
      <div className="lobby-queue">
      <div className="queue-header">
        <h3>Customer Lobby Queue</h3>
        <div className="queue-stats">
          <span className="queue-count">
            {lobbyQueue.length} {lobbyQueue.length === 1 ? 'customer' : 'customers'} waiting
          </span>
          <button 
            onClick={handleManualRefresh} 
            className={`refresh-btn ${isRefreshing ? 'refreshing' : ''}`}
            disabled={isRefreshing}
          >
            {/* <span className="refresh-icon">🔄</span> */}
            <span className="refresh-text">Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          <span className="error-icon">⚠️</span>
          <span className="error-text">{error}</span>
          <button 
            className="error-close"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {lobbyQueue.length === 0 ? (
        <div className="empty-queue">
          {/* <div className="empty-icon">🎉</div> */}
          <p className="empty-title">No customers waiting in the lobby</p>
          <p className="empty-subtitle">All caught up! Great job!</p>
        </div>
      ) : (
        <div className="queue-list">
          {lobbyQueue.map((session, index) => (
            <div 
              key={session.id} 
              className="queue-item"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="customer-info">
                <div className="customer-name">
                  <span className="name-text">{session.customerName}</span>
                  <span 
                    className="priority-badge"
                    style={{ backgroundColor: getPriorityColor(session.metadata.priority) }}
                  >
                    {session.metadata.priority || 'medium'}
                  </span>
                  {session.position && (
                    <span className="position-badge">
                      #{session.position}
                    </span>
                  )}
                </div>
                
                <div className="customer-details">
                  {session.metadata.caseId && (
                    <div className="case-info">
                      <span className="label">Case:</span>
                      <span className="value">{session.metadata.caseId}</span>
                    </div>
                  )}
                  
                  {session.metadata.department && (
                    <div className="department">
                      <img 
                        src="/acko-insurance-logo-icon.webp" 
                        alt="ACKO" 
                        className="department-logo"
                      />
                      {session.metadata.department}
                    </div>
                  )}

                  {session.metadata.customerPhoneNumber && (
                    <div className="phone-number">
                      <span className="phone-icon">📞</span>
                      <span className="phone-value">{session.metadata.customerPhoneNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="session-details">
                <div className="wait-time">
                  {/* <span className="wait-icon">⏱️</span> */}
                  <span className="wait-text">Waiting: {formatWaitTime(session)}</span>
                </div>
                
                {/* {session.estimatedWaitTime && (
                  <div className="estimated-wait">
                    <span className="wait-icon">⏰</span>
                    <span className="wait-text">Est. Wait: {session.estimatedWaitTime}</span>
                  </div>
                )} */}
                
                <div className="session-features">
                  {session.recording.enabled && (
                    <span className="feature recording">
                      <span className="feature-icon">🎥</span>
                      <span className="feature-text">Recording</span>
                    </span>
                  )}
                  {session.transcription.enabled && (
                    <span className="feature transcription">
                      <span className="feature-icon">📝</span>
                      <span className="feature-text">Transcription</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="actions">
                <button 
                  onClick={() => handleStartCall(session)}
                  className="start-call-btn"
                  aria-label={`Start call with ${session.customerName}`}
                >
                  <span className="btn-icon">📞</span>
                  <span className="btn-text">Start Call</span>
                </button>
                <button 
                  onClick={() => handleCancelSession(session)}
                  className="cancel-btn"
                  aria-label={`Cancel session for ${session.customerName}`}
                >
                  <span className="btn-icon">❌</span>
                  <span className="btn-text">Cancel</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

export default LobbyQueue;