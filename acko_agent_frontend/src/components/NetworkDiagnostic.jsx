import { useState, useEffect } from 'react';
import { testApiConnectivity, checkApiHealth, updateBaseUrl, getBaseUrl } from '../config/api';

function NetworkDiagnostic() {
  const [isVisible, setIsVisible] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const runDiagnostics = async () => {
    setIsRunning(true);
    setTestResults(null);
    
    try {
      console.log('🔍 Starting network diagnostics...');
      
      // Test API connectivity
      const connectivityResults = await testApiConnectivity();
      
      // Test API health
      const healthResult = await checkApiHealth();
      
      setTestResults({
        connectivity: connectivityResults,
        health: healthResult,
        timestamp: new Date().toISOString()
      });
      
      console.log('✅ Network diagnostics completed');
    } catch (error) {
      console.error('❌ Network diagnostics failed:', error);
      setTestResults({
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Auto-run diagnostics on mount
  useEffect(() => {
    runDiagnostics();
  }, []);

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg shadow-lg text-sm z-50"
        title="Network Diagnostics"
      >
        🔍 Network
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white border border-gray-300 rounded-lg shadow-lg p-4 max-w-md z-50">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold text-gray-800">Network Diagnostics</h3>
        <div className="flex gap-2">
          <button
            onClick={runDiagnostics}
            disabled={isRunning}
            className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-3 py-1 rounded text-sm"
          >
            {isRunning ? '🔄' : '🔄'} Test
          </button>
          <button
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm"
          >
            ⚙️ URL
          </button>
          <button
            onClick={() => setIsVisible(false)}
            className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm"
          >
            ✕
          </button>
        </div>
      </div>

      {showUrlInput && (
        <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded">
          <h4 className="font-semibold text-gray-800 mb-2">🔧 Custom API URL</h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="http://192.168.0.101:3000"
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
            />
            <button
              onClick={() => {
                if (customUrl.trim()) {
                  updateBaseUrl(customUrl.trim());
                  setCustomUrl('');
                  setShowUrlInput(false);
                  runDiagnostics();
                }
              }}
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
            >
              Set
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Current: {getBaseUrl()}
          </p>
        </div>
      )}

      {isRunning && (
        <div className="text-center py-4">
          <div className="loading-spinner">🔄</div>
          <p className="text-sm text-gray-600">Running diagnostics...</p>
        </div>
      )}

      {testResults && !isRunning && (
        <div className="space-y-3">
          <div className="text-xs text-gray-500">
            Last updated: {new Date(testResults.timestamp).toLocaleTimeString()}
          </div>

          {testResults.error ? (
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <h4 className="font-semibold text-red-800">❌ Error</h4>
              <p className="text-sm text-red-600">{testResults.error}</p>
            </div>
          ) : (
            <>
              {/* Connectivity Results */}
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">🌐 API Endpoints</h4>
                <div className="space-y-1">
                  {testResults.connectivity.map((result, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 truncate">{result.url}</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        result.status === 'success' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {result.status === 'success' ? '✅ OK' : '❌ Failed'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Health Check Results */}
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">🏥 Health Check</h4>
                <div className={`p-2 rounded text-sm ${
                  testResults.health.healthy 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  {testResults.health.healthy ? (
                    <div>
                      <span className="text-green-800">✅ API is healthy</span>
                      {testResults.health.data && (
                        <div className="text-xs text-green-600 mt-1">
                          Status: {testResults.health.data.status}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <span className="text-red-800">❌ API health check failed</span>
                      <div className="text-xs text-red-600 mt-1">
                        Error: {testResults.health.error}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Recommendations */}
          <div className="bg-blue-50 border border-blue-200 rounded p-3">
            <h4 className="font-semibold text-blue-800 mb-2">💡 Recommendations</h4>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Ensure backend server is running on port 3000</li>
              <li>• Check if firewall is blocking connections</li>
              <li>• Verify network connectivity</li>
              <li>• Try restarting the backend server</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default NetworkDiagnostic;
