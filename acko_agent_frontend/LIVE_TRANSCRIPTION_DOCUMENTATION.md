# Live Transcription System - Technical Documentation

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Component Structure](#component-structure)
5. [Core Functionality](#core-functionality)
6. [Speech Recognition API Integration](#speech-recognition-api-integration)
7. [Speaker Identification System](#speaker-identification-system)
8. [State Management](#state-management)
9. [Data Flow](#data-flow)
10. [Error Handling & Recovery](#error-handling--recovery)
11. [UI/UX Implementation](#uiux-implementation)
12. [Integration Points](#integration-points)
13. [Performance Considerations](#performance-considerations)
14. [Limitations & Known Issues](#limitations--known-issues)
15. [Code Walkthrough](#code-walkthrough)
16. [Future Improvements](#future-improvements)

---

## Overview

The Live Transcription system is a **client-side, browser-based** real-time speech-to-text transcription feature integrated into a video conferencing application. It uses the **Web Speech Recognition API** to convert audio speech into text and integrates with the **100ms SDK** for speaker identification in multi-participant video calls.

### Key Characteristics:
- **Real-time transcription** as users speak
- **Multi-speaker identification** using 100ms SDK
- **Interim results** displayed while speaking (with typing indicator)
- **Final transcripts** with speaker names, timestamps, and confidence scores
- **Auto-restart mechanism** for continuous listening
- **Manual controls** for start/stop/clear operations

### File Location:
- **Main Component**: `src/Transcription.jsx`
- **Styling**: `src/styles/components/Transcription.css`
- **Integration**: `src/Conference.jsx` (renders Transcription component)

---

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     User Browser                             │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐  │
│  │          Transcription Component (React)              │  │
│  │                                                         │  │
│  │  ┌──────────────────┐    ┌──────────────────────┐    │  │
│  │  │ State Management│    │ 100ms SDK Integration│    │  │
│  │  │ (React Hooks)   │    │ (Speaker Detection)  │    │  │
│  │  └──────────────────┘    └──────────────────────┘    │  │
│  │           │                        │                   │  │
│  │           └──────────┬─────────────┘                   │  │
│  │                      ▼                                 │  │
│  │          ┌─────────────────────┐                       │  │
│  │          │ Web Speech API      │                       │  │
│  │          │ (Browser Native)    │                       │  │
│  │          └─────────────────────┘                       │  │
│  │                      │                                 │  │
│  │                      ▼                                 │  │
│  │          ┌─────────────────────┐                       │  │
│  │          │ Microphone Access   │                       │  │
│  │          │ (MediaDevices API)  │                       │  │
│  │          └─────────────────────┘                       │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐  │
│  │           100ms Video Conference SDK                  │  │
│  │         (Speaker Detection & Peer Management)         │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
App.jsx
  └─ Conference.jsx
       └─ Transcription.jsx
            ├─ Transcription Controls (Start/Stop/Clear)
            ├─ Status Indicator
            ├─ Peer Count Display
            └─ Transcript Feed
                 ├─ Final Transcripts (with speaker info)
                 └─ Interim Text (live typing indicator)
```

---

## Technology Stack

### Core Technologies

1. **React 18.3.1**
   - Functional components with hooks
   - State management via `useState`
   - Side effects via `useEffect`
   - Memoization via `useCallback`
   - Refs via `useRef` for persistent values

2. **Web Speech Recognition API**
   - Native browser API (Chrome/Edge)
   - `window.SpeechRecognition` or `window.webkitSpeechRecognition`
   - Client-side processing (no backend required)
   - Language: English (US) - `en-US`

3. **100ms React SDK (`@100mslive/react-sdk`)**
   - Version: `^0.10.39`
   - Used for speaker identification
   - Hooks: `useHMSStore`, `selectPeers`, `selectDominantSpeaker`, `selectIsLocalAudioEnabled`

4. **CSS Modules**
   - Custom styling in `Transcription.css`
   - Responsive design
   - Animations and transitions

---

## Component Structure

### Transcription Component (`Transcription.jsx`)

#### Imports
```javascript
import { useState, useEffect, useRef, useCallback } from "react";
import { useHMSStore, selectPeers, selectDominantSpeaker, selectIsLocalAudioEnabled } from "@100mslive/react-sdk";
import "./styles/components/Transcription.css";
```

#### Component Signature
```javascript
function Transcription() {
  // No props required - self-contained component
  // Receives sessionId prop from Conference but doesn't use it currently
}
```

---

## Core Functionality

### 1. State Management

#### React State (Reactive)
```javascript
const [transcripts, setTranscripts] = useState([]);        // Final transcripts array
const [isListening, setIsListening] = useState(false);      // Listening status
const [interimText, setInterimText] = useState('');         // Live interim text
const [restartAttempts, setRestartAttempts] = useState(0);  // Retry counter
```

#### Refs (Persistent, Non-Reactive)
```javascript
const recognitionRef = useRef(null);                    // Speech recognition instance
const dominantSpeakerRef = useRef(dominantSpeaker);     // Current dominant speaker
const currentUtteranceSpeakerRef = useRef(null);        // Speaker locked for current utterance
const lastSpeakerRef = useRef(null);                    // Last known speaker (fallback)
const transcriptEndRef = useRef(null);                  // DOM ref for auto-scroll
const lastProcessedIndex = useRef(0);                   // Index tracker for processed results
const recognitionActive = useRef(false);                 // Active state flag
const restartTimeout = useRef(null);                     // Timeout ref for restart delays
```

#### 100ms SDK State (External Store)
```javascript
const peers = useHMSStore(selectPeers);                    // All participants
const dominantSpeaker = useHMSStore(selectDominantSpeaker); // Current dominant speaker
const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled); // Local mic status
```

### 2. Speech Recognition Initialization

**Location**: `useEffect` hook with dependency on `restartRecognition` (which is stable)

**Process**:
1. **Browser Support Check**
   ```javascript
   if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
     console.warn('Speech Recognition is not supported in this browser');
     return;
   }
   ```

2. **API Selection**
   ```javascript
   const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
   ```

3. **Instance Creation**
   ```javascript
   const recognitionInstance = new SpeechRecognition();
   recognitionRef.current = recognitionInstance;
   ```

4. **Configuration**
   ```javascript
   recognitionInstance.continuous = true;      // Keep listening continuously
   recognitionInstance.interimResults = true;   // Get interim (partial) results
   recognitionInstance.lang = 'en-US';         // Set language to English (US)
   ```

5. **Event Handlers Setup**
   - `onresult`: Processes speech recognition results
   - `onstart`: Called when recognition starts
   - `onend`: Called when recognition ends (auto-restarts)
   - `onerror`: Handles errors and permission issues

6. **Cleanup Function**
   ```javascript
   return () => {
     recognitionActive.current = false;
     if (restartTimeout.current) clearTimeout(restartTimeout.current);
     if (recognitionInstance) {
       recognitionInstance.stop();
       // Clear all event handlers
       recognitionInstance.onresult = null;
       recognitionInstance.onerror = null;
       recognitionInstance.onstart = null;
       recognitionInstance.onend = null;
     }
   };
   ```

---

## Speech Recognition API Integration

### API Properties

| Property | Value | Purpose |
|----------|-------|---------|
| `continuous` | `true` | Keeps recognition active until manually stopped |
| `interimResults` | `true` | Returns partial results while user is speaking |
| `lang` | `'en-US'` | Sets recognition language to English (United States) |

### Event Handlers

#### 1. `onresult` Event Handler

**Triggered**: Continuously as speech is recognized

**Event Structure**:
```javascript
event = {
  results: [
    {
      [0]: {
        transcript: "Hello world",
        confidence: 0.95,
        ...
      },
      isFinal: true  // or false for interim
    },
    ...
  ],
  resultIndex: 0  // Index of current result
}
```

**Processing Logic**:

```javascript
recognitionInstance.onresult = (event) => {
  // Step 1: Speaker Locking (at utterance start)
  if (event.resultIndex > lastProcessedIndex.current) {
    // Determine current speaker using priority:
    // 1. Dominant speaker (from 100ms)
    // 2. Last known speaker
    // 3. Local peer (if mic enabled)
    // 4. Any peer with active audio
    let currentSpeaker = dominantSpeakerRef.current || lastSpeakerRef.current;
    
    if (!currentSpeaker) {
      if (isLocalAudioEnabled) {
        currentSpeaker = peers.find(peer => peer.isLocal);
      }
      if (!currentSpeaker) {
        currentSpeaker = peers.find(peer => 
          peer.audioTrack && 
          peer.audioTrack.enabled !== false
        );
      }
    }
    
    // Lock speaker for entire utterance
    currentUtteranceSpeakerRef.current = currentSpeaker;
    lastSpeakerRef.current = currentSpeaker;
  }

  // Step 2: Process Results
  let finalTranscript = '';
  let interimTranscript = '';
  
  for (let i = lastProcessedIndex.current; i < event.results.length; i++) {
    const result = event.results[i];
    if (result.isFinal) {
      finalTranscript += result[0].transcript.trim() + ' ';
      lastProcessedIndex.current = i;
    } else {
      interimTranscript += result[0].transcript;
    }
  }

  // Step 3: Update UI
  setInterimText(interimTranscript);  // Show interim text immediately

  // Step 4: Create Final Transcript Object
  if (finalTranscript) {
    const speaker = currentUtteranceSpeakerRef.current;
    const speakerName = getSpeakerName(speaker);
    const isLocal = isSpeakerLocal(speaker);

    const newTranscript = {
      id: Date.now() + Math.random(),
      speaker: speakerName,
      text: finalTranscript.trim(),
      timestamp: new Date().toLocaleTimeString(),
      isLocal: isLocal,
      confidence: event.results[lastProcessedIndex.current][0].confidence || 0,
    };

    setTranscripts(prev => [...prev, newTranscript]);
    setInterimText('');
    lastProcessedIndex.current = event.results.length;
    currentUtteranceSpeakerRef.current = null;  // Reset for next utterance
  }
};
```

#### 2. `onstart` Event Handler

**Triggered**: When recognition successfully starts

```javascript
recognitionInstance.onstart = () => {
  console.log('✅ Speech recognition started');
  setIsListening(true);
  recognitionActive.current = true;
  setRestartAttempts(0);
  lastProcessedIndex.current = 0;
};
```

#### 3. `onend` Event Handler

**Triggered**: When recognition stops (browser limitation or timeout)

```javascript
recognitionInstance.onend = () => {
  console.log('⏹️ Speech recognition ended');
  setIsListening(false);
  if (recognitionActive.current) {
    restartRecognition();  // Auto-restart if still active
  }
};
```

#### 4. `onerror` Event Handler

**Triggered**: On errors (permissions, network, service unavailable)

```javascript
recognitionInstance.onerror = (event) => {
  console.error('❌ Speech recognition error:', event.error);
  
  if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
    alert('Microphone access is required. Please allow microphone access.');
    recognitionActive.current = false;  // Stop trying
  } else if (recognitionActive.current) {
    restartRecognition();  // Retry for other errors
  }
};
```

**Common Error Codes**:
- `not-allowed`: Microphone permission denied
- `service-not-allowed`: Speech recognition service disabled
- `no-speech`: No speech detected
- `aborted`: Recognition aborted
- `network`: Network error

---

## Speaker Identification System

### Integration with 100ms SDK

The component uses 100ms SDK hooks to identify who is speaking:

```javascript
const peers = useHMSStore(selectPeers);
const dominantSpeaker = useHMSStore(selectDominantSpeaker);
const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
```

### Speaker Identification Logic

#### Priority Order (Highest to Lowest):

1. **Dominant Speaker** (from 100ms SDK)
   - Real-time detection of who is currently speaking
   - Updated automatically by 100ms SDK

2. **Last Known Speaker**
   - Fallback if dominant speaker not available
   - Maintains continuity between utterances

3. **Local Peer** (if microphone enabled)
   - Checks if local user might be speaking
   - Uses `isLocalAudioEnabled` flag

4. **Any Active Peer**
   - Finds any peer with active audio track
   - Last resort fallback

5. **Unknown Speaker**
   - If no speaker can be determined

### Speaker Name Resolution

**Function**: `getSpeakerName(speaker)`

```javascript
const getSpeakerName = useCallback((speaker) => {
  if (!speaker) {
    // Try dominant speaker
    const currentDominant = dominantSpeakerRef.current;
    if (currentDominant) {
      return currentDominant.name || currentDominant.userName;
    }
    
    // Try local peer
    if (isLocalAudioEnabled) {
      const localPeer = peers.find(peer => peer.isLocal);
      return localPeer?.name || localPeer?.userName || 'You';
    }
    
    // Try any active peer
    const activePeer = peers.find(peer => 
      peer.audioTrack && 
      peer.audioTrack.enabled !== false
    );
    return activePeer?.name || activePeer?.userName || 'Unknown Speaker';
  }
  
  // Use provided speaker
  return speaker.name || speaker.userName || 'Unknown Speaker';
}, [peers, isLocalAudioEnabled]);
```

### Speaker Locking Mechanism

**Purpose**: Maintain speaker consistency for a complete utterance

**Process**:
1. At the start of a new utterance (`event.resultIndex > lastProcessedIndex.current`)
2. Determine and lock the speaker
3. Use locked speaker for all results in that utterance
4. Reset after final transcript is created

**Benefits**:
- Prevents speaker switching mid-sentence
- Maintains consistency
- Reduces confusion in multi-speaker scenarios

---

## State Management

### State Lifecycle

```
Component Mount
    │
    ├─ Initialize Refs (useRef)
    │
    ├─ Setup Recognition Instance (useEffect)
    │   ├─ Check Browser Support
    │   ├─ Create Recognition Instance
    │   ├─ Configure Properties
    │   └─ Attach Event Handlers
    │
    ├─ Monitor 100ms State (useEffect)
    │   ├─ Update Dominant Speaker Ref
    │   └─ Log Peer Updates
    │
    └─ Ready (Waiting for User Action)
            │
            ├─ User Clicks "Start"
            │   └─ startTranscription()
            │       └─ recognition.start()
            │           └─ State: isListening = true
            │
            ├─ Recognition Active
            │   ├─ onresult → Update transcripts
            │   ├─ onend → Auto-restart
            │   └─ onerror → Handle errors
            │
            ├─ User Clicks "Stop"
            │   └─ stopTranscription()
            │       └─ recognition.stop()
            │           └─ State: isListening = false
            │
            └─ Component Unmount
                └─ Cleanup (stop recognition, clear handlers)
```

### State Updates Flow

```
Speech Recognition API
    │
    ├─ onresult Event
    │   │
    │   ├─ Process Results
    │   │   ├─ Separate Final vs Interim
    │   │   └─ Update lastProcessedIndex
    │   │
    │   ├─ Update Interim Text (setInterimText)
    │   │   └─ Triggers Re-render → Shows typing indicator
    │   │
    │   └─ If Final Transcript Exists
    │       ├─ Create Transcript Object
    │       ├─ Add to Transcripts Array (setTranscripts)
    │       │   └─ Triggers Re-render → Shows new transcript
    │       └─ Auto-scroll (useEffect on transcripts)
    │
    ├─ onstart Event
    │   └─ setIsListening(true)
    │
    ├─ onend Event
    │   └─ setIsListening(false)
    │       └─ Auto-restart if active
    │
    └─ onerror Event
        └─ Handle based on error type
```

---

## Data Flow

### Complete Transcription Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User Interaction                                         │
│    User clicks "Start" button                               │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Start Recognition                                         │
│    startTranscription()                                      │
│    └─ recognition.start()                                   │
│        └─ Browser requests microphone permission            │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Recognition Active                                        │
│    Browser captures audio from microphone                    │
│    Web Speech API processes audio                            │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Speech Detected                                          │
│    onresult event fires                                      │
│    ├─ Get speaker info from 100ms SDK                       │
│    ├─ Process results (final + interim)                     │
│    └─ Update state                                          │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Result Processing                                        │
│    ├─ Interim Results → setInterimText()                    │
│    │   └─ UI shows: "User is speaking..." with ...          │
│    │                                                         │
│    └─ Final Results → setTranscripts()                      │
│        └─ Create transcript object:                          │
│            {                                                 │
│              id: timestamp + random,                         │
│              speaker: "John Doe",                            │
│              text: "Hello world",                           │
│              timestamp: "10:30:45 AM",                      │
│              isLocal: false,                                │
│              confidence: 0.95                               │
│            }                                                 │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. UI Update                                                 │
│    React re-renders component                                │
│    ├─ Display final transcripts in feed                      │
│    ├─ Show interim text with typing indicator                │
│    └─ Auto-scroll to bottom                                 │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. Recognition Ends (Browser Limitation)                     │
│    onend event fires                                         │
│    └─ Auto-restart if still active                           │
│        └─ restartRecognition()                              │
│            └─ Exponential backoff retry                       │
└─────────────────────────────────────────────────────────────┘
```

### Transcript Object Structure

```typescript
interface Transcript {
  id: number;              // Unique identifier (Date.now() + Math.random())
  speaker: string;         // Speaker name (from 100ms SDK or fallback)
  text: string;            // Transcribed text
  timestamp: string;       // Local time string (e.g., "10:30:45 AM")
  isLocal: boolean;        // Whether speaker is local user
  confidence: number;      // Recognition confidence (0-1)
}
```

### Interim Text Structure

```javascript
interimText: string  // Partial transcript text
// Displayed with typing indicator: "..."
// Updated continuously as user speaks
```

---

## Error Handling & Recovery

### Error Types & Handling

#### 1. Permission Errors
**Error Codes**: `not-allowed`, `service-not-allowed`

**Handling**:
```javascript
if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
  alert('Microphone access is required. Please allow microphone access.');
  recognitionActive.current = false;  // Stop retrying
}
```

**User Action Required**: Grant microphone permission in browser settings

#### 2. Network Errors
**Error Code**: `network`

**Handling**: Auto-retry via `restartRecognition()`

#### 3. No Speech Detected
**Error Code**: `no-speech`

**Handling**: Auto-restart (browser will continue listening)

#### 4. Recognition Aborted
**Error Code**: `aborted`

**Handling**: Auto-restart if still active

### Auto-Restart Mechanism

**Function**: `restartRecognition()`

**Strategy**: Exponential backoff

```javascript
const delay = Math.min(1000 * Math.pow(2, restartAttempts), 5000);
// Delay progression: 1s → 2s → 4s → 5s (max)
```

**Process**:
1. Check if recognition should restart (`recognitionActive.current`)
2. Clear any existing timeout
3. Calculate delay (exponential backoff, max 5 seconds)
4. Set timeout to restart
5. On success: Reset `restartAttempts`
6. On error: Increment `restartAttempts` and retry (max 5 attempts)

**Retry Limits**:
- Maximum 5 retry attempts
- After 5 failures, stops trying
- User must manually restart

### Error Recovery Flow

```
Error Occurs
    │
    ├─ Permission Error → Stop (User must grant permission)
    │
    ├─ Other Error → Restart Attempt
    │   │
    │   ├─ Calculate Backoff Delay
    │   │   └─ delay = min(1000 * 2^attempts, 5000)
    │   │
    │   ├─ Wait for Delay
    │   │
    │   ├─ Try to Start
    │   │   │
    │   │   ├─ Success → Reset attempts, continue
    │   │   │
    │   │   └─ Failure → Increment attempts
    │   │       │
    │   │       └─ If attempts < 5 → Retry
    │   │           └─ If attempts >= 5 → Stop
    │   │
    │   └─ Continue until success or max attempts
    │
    └─ User can manually restart via "Start" button
```

---

## UI/UX Implementation

### Component Layout

```
┌─────────────────────────────────────────┐
│ Transcription Container                  │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ Header                              │ │
│ │  ┌──────────────┐  ┌─────────────┐ │ │
│ │  │ Live          │  │ [Start] [Clear]│ │
│ │  │ Transcription│  │              │ │
│ │  └──────────────┘  └─────────────┘ │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ Status Bar                          │ │
│ │  🟢 Listening...  3 participants     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ Transcript Feed                     │ │
│ │                                     │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ 👤 John Doe  10:30:45 AM  95%  │ │ │
│ │ │ Hello world, how are you?       │ │ │
│ │ └─────────────────────────────────┘ │ │
│ │                                     │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ 👤 Jane Smith  10:30:50 AM  92% │ │ │
│ │ │ I'm doing great, thanks!         │ │ │
│ │ └─────────────────────────────────┘ │ │
│ │                                     │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ 👤 John Doe                     │ │ │
│ │ │ Currently speaking... ...       │ │ │
│ │ └─────────────────────────────────┘ │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

### UI States

#### 1. **Initial State** (No Transcripts)
```jsx
{transcripts.length === 0 && !interimText ? (
  <div className="no-transcripts">
    <p>No transcripts yet.</p>
    <p>Click "Start" to begin live transcription.</p>
  </div>
) : ...}
```

#### 2. **Active Listening State**
- Button shows: `⏸️ Stop`
- Status: `🟢 Listening...`
- Button has `listening` class (green glow, pulse animation)

#### 3. **Inactive State**
- Button shows: `▶️ Start`
- Status: `🔴 Not listening`
- No animations

#### 4. **Interim Text State**
```jsx
{interimText && (
  <div className="transcript-item interim">
    <div className="transcript-header">
      <span className="speaker-name">{getSpeakerName(...)}</span>
    </div>
    <div className="transcript-text interim-text">
      {interimText}
      <span className="typing-indicator">...</span>
    </div>
  </div>
)}
```

### Styling Features

- **Responsive Design**: Adapts to different screen sizes
- **Dark Theme**: Dark background with gradient overlays
- **Animations**: 
  - Pulse effect for listening state
  - Fade-in for new transcripts
  - Smooth scrolling for auto-scroll
  - Typing indicator blink animation
- **Visual Indicators**:
  - Green border/glow for active listening
  - Color coding for local vs remote speakers
  - Confidence score display
  - Timestamp for each transcript

---

## Integration Points

### 1. Conference Component Integration

**File**: `src/Conference.jsx`

**Integration Code**:
```javascript
import Transcription from "./Transcription";

// In render:
<div className="conference-right-panel glass-panel--secondary">
  <Transcription sessionId={sessionId || currentSession?.id} />
</div>
```

**Props Passed**:
- `sessionId`: Currently passed but not used in Transcription component

**Layout**:
- Left Panel (70%): Video Grid + Controls
- Right Panel (35%): Transcription Component

### 2. 100ms SDK Integration

**Provider Setup**: `src/main.jsx`
```javascript
<HMSRoomProvider config={hmsConfig}>
  <App />
</HMSRoomProvider>
```

**Hooks Used in Transcription**:
```javascript
const peers = useHMSStore(selectPeers);
const dominantSpeaker = useHMSStore(selectDominantSpeaker);
const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
```

**Data Flow**:
1. 100ms SDK manages video conference
2. SDK tracks dominant speaker in real-time
3. Transcription component subscribes to speaker changes
4. Speaker info used to label transcripts

### 3. Routing Integration

**File**: `src/App.jsx`

**Route Structure**:
```
/meeting/:sessionId → Conference → Transcription
```

**Access Control**:
- Protected by `ProtectedRoute` (requires agent role)
- Wrapped in `SessionGuard` (validates session)

---

## Performance Considerations

### Optimization Techniques

1. **useRef for Persistent Values**
   - Prevents re-renders for recognition instance
   - Avoids infinite loops from object recreation

2. **useCallback for Stable Functions**
   - `getSpeakerName`, `isSpeakerLocal`, `restartRecognition`, `startTranscription`, `stopTranscription`, `clearTranscripts`
   - Prevents unnecessary re-renders

3. **Index-based Result Processing**
   - `lastProcessedIndex` tracks processed results
   - Only processes new results, not entire array

4. **Auto-scroll Optimization**
   - Only scrolls when transcripts change
   - Uses `useRef` for DOM element (no re-render)

5. **Cleanup on Unmount**
   - Stops recognition
   - Clears timeouts
   - Removes event handlers
   - Prevents memory leaks

### Memory Management

- **Transcripts Array**: Grows over time (consider limiting to last N transcripts)
- **Event Handlers**: Properly cleaned up on unmount
- **Timeouts**: Cleared to prevent memory leaks
- **Refs**: Persist across renders but don't cause re-renders

### Performance Bottlenecks

1. **Large Transcripts Array**
   - **Issue**: Array grows indefinitely
   - **Mitigation**: Consider pagination or limiting to last 100 transcripts

2. **Frequent Re-renders from Interim Text**
   - **Issue**: `setInterimText` triggers re-render on every result
   - **Mitigation**: Already optimized (only updates text, minimal rendering)

3. **Speaker Identification on Every Result**
   - **Issue**: Logic runs on every result event
   - **Mitigation**: Uses refs for cached values, minimal computation

---

## Limitations & Known Issues

### Browser Limitations

1. **Browser Support**
   - **Chrome/Edge**: Full support (webkitSpeechRecognition)
   - **Firefox**: No support
   - **Safari**: No support
   - **Mobile Browsers**: Limited/No support

2. **Continuous Recognition Limitation**
   - Browser automatically stops after ~1 minute of inactivity
   - Requires auto-restart mechanism (implemented)

3. **Microphone Access**
   - Requires user permission
   - HTTPS required (not available on HTTP except localhost)
   - May be blocked by browser policies

### Technical Limitations

1. **Single Recognition Instance**
   - Only one instance per page
   - Can't have multiple recognition streams simultaneously

2. **Language Support**
   - Currently hardcoded to `en-US`
   - Changing language requires code modification

3. **Speaker Identification Accuracy**
   - Depends on 100ms SDK accuracy
   - May misidentify speakers in noisy environments
   - Fallback logic may assign wrong speaker

4. **No Backend Integration**
   - Transcripts only stored in component state
   - Lost on page refresh
   - No persistence or sharing

5. **Confidence Scores**
   - Not always provided by browser API
   - May be `0` if not available

6. **Network Dependency**
   - Requires internet for 100ms SDK
   - Speech recognition may work offline (browser-dependent)

### Known Issues

1. **SessionId Prop Unused**
   - `sessionId` prop passed but not utilized
   - Could be used for backend integration or logging

2. **No Transcript Export**
   - No ability to download or copy transcripts
   - No integration with backend for storage

3. **No Transcript Search/Filter**
   - Can't search through transcripts
   - Can't filter by speaker

4. **No Transcript Editing**
   - Can't correct transcript errors
   - No manual editing capability

---

## Code Walkthrough

### Component Initialization Sequence

```javascript
// 1. Component mounts
function Transcription() {
  
  // 2. Initialize state
  const [transcripts, setTranscripts] = useState([]);
  const [isListening, setIsListening] = useState(false);
  // ... more state

  // 3. Initialize refs
  const recognitionRef = useRef(null);
  // ... more refs

  // 4. Get 100ms SDK data
  const peers = useHMSStore(selectPeers);
  const dominantSpeaker = useHMSStore(selectDominantSpeaker);
  // ...

  // 5. Update dominant speaker ref (effect runs on dominantSpeaker change)
  useEffect(() => {
    dominantSpeakerRef.current = dominantSpeaker;
  }, [dominantSpeaker]);

  // 6. Setup recognition instance (runs once on mount)
  useEffect(() => {
    // Check support, create instance, setup handlers
  }, [restartRecognition]);

  // 7. Auto-scroll effect (runs when transcripts change)
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  // 8. Render UI
  return (/* JSX */);
}
```

### Key Functions Explained

#### `getSpeakerName(speaker)`
- **Purpose**: Get display name for speaker
- **Priority**: Provided speaker → Dominant → Local → Active → Unknown
- **Returns**: String (speaker name or fallback)

#### `isSpeakerLocal(speaker)`
- **Purpose**: Determine if speaker is local user
- **Logic**: Checks `speaker.isLocal` or `isLocalAudioEnabled`
- **Returns**: Boolean

#### `restartRecognition()`
- **Purpose**: Auto-restart recognition after it ends
- **Strategy**: Exponential backoff
- **Limits**: Max 5 attempts, 5 second max delay

#### `startTranscription()`
- **Purpose**: Start recognition manually
- **Checks**: Recognition instance exists, not already listening
- **Actions**: Sets active flag, resets index, starts recognition

#### `stopTranscription()`
- **Purpose**: Stop recognition manually
- **Actions**: Sets active flag to false, clears timeout, stops recognition

#### `clearTranscripts()`
- **Purpose**: Clear all transcripts
- **Actions**: Resets transcripts array, clears interim text, resets index

---

## Future Improvements

### Potential Enhancements

1. **Backend Integration**
   - Store transcripts in database
   - Persist across sessions
   - Share transcripts between users

2. **Transcript Features**
   - Export to file (JSON, TXT, PDF)
   - Copy to clipboard
   - Search/Filter functionality
   - Edit/Correct transcripts

3. **Speaker Improvements**
   - Better speaker identification accuracy
   - Speaker color coding
   - Speaker statistics (talk time, word count)

4. **UI Enhancements**
   - Real-time speaker avatars
   - Transcript timestamps with click-to-seek
   - Highlight keywords
   - Dark/Light theme toggle

5. **Performance Optimizations**
   - Limit transcript history (last N transcripts)
   - Virtual scrolling for long lists
   - Lazy loading of old transcripts

6. **Multi-language Support**
   - Language selector in UI
   - Auto-detect language
   - Per-speaker language settings

7. **Accessibility**
   - Keyboard shortcuts
   - Screen reader support
   - High contrast mode

8. **Error Handling**
   - Better error messages
   - Retry UI
   - Error logging to backend

9. **Analytics**
   - Track transcription accuracy
   - Monitor usage statistics
   - Performance metrics

10. **Advanced Features**
    - Sentiment analysis
    - Keyword extraction
    - Meeting summaries
    - Action item detection

---

## Conclusion

The Live Transcription system is a **client-side, browser-based** solution that provides real-time speech-to-text conversion for video conferences. It leverages:

- **Web Speech Recognition API** for transcription
- **100ms SDK** for speaker identification
- **React hooks** for state management
- **Auto-restart mechanism** for continuous operation

The system is designed to be **lightweight, responsive, and user-friendly**, with automatic error recovery and speaker tracking. While it has some limitations (browser support, no persistence), it provides a solid foundation for real-time transcription in a video conferencing context.

---

## Appendix

### File References

- **Main Component**: `src/Transcription.jsx` (383 lines)
- **Styling**: `src/styles/components/Transcription.css` (480 lines)
- **Integration**: `src/Conference.jsx` (line 175)
- **Root App**: `src/App.jsx`
- **SDK Setup**: `src/main.jsx`

### Dependencies

```json
{
  "@100mslive/react-sdk": "^0.10.39",
  "react": "^18.3.1",
  "react-dom": "^18.3.1"
}
```

### Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome | ✅ Full | Uses `webkitSpeechRecognition` |
| Edge | ✅ Full | Uses `webkitSpeechRecognition` |
| Firefox | ❌ None | No Speech Recognition API |
| Safari | ❌ None | No Speech Recognition API |
| Mobile Chrome | ⚠️ Limited | May work on Android |
| Mobile Safari | ❌ None | No support |

### API Reference Links

- [Web Speech API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [SpeechRecognition API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- [100ms React SDK Docs](https://www.100ms.live/docs/react-native/v2/foundation/basics)

---

**Document Version**: 1.0  
**Last Updated**: 2024  
**Author**: AI Assistant  
**Purpose**: Technical documentation for Gemini AI analysis and research


