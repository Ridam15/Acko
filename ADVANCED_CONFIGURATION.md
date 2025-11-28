# Advanced Configuration & Architecture Guide

This guide covers advanced features, complex architectural patterns, and backend service configurations that go beyond the basic setup.

---

## 📋 Table of Contents

1. [AI Summarization (Gemini)](#ai-summarization-gemini)
2. [Large File Handling (GCS)](#large-file-handling-gcs)
3. [Authentication Architecture](#authentication-architecture)
4. [Mobile Session Persistence](#mobile-session-persistence)
5. [Experimental Features](#experimental-features)
6. [Network Diagnostics](#network-diagnostics)

---

## 🤖 AI Summarization (Gemini)

The platform uses Google's Gemini AI to automatically summarize call transcripts.

### Configuration

**File**: `acko-poc-BE/src/services/summary.service.ts`

Required Environment Variable:
```bash
GEMINI_API_KEY=your_gemini_api_key
```

### How It Works

1. **Trigger**: Webhook receives `transcription.success` event from 100ms.
2. **Fetch**: Service downloads the transcript text from the presigned URL.
3. **Process**:
   - Uses model: `gemini-2.5-flash` (Hardcoded for speed/cost efficiency)
   - Uses a structured JSON prompt to extract:
     - Main Topic
     - Key Points
     - Decisions
     - Action Items
4. **Save**: summary is parsed and saved to Firebase under `sessions/{sessionId}/transcripts`.

### Prompt Structure

The prompt forces a JSON response:
```json
{
  "mainTopic": "...",
  "keyPoints": ["..."],
  "decisions": ["..."],
  "actionItems": ["..."],
  "summary": "..."
}
```

**Note**: If you need to change the prompt or model, you must modify `src/services/summary.service.ts` directly.

---

## 💾 Large File Handling (GCS)

For reliability, the backend implements a custom **Chunked Transfer Service** for moving large recordings from 100ms to Google Cloud Storage.

### Configuration

**File**: `acko-poc-BE/src/services/gcs-chunked.service.ts`

Required Environment Variables:
```bash
GCS_BUCKET_NAME=your_gcs_bucket_name
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json
```

### Architecture

Standard streaming often fails for large video files (1GB+) due to timeouts. The chunked service:

1. **Head Request**: Gets file size via `Content-Length`.
2. **Chunked Download**: Downloads file in **1MB chunks** using HTTP `Range` headers.
3. **Stream Upload**: Pipes chunks directly to GCS `createWriteStream`.
4. **Retry Logic**: Implements exponential backoff for failed chunks.

**Timeouts**:
- Chunk Download: 60 seconds
- Total Upload: 5 minutes

---

## 🔐 Authentication Architecture

The platform uses a **Hybrid Authentication** model combining Client-Side Firebase Auth with Server-Side verification.

### Flow

1. **Client Side** (`authService.js`):
   - User signs in with Firebase SDK (`signInWithEmailAndPassword`).
   - Firebase returns an **ID Token** (JWT).
   - Client caches token in `localStorage`.

2. **Server Side** (`authMiddleware.ts`):
   - Client sends ID Token in `Authorization` header.
   - Backend verifies token using `firebase-admin`.
   - Backend checks Custom Claims (roles).

3. **Profile Synchronization**:
   - On Signup: Client calls `/api/firebase/signup` to create a backend profile.
   - On Login: Client calls `/api/firebase/verify-token` to sync profile data.

### Key Files

- **Frontend**: `acko_agent_frontend/src/services/authService.js`
- **Backend**: `acko-poc-BE/src/middleware/authMiddleware.ts`

---

## 📱 Mobile Session Persistence

The React Native app uses a robust **Session Manager** to handle network interruptions and app restarts.

**File**: `100ms-React-Native/src/utils/SessionManager.js`

### Storage Strategy

1. **Primary**: `AsyncStorage` (Persists across app restarts).
2. **Fallback**: In-Memory Storage (If filesystem is inaccessible).

### Data Stored

- `meetingSessionData`: Complete session object (ID, Room Code).
- `meetingToken`: HMS Auth Token.
- `userData`: Customer name and details.

### Expiration Logic

- Sessions expire locally after **2 hours** by default.
- `isSessionValid()` checks both data integrity and expiration timestamp.

---

## 🧪 Experimental Features

### Virtual Backgrounds (Web)

**File**: `acko_agent_frontend/src/components/VirtualBackground.jsx`

**Status**: 🚧 **Placeholder / Experimental**

The UI for selecting backgrounds (Blur, Office, Nature) exists, but the actual integration with 100ms SDK's `setVirtualBackground` method is currently mocked/commented out in the codebase.

To enable:
1. Ensure `hms-video-store` dependency supports virtual background plugins.
2. Uncomment the logic in `applyBackground` function.
3. Configure necessary assets (blur models, background images).

---

## 🔍 Network Diagnostics

The web frontend includes a built-in diagnostic tool for troubleshooting connectivity.

**File**: `acko_agent_frontend/src/components/NetworkDiagnostic.jsx`

### Features

1. **Connectivity Test**: Pings configured API endpoints to check reachability.
2. **Health Check**: Calls `/healthcheck` endpoint to verify backend status.
3. **Custom URL Override**: Allows changing the API Base URL at runtime for testing (e.g., pointing to a local IP).

### Usage

1. Click the **"🔍 Network"** button in the bottom-right corner.
2. Click **"Test"** to run connectivity checks.
3. Use **"⚙️ URL"** to manually set a different backend URL.

---

**Last Updated**: January 2025
