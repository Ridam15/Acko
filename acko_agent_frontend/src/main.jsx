import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
// import './index.css';
import { HMSRoomProvider } from '@100mslive/react-sdk'; // Import HMSProvider

// HMS SDK configuration
const hmsConfig = {
  // Add any HMS SDK configuration here if needed
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HMSRoomProvider config={hmsConfig}> {/* Wrap your App component */}
      <App />
    </HMSRoomProvider>
  </React.StrictMode>,
);
