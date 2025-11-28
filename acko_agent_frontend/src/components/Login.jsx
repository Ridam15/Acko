import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/components/Login.css';

function Login() {
  const [agentName, setAgentName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!agentName.trim()) {
      setError('Please enter your name');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // For demo purposes, we'll just store the agent name
      // In a real app, this would authenticate with the backend
      localStorage.setItem('agentSession', JSON.stringify({
        agentName: agentName.trim(),
        loginTime: new Date().toISOString()
      }));

      // Navigate to queue
      navigate('/queue');
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>🏥 Agent Login</h2>
        <p>Enter your name to access the agent dashboard</p>
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="agentName">Agent Name</label>
            <input
              type="text"
              id="agentName"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              placeholder="Enter your name"
              disabled={isLoading}
              autoFocus
            />
          </div>
          
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          <button 
            type="submit" 
            disabled={isLoading || !agentName.trim()}
            className="login-btn"
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
