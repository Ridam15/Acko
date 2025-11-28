import { useState } from "react";
import { useHMSActions } from "@100mslive/react-sdk";
import { useAuth } from "./context/AuthContext";
import { apiPost } from "./config/api";

function JoinForm() {
  const hmsActions = useHMSActions();
  const { getToken } = useAuth();
  const [inputValues, setInputValues] = useState({
    name: "Agent", // Pre-fill name as Agent
    roomId: "", // Manual room ID input
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Generate auth token using backend API
  const getAuthToken = async (roomId, role) => {
    try {
      const token = getToken();
      
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      const response = await apiPost('/api/calls/generate-auth-token', {
        userId: `agent-${Date.now()}`,
        roomId: roomId,
        role: role,
      });

      const data = await response.json();
      
      if (data.success) {
        return data.data.token;
      } else {
        throw new Error(data.error || 'Failed to generate token');
      }
    } catch (err) {
      throw new Error('Token generation failed: ' + err.message);
    }
  };

  const handleInputChange = (e) => {
    setInputValues((prevValues) => ({
      ...prevValues,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!inputValues.roomId.trim()) {
      setError('Room ID is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Generate token with backend using room ID
      const token = await getAuthToken(inputValues.roomId, "host");

      // Join the room with the generated token
      await hmsActions.join({
        userName: inputValues.name,
        authToken: token
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div style={{ 
          color: '#721c24', 
          background: '#f8d7da', 
          padding: '10px', 
          borderRadius: '5px',
          border: '1px solid #f5c6cb',
          marginBottom: '1rem'
        }}>
          {error}
        </div>
      )}
      
      <input
        required
        value={inputValues.name}
        onChange={handleInputChange}
        name="name"
        type="text"
        placeholder="Enter agent name"
        disabled={loading}
      />
      
      <input
        required
        value={inputValues.roomId}
        onChange={handleInputChange}
        name="roomId"
        type="text"
        placeholder="Enter room ID"
        disabled={loading}
      />
      
      <button type="submit" disabled={loading}>
        {loading ? 'Joining...' : 'Join Room'}
      </button>
    </form>
  );
}

export default JoinForm; 