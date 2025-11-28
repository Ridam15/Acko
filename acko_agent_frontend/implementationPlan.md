# Implementation Plan: 100ms Agent Web Application

This document outlines the step-by-step process for building the agent-side video calling interface using React, Vite, and the 100ms SDK.

---

### ## Step 1: Set Up Your React + Vite Project

Open your terminal and create a new React project.

```bash
# Create a new Vite project with the React template
npm create vite@latest agent-web-app -- --template react

# Navigate into the project directory
cd agent-web-app

# Install project dependencies
npm install
```

---

### ## Step 2: Install the 100ms React SDK

Add the 100ms SDK to your project dependencies.

```bash
npm install @100mslive/react-sdk
```

---

### ## Step 3: Wrap Your App with `HMSProvider`

The SDK requires a context provider at the root of your application.

**File: `src/main.jsx`**
```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { HMSProvider } from '@100mslive/react-sdk'; // Import HMSProvider

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HMSProvider> {/* Wrap your App component */}
      <App />
    </HMSProvider>
  </React.StrictMode>,
);
```

---

### ## Step 4: Create the Core Components

We will create three components to structure the application.

#### **1. Join Form Component**
This component allows the agent to initiate the call.

**File: `src/JoinForm.jsx`**
```jsx
import { useState } from "react";
import { useHMSActions } from "@100mslive/react-sdk";

function JoinForm() {
  const hmsActions = useHMSActions();
  const [inputValues, setInputValues] = useState({
    name: "Agent", // Pre-fill name as Agent
  });

  // In a real app, you'd get this from your server
  const getAuthToken = async (role) => {
    // NOTE: This is a sample token generation endpoint.
    // Replace `your-room-id-here` with your actual Room ID from the 100ms dashboard.
    const response = await fetch(`https://prod-in.100ms.live/hmsapi/your-room-id-here/api/token`, {
        method: "POST",
        body: JSON.stringify({
            user_id: `agent-${Date.now()}`, // Unique user ID
            role: role, // "agent" or whatever role you created in your template
            type: "app"
        })
    });
    const { token } = await response.json();
    return token;
  };

  const handleInputChange = (e) => {
    setInputValues((prevValues) => ({
      ...prevValues,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Use the role you defined for agents in your 100ms template
    const token = await getAuthToken("agent"); 

    // Join the room with the generated token
    await hmsActions.join({
      userName: inputValues.name,
      authToken: token
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Agent Join</h2>
      <input
        required
        value={inputValues.name}
        onChange={handleInputChange}
        name="name"
        type="text"
        placeholder="Enter your name"
      />
      <button type="submit">Join Call</button>
    </form>
  );
}

export default JoinForm;
```

#### **2. Peer Video Component**
This component renders the video tile for a single participant.

**File: `src/Peer.jsx`**
```jsx
import { useVideo } from "@100mslive/react-sdk";

function Peer({ peer }) {
  const { videoRef } = useVideo({
    trackId: peer.videoTrack
  });

  return (
    <div className="peer-container">
      <video
        ref={videoRef}
        autoPlay
        muted={false} // Only mute local peer if needed
        playsInline
      />
      <div className="peer-name">
        {peer.name} {peer.isLocal ? "(You)" : ""}
      </div>
    </div>
  );
}

export default Peer;
```

#### **3. Conference Component**
This component displays all participants and the controls for the call.

**File: `src/Conference.jsx`**
```jsx
import { useHMSStore, selectPeers, useHMSActions } from "@100mslive/react-sdk";
import Peer from "./Peer";

function Conference() {
  const peers = useHMSStore(selectPeers);
  const hmsActions = useHMSActions();

  return (
    <div className="conference-container">
      <h2>Video Call</h2>
      <div className="peers-container">
        {peers.map((peer) => (
          <Peer key={peer.id} peer={peer} />
        ))}
      </div>
      <button onClick={() => hmsActions.leave()}>
        End Call
      </button>
    </div>
  );
}

export default Conference;
```

---

### ## Step 5: Put It All Together in `App.jsx`

This is the main entry point of your UI, which will switch between the join form and the conference view.

**File: `src/App.jsx`**
```jsx
import { useHMSStore, selectIsConnectedToRoom } from "@100mslive/react-sdk";
import JoinForm from "./JoinForm";
import Conference from "./Conference";
import './App.css'; // Add some basic styling

function App() {
  const isConnected = useHMSStore(selectIsConnectedToRoom);

  return (
    <div className="App">
      {isConnected ? (
        <Conference />
      ) : (
        <JoinForm />
      )}
    </div>
  );
}

export default App;
```

---

### ## Step 6: Add Basic Styling

Create a CSS file for a clean and usable interface.

**File: `src/App.css`**
```css
body {
  background-color: #242424;
  color: white;
  font-family: sans-serif;
  margin: 0;
}

.App {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  text-align: center;
}

/* --- Join Form --- */
form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2rem;
  background-color: #333;
  border-radius: 8px;
}

input {
  padding: 0.5rem;
  border-radius: 5px;
  border: 1px solid #444;
  background-color: #555;
  color: white;
}

button {
  padding: 0.75rem;
  border-radius: 5px;
  border: none;
  background-color: #2978f6;
  color: white;
  cursor: pointer;
  font-size: 1rem;
}

button:hover {
  background-color: #1a66d4;
}

/* --- Conference --- */
.conference-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
}

.peers-container {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.peer-container {
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  background: #000;
}

video {
  width: 100%;
  max-width: 500px;
  height: auto;
}

.peer-name {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background-color: rgba(0, 0, 0, 0.5);
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 0.9rem;
}
```

---

### ## Step 7: Run the Application

You are all set. Run the development server from your terminal to see the application in action.

```bash
npm run dev
```