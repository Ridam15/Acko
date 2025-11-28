# Agent Room Join Flow - Complete Documentation

This document explains the complete flow of how an agent joins a room, including all frontend files, API endpoints, and backend services involved.

## 📋 Overview

The agent join flow consists of several steps:
1. **Agent views queue** - Sees waiting customers
2. **Agent starts call** - Selects a session from queue
3. **Backend validates & generates token** - Creates session and HMS auth token
4. **Frontend navigates to meeting** - Routes to meeting page
5. **SessionGuard validates** - Ensures session is active
6. **HMS Room Join** - Agent joins 100ms video room
7. **Conference starts** - Video call interface renders

---

## 🔄 Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Agent Views Queue (LobbyQueue.jsx)                           │
│    - Fetches: GET /api/sessions/lobby/queue                      │
│    - Displays waiting customers                                 │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Agent Clicks "Start Call" (LobbyQueue.jsx)                   │
│    - Calls: POST /api/sessions/start-call                       │
│    - Payload: { sessionId, agentName }                          │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Backend: session.controller.ts                                │
│    └─ startCallHandler()                                         │
│       ├─ Validates request                                       │
│       ├─ Checks authentication (isAuthenticated)                 │
│       └─ Calls: session.service.ts → startCall()                │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Backend: session.service.ts                                   │
│    └─ startCall()                                                │
│       ├─ Validates session exists                                │
│       ├─ Checks session status = LOBBY                          │
│       ├─ Updates session status = ACTIVE                         │
│       ├─ Adds agent to participants                             │
│       ├─ Generates HMS auth token (host role)                   │
│       ├─ Updates Firestore                                       │
│       └─ Returns: { session, agentToken }                       │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5. Frontend: LobbyQueue.jsx (handleStartCall)                   │
│    ├─ Stores agentToken in sessionStorage                       │
│    └─ Navigates: /meeting/:sessionId                            │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 6. Frontend: App.jsx (Routing)                                  │
│    └─ Route: /meeting/:sessionId                                 │
│       └─ Renders: SessionGuard → Conference                      │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 7. Frontend: SessionGuard.jsx                                    │
│    └─ validateSession()                                          │
│       ├─ Checks sessionStorage for cached session               │
│       ├─ If not cached: GET /api/sessions/:sessionId             │
│       ├─ Validates session status = 'active'                     │
│       ├─ Retrieves agentToken from sessionStorage                │
│       └─ Calls: joinHMSRoom()                                   │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 8. Frontend: SessionGuard.jsx (joinHMSRoom)                     │
│    └─ hmsActions.join()                                          │
│       ├─ userName: session.agentName                            │
│       ├─ authToken: agentToken                                   │
│       └─ Joins 100ms HMS room                                   │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 9. Frontend: Conference.jsx                                      │
│    ├─ Renders video grid                                         │
│    ├─ Sets default state (mic/video OFF)                        │
│    ├─ Displays call controls                                     │
│    └─ Shows transcription UI                                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Frontend Files Involved

### 1. **LobbyQueue.jsx** (`acko_agent_frontend/src/components/LobbyQueue.jsx`)
   - **Purpose**: Displays waiting customers and allows agent to start calls
   - **Key Functions**:
     - `fetchLobbyQueue()` - Fetches queue: `GET /api/sessions/lobby/queue`
     - `handleStartCall()` - Starts call: `POST /api/sessions/start-call`
   - **Lines**: 115-152 (handleStartCall function)
   - **What it does**:
     ```javascript
     const response = await apiPost('/api/sessions/start-call', {
       sessionId: session.id,
       agentName: agentName.trim()
     });
     
     // Stores token and navigates
     sessionStorage.setItem(`agentToken_${session.id}`, data.data.agentToken);
     navigate(`/meeting/${session.id}`);
     ```

### 2. **SessionGuard.jsx** (`acko_agent_frontend/src/components/SessionGuard.jsx`)
   - **Purpose**: Validates session and handles HMS room joining
   - **Key Functions**:
     - `validateSession()` - Validates session exists and is active
     - `joinHMSRoom()` - Joins the 100ms HMS room
   - **Lines**: 
     - 22-156 (validateSession)
     - 159-195 (joinHMSRoom)
   - **What it does**:
     ```javascript
     // Fetches session details
     response = await apiGet(`/api/sessions/${sessionId}`);
     
     // Validates session is active
     if (session.status !== 'active') {
       throw new Error(`Session is not active`);
     }
     
     // Joins HMS room
     await hmsActions.join({
       userName: session.agentName || 'Agent',
       authToken: agentToken
     });
     ```

### 3. **App.jsx** (`acko_agent_frontend/src/App.jsx`)
   - **Purpose**: Sets up routing and navigation
   - **Key Route**: `/meeting/:sessionId`
   - **Lines**: 54-60
   - **What it does**:
     ```jsx
     <Route path="/meeting/:sessionId" element={
       <ProtectedRoute requiredRole="agent">
         <SessionGuard>
           <Conference />
         </SessionGuard>
       </ProtectedRoute>
     } />
     ```

### 4. **Conference.jsx** (`acko_agent_frontend/src/Conference.jsx`)
   - **Purpose**: Main meeting/conference UI component
   - **Key Functions**:
     - Sets default mic/video state (OFF)
     - Renders video grid
     - Manages call controls
   - **Lines**: 59-95 (default state setup)

### 5. **api.js** (`acko_agent_frontend/src/config/api.js`)
   - **Purpose**: API configuration and request helpers
   - **Key Functions**:
     - `apiGet()` - GET requests
     - `apiPost()` - POST requests
   - **What it does**: Handles authentication tokens, fallback URLs, retries

---

## 🔌 Backend API Endpoints

### 1. **GET /api/sessions/lobby/queue**
   - **Controller**: `session.controller.ts` → `getLobbyQueueHandler()`
   - **Service**: `session.service.ts` → `getLobbyQueue()`
   - **Purpose**: Returns list of sessions waiting for agent
   - **Authentication**: Required (agent role)
   - **Response**:
     ```json
     {
       "success": true,
       "data": {
         "queue": [...],
         "totalInQueue": 5
       }
     }
     ```

### 2. **POST /api/sessions/start-call**
   - **Route**: `/api/sessions/start-call`
   - **Controller**: `session.controller.ts` → `startCallHandler()` (Lines 32-127)
   - **Service**: `session.service.ts` → `startCall()` (Lines 306-440)
   - **Authentication**: Required (agent role via `isAuthenticated`, `isAuthorized(['agent'])`)
   - **Request Body**:
     ```json
     {
       "sessionId": "uuid-string",
       "agentName": "Agent Name"
     }
     ```
   - **Response**:
     ```json
     {
       "success": true,
       "message": "Call started successfully",
       "data": {
         "session": { ... },
         "agentToken": "hms-auth-token-string"
       }
     }
     ```
   - **What it does**:
     1. Validates session exists
     2. Checks session is in LOBBY status
     3. Updates session to ACTIVE
     4. Adds agent to participants
     5. Generates HMS auth token (host role)
     6. Updates Firestore
     7. Returns session and agentToken

### 3. **GET /api/sessions/:sessionId**
   - **Controller**: `session.controller.ts` → `getSessionHandler()` (Lines 204-258)
   - **Service**: `session.service.ts` → `getSession()`
   - **Purpose**: Gets session details for validation
   - **Response**:
     ```json
     {
       "success": true,
       "data": {
         "id": "session-id",
         "status": "active",
         "roomId": "hms-room-id",
         "agentName": "Agent Name",
         "participants": [...]
       }
     }
     ```

---

## 🔧 Backend Service Files

### 1. **session.service.ts** (`acko-poc-BE/src/services/session.service.ts`)

#### `startCall()` Function (Lines 306-440)
   - **Input**: `StartCallRequest { sessionId, agentName, agentEmail }`
   - **Process**:
     1. Validates inputs
     2. Gets session from `activeSessions` Map
     3. Validates session exists and is in LOBBY status
     4. Checks customer is waiting in lobby
     5. Clears any session timeout
     6. Updates session:
        - Status: `LOBBY` → `ACTIVE`
        - `agentName`: Sets agent name
        - `call.startedAt`: Sets start time
     7. Adds agent participant:
        ```typescript
        {
          id: `agent-${sessionId}`,
          name: agentName,
          email: agentEmail,
          role: ParticipantRole.AGENT,
          joinedAt: new Date(),
          isConnected: true
        }
        ```
     8. Generates HMS auth token:
        ```typescript
        await generateAuthToken({
          userId: `agent-${sessionId}`,
          roomId: session.roomId,
          role: 'host'
        })
        ```
     9. Updates Firestore
     10. Returns: `{ session, agentToken }`

#### `getSession()` Function
   - Retrieves session from `activeSessions` Map
   - Returns session object or null

#### `getLobbyQueue()` Function
   - Filters sessions with status = `LOBBY`
   - Returns array of waiting sessions

---

## 🔑 Key Backend Files

### 1. **session.controller.ts** (`acko-poc-BE/src/api/controllers/session.controller.ts`)
   - **startCallHandler()** (Lines 32-127): Main entry point for start-call API
   - **getSessionHandler()** (Lines 204-258): Gets session details
   - **getLobbyQueueHandler()** (Lines 305-355): Gets queue list

### 2. **session.routes.ts** (`acko-poc-BE/src/api/routes/session.routes.ts`)
   - **Route definitions**:
     - `POST /start-call` → `startCallHandler` (with auth middleware)
     - `GET /:sessionId` → `getSessionHandler`
     - `GET /lobby/queue` → `getLobbyQueueHandler` (with auth middleware)

### 3. **authMiddleware.ts** (`acko-poc-BE/src/middleware/authMiddleware.ts`)
   - `isAuthenticated`: Validates JWT token
   - `isAuthorized(['agent'])`: Ensures agent role

---

## 🔐 Authentication Flow

### Agent Authentication
1. Agent logs in → Gets JWT token
2. Token stored in localStorage/sessionStorage
3. Token sent in `Authorization: Bearer <token>` header
4. Backend validates token via `isAuthenticated` middleware
5. Agent info extracted from token → `req.user`

### Token Storage (Frontend)
- **Agent Token (HMS)**: Stored in `sessionStorage` as `agentToken_${sessionId}`
- **Session Data**: Stored in `sessionStorage` as `currentSession`
- **Auth Token (JWT)**: Managed by `AuthContext`

---

## 📝 Data Flow Summary

### Step-by-Step Data Flow:

1. **Queue Fetch**:
   ```
   LobbyQueue.jsx → GET /api/sessions/lobby/queue
   → Returns: { queue: [...] }
   ```

2. **Start Call**:
   ```
   LobbyQueue.jsx → POST /api/sessions/start-call
   → Body: { sessionId, agentName }
   → Returns: { session, agentToken }
   → Stores: sessionStorage.setItem(`agentToken_${sessionId}`, token)
   → Navigates: /meeting/:sessionId
   ```

3. **Session Validation**:
   ```
   SessionGuard.jsx → GET /api/sessions/:sessionId
   → Returns: { session: { id, status, roomId, ... } }
   → Retrieves: sessionStorage.getItem(`agentToken_${sessionId}`)
   → Validates: session.status === 'active'
   ```

4. **HMS Join**:
   ```
   SessionGuard.jsx → hmsActions.join({
     userName: session.agentName,
     authToken: agentToken
   })
   → Joins 100ms room
   ```

5. **Conference**:
   ```
   Conference.jsx → Receives currentSession prop
   → Renders video grid, controls, transcription
   → Sets default state (mic/video OFF)
   ```

---

## 🗂️ Session Storage Keys

- `agentToken_${sessionId}` - HMS auth token for the agent
- `currentSession` - Complete session data (JSON stringified)
- `activeMeeting` - Meeting state flag

---

## 🔄 State Management

### Backend State:
- **activeSessions**: Map storing all active sessions in memory
- **sessionTimeouts**: Map storing timeout handlers

### Frontend State:
- **React State**: Component-level state (loading, error, etc.)
- **SessionStorage**: Token and session data persistence
- **HMS Store**: 100ms SDK state (peers, connection, etc.)

---

## 🐛 Error Handling

### Frontend Error Handling:
1. **LobbyQueue.jsx**: Catches errors, shows error message, prevents navigation
2. **SessionGuard.jsx**: 
   - Session not found → Redirects to `/queue`
   - Invalid status → Redirects to `/queue`
   - HMS join fails → Shows error, redirects to `/queue`

### Backend Error Handling:
1. **Validation Errors**: 400 Bad Request
2. **Not Found**: 404 with error message
3. **Unauthorized**: 401 if no auth token
4. **Forbidden**: 403 if wrong role
5. **Business Logic**: Throws custom errors for invalid states

---

## 📊 Session Status Flow

```
CREATED → LOBBY → ACTIVE → ENDED
          ↑         ↑
       Customer  Agent joins
       joins     (start-call)
```

---

## 🔍 Key Dependencies

### Frontend:
- `@100mslive/react-sdk` - HMS video SDK
- `react-router-dom` - Routing
- `./config/api` - API helpers

### Backend:
- `express` - Web framework
- `@100mslive/server-sdk` - HMS server SDK
- `firebase-admin` - Firestore integration

---

## 📌 Important Notes

1. **Agent Token Generation**: Happens in backend `startCall()` service, not frontend
2. **Token Storage**: Agent token must be stored before navigation (in LobbyQueue)
3. **Session Validation**: SessionGuard validates session is active before joining HMS
4. **Default State**: Agent joins with mic/video OFF (configured in Conference.jsx)
5. **Authentication**: All agent endpoints require `isAuthenticated` + `isAuthorized(['agent'])`

---

## 🧪 Testing the Flow

1. **View Queue**: Visit `/queue` → Should see waiting sessions
2. **Start Call**: Click "Start Call" → Should navigate to `/meeting/:sessionId`
3. **Check SessionGuard**: Console should show "Session validated successfully"
4. **Check HMS Join**: Console should show "Successfully joined HMS room"
5. **Check Conference**: Should see video grid and controls

---

This completes the full agent join flow documentation!





