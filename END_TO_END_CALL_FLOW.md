# End-to-End Call Flow Documentation

This document describes the **complete end-to-end flow** of how a video call is initiated, conducted, and concluded in the Acko video calling platform.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Complete Call Flow](#complete-call-flow)
4. [Component Interactions](#component-interactions)
5. [Data Flow](#data-flow)
6. [State Management](#state-management)
7. [Error Handling](#error-handling)

---

## 🎯 Overview

The Acko video calling platform consists of three main components:

1. **Customer Mobile App** (React Native) - Customer joins queue and participates in calls
2. **Agent Web Dashboard** (React/Vite) - Agent views queue and joins calls
3. **Backend API** (Node.js/Express) - Manages sessions, generates tokens, handles webhooks

### Key Technologies

- **100ms (HMS)** - Video calling infrastructure
- **Firebase** - Session data persistence
- **Google Cloud Storage** - Recording and transcript storage
- **Google Gemini AI** - Call summarization

---

## 🏗️ System Architecture

```
┌─────────────────────┐         ┌─────────────────────┐
│  Customer Mobile    │         │  Agent Web          │
│  App (React Native) │         │  Dashboard (React)  │
└──────────┬──────────┘         └──────────┬──────────┘
           │                                │
           │  HTTP/HTTPS                    │  HTTP/HTTPS
           │                                │
           └────────────┬───────────────────┘
                        │
                        ▼
           ┌─────────────────────────┐
           │   Backend API           │
           │   (Node.js/Express)    │
           └──────────┬──────────────┘
                      │
        ┌─────────────┼─────────────┐
        │             │             │
        ▼             ▼             ▼
   ┌─────────┐  ┌─────────┐  ┌──────────┐
   │  100ms  │  │ Firebase│  │   GCS    │
   │   HMS   │  │ Firestore│ │ Storage  │
   └─────────┘  └─────────┘  └──────────┘
```

---

## 🔄 Complete Call Flow

### Phase 1: Customer Joins Queue

```
┌─────────────────────────────────────────────────────────┐
│ 1. Customer Opens App                                    │
│    - Enters name                                         │
│    - Clicks "Join Support Call"                         │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 2. App Creates Session                                  │
│    POST /api/sessions/join-lobby                        │
│    Body: { customerName: "John Doe" }                  │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 3. Backend Creates Session                              │
│    - Generates sessionId (UUID)                         │
│    - Creates 100ms room                                 │
│    - Generates customer token (guest role)              │
│    - Stores in Firebase                                 │
│    - Returns: { sessionId, roomCode, customerToken }   │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 4. Customer Enters Lobby                                │
│    - App stores session data                             │
│    - Polls lobby status                                  │
│    - Displays "Waiting for agent..."                   │
└─────────────────────────────────────────────────────────┘
```

### Phase 2: Agent Accepts Call

```
┌─────────────────────────────────────────────────────────┐
│ 5. Agent Views Queue                                    │
│    GET /api/sessions/lobby/queue                        │
│    - Returns list of waiting customers                  │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 6. Agent Clicks "Start Call"                            │
│    POST /api/sessions/start-call                       │
│    Body: { sessionId, agentName: "Agent Smith" }       │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 7. Backend Starts Call                                  │
│    - Validates session exists                           │
│    - Checks session status = LOBBY                      │
│    - Updates session status = ACTIVE                    │
│    - Adds agent to participants                         │
│    - Generates agent token (host role)                  │
│    - Updates Firebase                                   │
│    - Returns: { session, agentToken }                   │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 8. Agent Joins Video Room                               │
│    - Web dashboard stores agentToken                    │
│    - Navigates to /meeting/:sessionId                  │
│    - SessionGuard validates session                     │
│    - Joins 100ms room with agentToken                   │
└─────────────────────────────────────────────────────────┘
```

### Phase 3: Customer Joins Call

```
┌─────────────────────────────────────────────────────────┐
│ 9. Customer Lobby Status Changes                        │
│    - Polling detects status = ACTIVE                    │
│    - App navigates to MeetingScreen                     │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 10. Customer Joins Video Room                          │
│     - Requests camera/mic permissions                   │
│     - Uses stored customerToken                         │
│     - Joins 100ms room via Prebuilt UI                  │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 11. Video Call Active                                   │
│     - Both participants see each other                  │
│     - Real-time transcription starts                     │
│     - Recording starts (if enabled)                     │
└─────────────────────────────────────────────────────────┘
```

### Phase 4: Call in Progress

```
┌─────────────────────────────────────────────────────────┐
│ 12. During Call                                         │
│     - Video/audio streaming                             │
│     - Transcription updates in real-time                │
│     - Agent can mute/unmute customer                     │
│     - Customer can toggle video/audio                   │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 13. Real-time Transcription                             │
│     - 100ms sends transcript events                     │
│     - Web dashboard displays transcripts                │
│     - Mobile app can display (optional)                 │
└─────────────────────────────────────────────────────────┘
```

### Phase 5: Call Ends

```
┌─────────────────────────────────────────────────────────┐
│ 14. Agent Ends Call                                     │
│     - Clicks "End Call" button                          │
│     - Uploads transcription to GCS                      │
│     - POST /api/sessions/end-call                       │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 15. Backend Ends Session                                 │
│     - Updates session status = ENDED                     │
│     - Ends 100ms room                                    │
│     - Updates Firebase                                   │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 16. Customer Leaves                                     │
│     - Prebuilt UI onLeave callback                      │
│     - App navigates back to join screen                 │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ 17. Webhook Events (Async)                              │
│     - Recording ready → Download & store in GCS        │
│     - Transcript ready → Download & store in GCS       │
│     - Generate AI summary (Gemini)                      │
│     - Update Firebase with metadata                     │
└─────────────────────────────────────────────────────────┘
```

---

## 🔌 Component Interactions

### Customer Mobile App Flow

**Files**:
- `100ms-React-Native/src/screens/SimpleJoinScreen.js` - Initial join
- `100ms-React-Native/src/screens/CustomerLobbyScreen.js` - Waiting room
- `100ms-React-Native/src/screens/MeetingScreen.js` - Video call

**API Calls**:
```javascript
// Join lobby
POST /api/sessions/join-lobby
{ customerName: "John Doe" }

// Check lobby status
GET /api/sessions/lobby/status?sessionId=xxx

// Join meeting (uses stored token)
// No API call - uses 100ms Prebuilt UI
```

### Agent Web Dashboard Flow

**Files**:
- `acko_agent_frontend/src/components/LobbyQueue.jsx` - Queue view
- `acko_agent_frontend/src/components/SessionGuard.jsx` - Session validation
- `acko_agent_frontend/src/Conference.jsx` - Video call

**API Calls**:
```javascript
// Get queue
GET /api/sessions/lobby/queue

// Start call
POST /api/sessions/start-call
{ sessionId: "xxx", agentName: "Agent Smith" }

// Get session
GET /api/sessions/:sessionId

// End call
POST /api/sessions/end-call
{ sessionId: "xxx", reason: "Call completed" }
```

### Backend API Flow

**Files**:
- `acko-poc-BE/src/api/routes/session.routes.ts` - Session endpoints
- `acko-poc-BE/src/services/session.service.ts` - Session logic
- `acko-poc-BE/src/services/hms.service.ts` - 100ms integration
- `acko-poc-BE/src/api/routes/call.routes.ts` - Webhook endpoint

**Key Functions**:
```typescript
// Create session
createSession(customerName) → { sessionId, roomCode, customerToken }

// Start call
startCall(sessionId, agentName) → { session, agentToken }

// End call
endCall(sessionId, reason) → void

// Webhook handler
hmsWebhookHandler(webhookEvent) → void
```

---

## 📊 Data Flow

### Session Creation

```
Customer App
    │
    │ POST /api/sessions/join-lobby
    │ { customerName: "John" }
    │
    ▼
Backend API
    │
    ├─ Generate sessionId (UUID)
    ├─ Create 100ms room
    │  └─ Returns: { roomId, roomCode }
    ├─ Generate customer token
    │  └─ Role: "guest"
    ├─ Create session object
    │  └─ { id, status: "LOBBY", roomId, roomCode, ... }
    ├─ Store in Firebase
    │
    │ Response: { sessionId, roomCode, customerToken }
    │
    ▼
Customer App
    │
    └─ Store session data
       └─ Navigate to lobby
```

### Call Start

```
Agent Dashboard
    │
    │ POST /api/sessions/start-call
    │ { sessionId, agentName: "Agent" }
    │
    ▼
Backend API
    │
    ├─ Get session from memory/Firebase
    ├─ Validate status = "LOBBY"
    ├─ Update session
    │  ├─ status: "ACTIVE"
    │  ├─ agentName: "Agent"
    │  └─ call.startedAt: timestamp
    ├─ Add agent to participants
    ├─ Generate agent token
    │  └─ Role: "host"
    ├─ Update Firebase
    │
    │ Response: { session, agentToken }
    │
    ▼
Agent Dashboard
    │
    ├─ Store agentToken
    └─ Navigate to /meeting/:sessionId
       └─ Join 100ms room
```

### Video Call

```
Customer App                    Agent Dashboard
    │                                │
    │  ┌─────────────────────────────┘
    │  │
    │  ▼
    │  100ms Room (via HMS)
    │  │
    │  ├─ Video streams
    │  ├─ Audio streams
    │  ├─ Transcription events
    │  └─ Recording (if enabled)
    │
    │  ┌─────────────────────────────┐
    │  │                             │
    ▼  ▼                             ▼
Customer UI                    Agent UI
```

### Call End & Webhooks

```
Agent Dashboard
    │
    │ POST /api/sessions/end-call
    │
    ▼
Backend API
    │
    ├─ Update session status = "ENDED"
    ├─ End 100ms room
    └─ Update Firebase
    │
    │ (Async - triggered by 100ms)
    │
    ▼
100ms Webhooks
    │
    ├─ beam.recording.success
    │  └─ Download recording → Store in GCS
    │
    ├─ transcription.success
    │  └─ Download transcript → Store in GCS
    │     └─ Generate AI summary (Gemini)
    │
    └─ Update Firebase with metadata
```

---

## 🗂️ State Management

### Backend State

**In-Memory**:
```typescript
// Active sessions
activeSessions: Map<sessionId, Session>

// Session timeouts
sessionTimeouts: Map<sessionId, Timeout>
```

**Firebase**:
```typescript
// Session documents
sessions/{sessionId} = {
  id: string,
  status: "LOBBY" | "ACTIVE" | "ENDED",
  roomId: string,
  roomCode: string,
  customerName: string,
  agentName?: string,
  participants: Participant[],
  call: {
    startedAt?: timestamp,
    endedAt?: timestamp
  },
  recordings: {
    gcsPath?: string,
    url?: string
  },
  transcripts: {
    gcsPath?: string,
    summary?: string
  }
}
```

### Frontend State

**Customer App**:
```javascript
// Session storage
sessionStorage.setItem('sessionId', sessionId);
sessionStorage.setItem('customerToken', customerToken);
sessionStorage.setItem('roomCode', roomCode);

// React state
const [sessionStatus, setSessionStatus] = useState('LOBBY');
const [isInCall, setIsInCall] = useState(false);
```

**Agent Dashboard**:
```javascript
// Session storage
sessionStorage.setItem(`agentToken_${sessionId}`, agentToken);
sessionStorage.setItem('currentSession', JSON.stringify(session));

// React state (HMS)
const peers = useHMSStore(selectPeers);
const isConnected = useHMSStore(selectIsConnectedToRoom);
```

---

## ⚠️ Error Handling

### Customer App Errors

**Network Errors**:
```javascript
try {
  const response = await apiPost('/api/sessions/join-lobby', data);
} catch (error) {
  if (error.message.includes('Network request failed')) {
    // Show "Check internet connection"
  } else {
    // Show generic error
  }
}
```

**HMS Connection Errors**:
```javascript
<HMSPrebuilt
  onError={(error) => {
    if (error.code === 2003) {
      // DNS/Network issue
    } else if (error.code === 401) {
      // Authentication failed
    }
    // Show error to user
  }}
/>
```

### Agent Dashboard Errors

**Session Validation Errors**:
```javascript
// SessionGuard.jsx
if (session.status !== 'active') {
  navigate('/queue');
  showError('Session is not active');
}
```

**HMS Join Errors**:
```javascript
try {
  await hmsActions.join({ userName, authToken });
} catch (error) {
  console.error('HMS join failed:', error);
  navigate('/queue');
}
```

### Backend Errors

**Validation Errors**:
```typescript
if (!sessionId || !agentName) {
  throwValidationError('sessionId and agentName are required');
}
```

**Business Logic Errors**:
```typescript
if (session.status !== 'LOBBY') {
  throwBusinessError('Session is not in LOBBY status');
}
```

**External Service Errors**:
```typescript
try {
  const room = await createRoom(params);
} catch (error) {
  throwExternalServiceError('Failed to create HMS room', 'HMS');
}
```

---

## 📝 Key API Endpoints

### Customer Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/sessions/join-lobby` | POST | Customer joins queue |
| `/api/sessions/lobby/status` | GET | Check lobby status |

### Agent Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/sessions/lobby/queue` | GET | Get waiting customers |
| `/api/sessions/start-call` | POST | Agent starts call |
| `/api/sessions/:sessionId` | GET | Get session details |
| `/api/sessions/end-call` | POST | Agent ends call |
| `/api/calls/generate-auth-token` | POST | Generate HMS token |

### Webhook Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/calls/webhooks` | POST | Receive 100ms events |

---

## ✅ Flow Checklist

### Customer Side

- [ ] Customer enters name
- [ ] App creates session
- [ ] Customer receives sessionId, roomCode, token
- [ ] Customer enters lobby
- [ ] App polls lobby status
- [ ] Status changes to ACTIVE
- [ ] Customer joins video room
- [ ] Video call active
- [ ] Customer leaves when call ends

### Agent Side

- [ ] Agent views queue
- [ ] Agent sees waiting customers
- [ ] Agent clicks "Start Call"
- [ ] Backend creates agent token
- [ ] Agent joins video room
- [ ] Video call active
- [ ] Agent ends call
- [ ] Transcription uploaded
- [ ] Session marked as ENDED

### Backend Side

- [ ] Session created in Firebase
- [ ] 100ms room created
- [ ] Tokens generated
- [ ] Session status updated
- [ ] Webhooks received
- [ ] Recordings stored in GCS
- [ ] Transcripts stored in GCS
- [ ] AI summary generated
- [ ] Firebase updated with metadata

---

## 📚 Related Documentation

- [100ms Setup Guide](./100MS_SETUP_GUIDE.md)
- [Web Frontend Config](./WEB_FRONTEND_ENV_CONFIG.md)
- [Backend CORS Config](./BACKEND_CORS_CONFIG.md)
- [App Frontend Config](./APP_FRONTEND_CONFIG.md)
- [Agent Join Flow](./AGENT_JOIN_FLOW.md)

---

**Last Updated**: January 2025



