# 100ms Setup Guide - Templates, Secret Keys, and Webhooks

This comprehensive guide covers the complete setup of 100ms (HMS) for the Acko video calling platform, including template configuration, secret keys management, and webhook setup.

---

## 📋 Table of Contents

1. [100ms Dashboard Setup](#100ms-dashboard-setup)
2. [Secret Keys Configuration](#secret-keys-configuration)
3. [Template Configuration](#template-configuration)
4. [Webhook Configuration](#webhook-configuration)
5. [Backend Integration](#backend-integration)
6. [Testing & Verification](#testing--verification)

---

## 🎯 100ms Dashboard Setup

### Step 1: Create 100ms Account

1. Go to [100ms Dashboard](https://dashboard.100ms.live/)
2. Sign up or log in to your account
3. Create a new app/project for Acko

### Step 2: Get Access Credentials

1. Navigate to **Settings** → **Developer** → **Keys**
2. You'll find:
   - **Access Key**: Public identifier for your app
   - **App Secret**: Private key (keep secure!)

---

## 🔑 Secret Keys Configuration

### Backend Environment Variables

Add these to your `.env` file in `acko-poc-BE/`:

```bash
# 100ms (HMS) Configuration
HMS_ACCESS_KEY=your_access_key_here
HMS_SECRET=your_app_secret_here
HMS_TOKEN_ENDPOINT=https://api.100ms.live/v2/tokens
```

### Where These Are Used

**File**: `acko-poc-BE/src/config/index.ts`

```typescript
hms: {
  accessKey: process.env.HMS_ACCESS_KEY,
  secret: process.env.HMS_SECRET,
  tokenEndpoint: process.env.HMS_TOKEN_ENDPOINT,
}
```

**File**: `acko-poc-BE/src/services/hms.service.ts`

```typescript
const hmsSDK = new SDK(
  config.hms.accessKey,
  config.hms.secret
);
```

### Security Best Practices

1. **Never commit secrets to Git**
   - Add `.env` to `.gitignore`
   - Use environment variables in production
   - Use secret management services (AWS Secrets Manager, GCP Secret Manager)

2. **Rotate keys regularly**
   - Generate new keys from 100ms dashboard
   - Update environment variables
   - Test thoroughly before deploying

3. **Use different keys for environments**
   - Development: `HMS_ACCESS_KEY_DEV`
   - Staging: `HMS_ACCESS_KEY_STAGING`
   - Production: `HMS_ACCESS_KEY_PROD`

---

## 🎨 Template Configuration

### What is a Template?

A template in 100ms defines:
- **Roles**: Different user types (host, guest, viewer)
- **Permissions**: What each role can do (publish video, mute, etc.)
- **Settings**: Recording, transcription, screen sharing options

### Creating a Template

#### Option 1: Via 100ms Dashboard

1. Go to **Templates** in 100ms Dashboard
2. Click **Create Template**
3. Configure roles:
   - **Host** (Agent): Can control room, mute others, record
   - **Guest** (Customer): Can publish video/audio, view others
   - **Viewer**: Read-only access

4. Set permissions for each role:
   ```
   Host Role:
   ✅ Publish video
   ✅ Publish audio
   ✅ Mute/unmute others
   ✅ Remove participants
   ✅ Start/stop recording
   ✅ Start/stop transcription
   
   Guest Role:
   ✅ Publish video
   ✅ Publish audio
   ❌ Mute others
   ❌ Remove participants
   ❌ Start recording
   ```

5. Enable features:
   - ✅ Recording
   - ✅ Transcription
   - ✅ Screen sharing (optional)

6. Save template and note the **Template ID**

#### Option 2: Via Backend API

**File**: `acko-poc-BE/src/services/hms.service.ts`

```typescript
// Create room with template
const room = await createRoom({
  name: `Session-${sessionId}`,
  description: 'Acko customer support call',
  template_id: 'your_template_id_here', // From 100ms dashboard
  recording_info: {
    enabled: true
  }
});
```

### Template ID Configuration

**File**: `acko-poc-BE/src/services/session.service.ts`

When creating a session, specify the template:

```typescript
const room = await createRoom({
  name: `Acko-Session-${sessionId}`,
  template_id: process.env.HMS_TEMPLATE_ID || 'default_template_id',
  recording_info: {
    enabled: true
  }
});
```

**Environment Variable** (optional):

```bash
# Optional: Default template ID
HMS_TEMPLATE_ID=your_template_id_here
```

### Recommended Template Settings

#### For Customer Support Calls:

```json
{
  "name": "Acko Support Template",
  "roles": [
    {
      "name": "host",
      "permissions": {
        "publish": true,
        "subscribe": true,
        "mute": true,
        "unmute": true,
        "remove": true,
        "changeRole": true,
        "endRoom": true
      }
    },
    {
      "name": "guest",
      "permissions": {
        "publish": true,
        "subscribe": true,
        "mute": false,
        "unmute": false,
        "remove": false,
        "changeRole": false,
        "endRoom": false
      }
    }
  ],
  "recording": {
    "enabled": true,
    "autoStart": false
  },
  "transcription": {
    "enabled": true,
    "autoStart": false
  }
}
```

---

## 🔔 Webhook Configuration

### What Are Webhooks?

Webhooks are HTTP callbacks that 100ms sends to your backend when events occur:
- Recording completed
- Transcription ready
- Room ended
- Participant joined/left

### Setting Up Webhooks

#### Step 1: Create Webhook Endpoint

**File**: `acko-poc-BE/src/api/routes/call.routes.ts`

```typescript
router.post('/webhooks', hmsWebhookHandler);
```

**Endpoint**: `POST /api/calls/webhooks`

#### Step 2: Configure in 100ms Dashboard

1. Go to **Settings** → **Webhooks**
2. Click **Add Webhook**
3. Enter webhook URL:
   ```
   https://your-backend-domain.com/api/calls/webhooks
   ```
   For local testing with ngrok:
   ```
   https://your-ngrok-url.ngrok-free.app/api/calls/webhooks
   ```

4. Select events to subscribe:
   - ✅ `beam.recording.success` - Recording ready
   - ✅ `recording.success` - Recording completed
   - ✅ `transcription.success` - Transcript ready
   - ✅ `transcription.started.success` - Transcription started
   - ✅ `session.open` - Session opened
   - ✅ `peer.join` - Participant joined
   - ✅ `peer.leave` - Participant left
   - ✅ `room.end` - Room ended

5. Save webhook configuration

#### Step 3: Webhook Handler Implementation

**File**: `acko-poc-BE/src/api/controllers/call.controller.ts`

```typescript
export const hmsWebhookHandler = async (
  req: Request<{}, {}, HMSWebhookEvent>,
  res: Response,
  next: NextFunction
) => {
  const webhookEvent = req.body;
  
  // Route to appropriate handler based on event type
  const eventHandlers: Record<string, (data: any) => Promise<void> | void> = {
    'beam.recording.success': handleRecordingSuccess,
    'recording.success': handleRecordingReady,
    'transcription.success': handleTranscriptionSuccess,
    'transcription.started.success': handleTranscriptionStarted,
    'session.open': handleSessionOpen,
    'peer.join': handlePeerJoin,
    'peer.leave': handlePeerLeave,
    'room.end': handleRoomEnd,
  };
  
  const handler = eventHandlers[webhookEvent.type];
  if (handler) {
    await handler(webhookEvent.data);
  }
  
  res.json({ success: true, message: 'Webhook received' });
};
```

### Webhook Event Types

#### 1. Recording Events

**Event**: `beam.recording.success` or `recording.success`

**Payload**:
```json
{
  "type": "beam.recording.success",
  "id": "webhook_event_123",
  "timestamp": "2025-01-21T19:30:00.000Z",
  "data": {
    "room_id": "68d05320252d7b52c526f900",
    "session_id": "session_123456",
    "recording_presigned_url": "https://hms-recordings.s3.amazonaws.com/recording.mp4?..."
  }
}
```

**Handler**: Downloads recording and stores in Google Cloud Storage

#### 2. Transcription Events

**Event**: `transcription.success`

**Payload**:
```json
{
  "type": "transcription.success",
  "id": "webhook_event_456",
  "timestamp": "2025-01-21T19:35:00.000Z",
  "data": {
    "room_id": "68d05320252d7b52c526f900",
    "session_id": "session_123456",
    "transcript_txt_presigned_url": "https://hms-transcripts.s3.amazonaws.com/transcript.txt?..."
  }
}
```

**Handler**: Downloads transcript and generates AI summary

#### 3. Session Events

**Event**: `session.open`, `peer.join`, `peer.leave`, `room.end`

**Payload**:
```json
{
  "type": "peer.join",
  "data": {
    "room_id": "68d05320252d7b52c526f900",
    "peer_id": "peer_123",
    "user_id": "user_456",
    "role": "guest"
  }
}
```

### Webhook Security

#### Option 1: IP Whitelisting (Recommended)

In 100ms Dashboard → Webhooks → Security:
- Add your backend server IP addresses
- 100ms will only send webhooks from whitelisted IPs

#### Option 2: Signature Verification

100ms can sign webhooks with a secret. Verify signature:

```typescript
import crypto from 'crypto';

function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}
```

### Testing Webhooks Locally

#### Using ngrok:

1. Install ngrok:
   ```bash
   npm install -g ngrok
   ```

2. Start your backend:
   ```bash
   cd acko-poc-BE
   npm run dev
   ```

3. Expose local server:
   ```bash
   ngrok http 3000
   ```

4. Copy ngrok URL (e.g., `https://abc123.ngrok-free.app`)

5. Configure webhook in 100ms:
   ```
   https://abc123.ngrok-free.app/api/calls/webhooks
   ```

6. Test by triggering an event (start/stop recording)

---

## 🔧 Backend Integration

### Room Creation

**File**: `acko-poc-BE/src/services/session.service.ts`

```typescript
// Create HMS room when session starts
const room = await createRoom({
  name: `Acko-Session-${sessionId}`,
  description: `Customer support call - ${customerName}`,
  template_id: process.env.HMS_TEMPLATE_ID,
  recording_info: {
    enabled: true
  }
});

// Store room ID in session
session.roomId = room.id;
session.roomCode = room.room_code;
```

### Token Generation

**File**: `acko-poc-BE/src/services/hms.service.ts`

```typescript
// Generate token for agent (host role)
const agentToken = await generateAuthToken({
  userId: `agent-${sessionId}`,
  roomId: session.roomId,
  role: 'host'
});

// Generate token for customer (guest role)
const customerToken = await generateAuthToken({
  userId: `customer-${sessionId}`,
  roomId: session.roomId,
  role: 'guest'
});
```

### Starting Recording/Transcription

```typescript
// Start recording
await hmsSDK.recordings.start({
  roomId: session.roomId
});

// Start transcription
await hmsSDK.transcriptions.start({
  roomId: session.roomId
});
```

---

## ✅ Testing & Verification

### 1. Test Secret Keys

```bash
cd acko-poc-BE
npm run dev
```

Check logs for:
```
✅ HMS SDK initialized successfully
```

### 2. Test Room Creation

```bash
# Use Swagger UI
http://localhost:3000/api-docs

# Or curl
curl -X POST http://localhost:3000/api/sessions/create \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"customerName": "Test Customer"}'
```

### 3. Test Token Generation

```bash
curl -X POST http://localhost:3000/api/calls/generate-auth-token \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "roomId": "YOUR_ROOM_ID",
    "role": "host"
  }'
```

### 4. Test Webhooks

1. Start a call
2. Start recording
3. Stop recording
4. Check backend logs for webhook events
5. Verify files in Google Cloud Storage

### 5. Verify Template

1. Create a room with template
2. Join as different roles
3. Verify permissions work correctly

---

## 📝 Checklist

- [ ] 100ms account created
- [ ] Access Key and Secret obtained
- [ ] Environment variables configured
- [ ] Template created and configured
- [ ] Webhook endpoint created
- [ ] Webhook URL configured in 100ms dashboard
- [ ] Webhook events subscribed
- [ ] Local testing with ngrok (if needed)
- [ ] Recording tested
- [ ] Transcription tested
- [ ] Webhook handlers tested
- [ ] Production webhook URL configured
- [ ] Security (IP whitelisting/signature) configured

---

## 🚨 Troubleshooting

### Issue: "HMS authentication failed"

**Solution**:
- Verify `HMS_ACCESS_KEY` and `HMS_SECRET` are correct
- Check keys haven't expired
- Ensure no extra spaces in environment variables

### Issue: "Template not found"

**Solution**:
- Verify template ID in 100ms dashboard
- Check `HMS_TEMPLATE_ID` environment variable
- Ensure template is active

### Issue: "Webhooks not received"

**Solution**:
- Verify webhook URL is accessible
- Check 100ms dashboard webhook status
- Verify events are subscribed
- Check backend logs for errors
- Test with ngrok for local development

### Issue: "Recording/Transcription not starting"

**Solution**:
- Verify template has recording/transcription enabled
- Check room creation includes `recording_info: { enabled: true }`
- Verify permissions for host role

---

## 📚 Additional Resources

- [100ms Documentation](https://www.100ms.live/docs)
- [100ms Server SDK](https://www.100ms.live/docs/server-side/v2/introduction/basics)
- [100ms Webhooks](https://www.100ms.live/docs/server-side/v2/features/webhooks)
- [100ms Templates](https://www.100ms.live/docs/concepts/v2/templates)

---

**Last Updated**: January 2025



