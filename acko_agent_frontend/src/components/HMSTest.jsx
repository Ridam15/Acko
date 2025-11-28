import { useHMSActions, useHMSStore, selectIsConnectedToRoom } from "@100mslive/react-sdk";
import { useState } from "react";

function HMSTest() {
  const hmsActions = useHMSActions();
  const isConnected = useHMSStore(selectIsConnectedToRoom);
  const [testResult, setTestResult] = useState(null);

  const testHMSConnection = async () => {
    try {
      console.log('Testing HMS connection...');
      console.log('HMS Actions available:', !!hmsActions);
      console.log('HMS Actions type:', typeof hmsActions);
      
      if (!hmsActions) {
        setTestResult('HMS Actions not available');
        return;
      }

      // Try to join with a dummy token to see if the SDK is working
      console.log('Attempting to join with dummy token...');
      
      // This will fail, but we want to see what error we get
      await hmsActions.join({
        userName: 'Test User',
        authToken: 'dummy-token'
      });
      
      setTestResult('Unexpectedly succeeded with dummy token');
    } catch (error) {
      console.log('HMS test error (expected):', error);
      setTestResult(`HMS SDK is working - got expected error: ${error.message}`);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      left: '10px',
      background: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '10px',
      borderRadius: '5px',
      fontSize: '12px',
      zIndex: 9999,
      maxWidth: '300px'
    }}>
      <h4>HMS Test</h4>
      <div><strong>Connected:</strong> {isConnected ? 'Yes' : 'No'}</div>
      <div><strong>HMS Actions:</strong> {hmsActions ? 'Available' : 'Not Available'}</div>
      <button onClick={testHMSConnection} style={{
        background: '#007bff',
        color: 'white',
        border: 'none',
        padding: '5px 10px',
        borderRadius: '3px',
        cursor: 'pointer',
        marginTop: '5px'
      }}>
        Test HMS
      </button>
      {testResult && (
        <div style={{ marginTop: '5px', fontSize: '10px' }}>
          {testResult}
        </div>
      )}
    </div>
  );
}

export default HMSTest;
