import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

function SessionDebug() {
  const { sessionId } = useParams();
  const [isVisible, setIsVisible] = useState(false);
  const [sessionInfo, setSessionInfo] = useState(null);

  useEffect(() => {
    if (sessionId) {
      const cachedSession = sessionStorage.getItem('currentSession');
      const cachedToken = sessionStorage.getItem(`agentToken_${sessionId}`);
      
      setSessionInfo({
        sessionId,
        cachedSession: cachedSession ? 'EXISTS' : 'NOT FOUND',
        cachedToken: cachedToken ? 'EXISTS' : 'NOT FOUND',
        activeMeeting: sessionStorage.getItem('activeMeeting') ? 'EXISTS' : 'NOT FOUND',
        agentSession: localStorage.getItem('agentSession') ? 'EXISTS' : 'NOT FOUND'
      });
    }
  }, [sessionId]);

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed top-4 right-4 bg-purple-500 hover:bg-purple-600 text-white px-3 py-2 rounded-lg shadow-lg text-sm z-50"
        title="Session Debug"
      >
        🐛 Debug
      </button>
    );
  }

  return (
    <div className="fixed top-4 right-4 bg-white border border-gray-300 rounded-lg shadow-lg p-4 max-w-sm z-50">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold text-gray-800">Session Debug</h3>
        <button
          onClick={() => setIsVisible(false)}
          className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm"
        >
          ✕
        </button>
      </div>

      {sessionInfo && (
        <div className="space-y-2 text-sm">
          <div>
            <span className="font-semibold">Session ID:</span>
            <span className="ml-2 text-gray-600">{sessionInfo.sessionId}</span>
          </div>
          <div>
            <span className="font-semibold">Cached Session:</span>
            <span className={`ml-2 ${sessionInfo.cachedSession === 'EXISTS' ? 'text-green-600' : 'text-red-600'}`}>
              {sessionInfo.cachedSession}
            </span>
          </div>
          <div>
            <span className="font-semibold">Agent Token:</span>
            <span className={`ml-2 ${sessionInfo.cachedToken === 'EXISTS' ? 'text-green-600' : 'text-red-600'}`}>
              {sessionInfo.cachedToken}
            </span>
          </div>
          <div>
            <span className="font-semibold">Active Meeting:</span>
            <span className={`ml-2 ${sessionInfo.activeMeeting === 'EXISTS' ? 'text-green-600' : 'text-red-600'}`}>
              {sessionInfo.activeMeeting}
            </span>
          </div>
          <div>
            <span className="font-semibold">Agent Session:</span>
            <span className={`ml-2 ${sessionInfo.agentSession === 'EXISTS' ? 'text-green-600' : 'text-red-600'}`}>
              {sessionInfo.agentSession}
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-2">
        <button
          onClick={() => {
            sessionStorage.clear();
            localStorage.removeItem('agentSession');
            window.location.reload();
          }}
          className="w-full bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded text-sm"
        >
          🧹 Clear All & Reload
        </button>
        <button
          onClick={() => {
            console.log('Session Storage:', sessionStorage);
            console.log('Local Storage:', localStorage);
            console.log('Current URL:', window.location.href);
          }}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded text-sm"
        >
          📋 Log Storage
        </button>
      </div>
    </div>
  );
}

export default SessionDebug;
