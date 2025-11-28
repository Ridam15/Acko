# Acko Agent Frontend - Routing & Middleware Guide

## Overview

This guide explains the new routing and middleware system implemented in the Acko Agent Frontend to address URL management, session persistence, and proper navigation flow.

## 🎯 Problems Solved

1. **URL Management**: URLs now update correctly when agents start meetings (`/meeting/:sessionId`)
2. **Session Persistence**: Meeting sessions persist across page reloads using sessionStorage
3. **Authentication**: Proper auth flow with login/logout functionality
4. **Navigation**: Clean navigation between queue, meeting, and other pages
5. **End Call Sync**: Synchronized call termination for both agent and client

## 🏗️ Architecture

### Routing Structure

```
/ (root) → Redirects to /queue
/queue → Agent lobby queue (requires auth)
/meeting/:sessionId → Active meeting (requires auth + valid session)
/login → Agent login page
/join → Manual room join (requires auth)
```

### Middleware Components

#### 1. AuthGuard
- **Purpose**: Validates agent authentication
- **Location**: `src/components/AuthGuard.jsx`
- **Features**:
  - Checks localStorage for agent session
  - Validates session with backend API
  - Redirects to login if invalid/expired
  - Handles session expiration (24 hours)

#### 2. SessionGuard
- **Purpose**: Validates and manages meeting sessions
- **Location**: `src/components/SessionGuard.jsx`
- **Features**:
  - Fetches session data from backend
  - Validates session is in 'active' state
  - Auto-joins HMS room with agent token
  - Persists session data in sessionStorage
  - Handles page reload restoration
  - Redirects to queue if session invalid

### Session Persistence

#### localStorage (Agent Session)
```javascript
{
  agentName: "Agent Name",
  loginTime: "2024-01-01T00:00:00.000Z"
}
```

#### sessionStorage (Current Meeting)
```javascript
{
  id: "session-id",
  customerName: "Customer Name",
  status: "active",
  agentToken: "hms-token",
  // ... other session data
}
```

## 🔄 User Flows

### 1. Agent Login Flow
```
1. User visits any protected route
2. AuthGuard checks for agent session
3. If no session → Redirect to /login
4. User enters name → Store in localStorage
5. Redirect to /queue
```

### 2. Meeting Start Flow
```
1. Agent clicks "Start Call" in queue
2. Backend creates meeting session
3. Frontend navigates to /meeting/:sessionId
4. SessionGuard loads session data
5. Auto-joins HMS room
6. Conference component renders
```

### 3. Page Reload During Meeting
```
1. User reloads /meeting/:sessionId
2. SessionGuard checks sessionStorage
3. If session exists → Restore meeting
4. If session invalid → Redirect to /queue
5. Re-join HMS room if needed
```

### 4. End Call Flow
```
1. Agent clicks "End Call"
2. Backend API call to end session
3. Leave HMS room
4. Clear sessionStorage
5. Navigate to /queue
```

## 🛠️ Backend API Endpoints

### Agent Management
- `POST /api/agents/validate-session` - Validate agent session token
- `GET /api/agents/profile` - Get agent profile

### Session Management (Existing)
- `GET /api/sessions/:sessionId` - Get session details
- `POST /api/sessions/start-call` - Start call
- `POST /api/sessions/end-call` - End call

## 🎨 UI Components

### New Components
- `Login.jsx` - Agent authentication form
- `AuthGuard.jsx` - Authentication middleware
- `SessionGuard.jsx` - Session validation middleware

### Updated Components
- `App.jsx` - Router setup and status indicator
- `Conference.jsx` - URL-aware meeting component
- `LobbyQueue.jsx` - Navigation-based call starting

## 🔧 Configuration

### Environment Variables
No additional environment variables required. Uses existing backend API endpoints.

### Dependencies Added
- `react-router-dom` - Client-side routing

## 🧪 Testing

### Manual Testing Steps

1. **Login Flow**:
   - Visit `/queue` without login → Should redirect to `/login`
   - Enter agent name → Should redirect to `/queue`

2. **Meeting Flow**:
   - Start a call from queue → URL should update to `/meeting/:sessionId`
   - Reload page during meeting → Should stay on meeting page
   - End call → Should redirect to `/queue`

3. **Session Persistence**:
   - Start meeting → Reload page → Should restore meeting
   - Close browser → Reopen → Should redirect to login

### Error Handling

- **Invalid Session**: Redirects to login
- **Expired Session**: Redirects to login
- **Invalid Meeting**: Redirects to queue
- **Network Errors**: Graceful fallbacks with user feedback

## 🚀 Deployment Notes

1. Ensure backend server is running on `http://localhost:3000`
2. Frontend runs on `http://localhost:5173` (Vite default)
3. CORS is configured for both ports
4. No additional build steps required

## 🔮 Future Enhancements

1. **Role-based Access**: Different access levels for different agent types
2. **Session Timeout**: Automatic session expiration with warnings
3. **Multi-tab Support**: Handle multiple browser tabs gracefully
4. **Offline Support**: Basic offline functionality for active meetings
5. **Analytics**: Track navigation patterns and session metrics
