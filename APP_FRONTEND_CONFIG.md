# App Frontend Configuration Guide - Prebuilt UI & Network Setup

This guide covers the **critical** configuration for the React Native mobile app, including the 100ms Prebuilt UI component and network configuration for Android.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Prebuilt UI Configuration](#prebuilt-ui-configuration)
3. [Network Configuration](#network-configuration)
4. [Environment Variables](#environment-variables)
5. [HMS Configuration](#hms-configuration)
6. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

The React Native app uses:
- **100ms Prebuilt UI** (`@100mslive/react-native-room-kit`) - Ready-made video call interface
- **Network Security Config** - Android-specific network permissions
- **Environment Variables** - API endpoint configuration

**Why This is Critical**:
- Android blocks HTTP (cleartext) traffic by default
- Network security config must allow backend API access
- Prebuilt UI needs proper token and room code configuration

---

## 🎨 Prebuilt UI Configuration

### What is Prebuilt UI?

The 100ms Prebuilt UI is a ready-made video calling interface that handles:
- Video/audio rendering
- Participant management
- Controls (mute, video toggle, etc.)
- Screen sharing
- Chat (if enabled)

### Installation

**File**: `100ms-React-Native/package.json`

```json
{
  "dependencies": {
    "@100mslive/react-native-room-kit": "^1.0.0",
    "@100mslive/react-native-hms": "^1.0.0"
  }
}
```

### Basic Usage

**File**: `100ms-React-Native/src/screens/MeetingScreen.js`

```javascript
import { HMSPrebuilt } from '@100mslive/react-native-room-kit';

<HMSPrebuilt
  token={customerToken}           // Auth token from backend
  roomCode={roomCode}             // Room code (if no token)
  options={{ 
    userName,                     // Display name
    captureNetworkQualityInPreview: false,
    endpoint: undefined,          // Let HMS SDK choose endpoint
  }}
  onLeave={() => {
    // Handle user leaving
    handleRoomLeave();
  }}
  onError={(error) => {
    // Handle connection errors
    handleConnectionError(error);
  }}
  onJoin={(data) => {
    // Handle successful join
    console.log('Joined room:', data);
  }}
/>
```

### Prebuilt UI Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `token` | `string` | ✅ Yes* | Auth token from backend |
| `roomCode` | `string` | ✅ Yes* | Room code (alternative to token) |
| `options` | `object` | ❌ No | Configuration options |
| `onLeave` | `function` | ❌ No | Callback when user leaves |
| `onError` | `function` | ❌ No | Error handler |
| `onJoin` | `function` | ❌ No | Success callback |

*Either `token` OR `roomCode` is required.

### Prebuilt UI Options

```javascript
options={{
  // User display name
  userName: 'Customer Name',
  
  // Network quality monitoring
  captureNetworkQualityInPreview: false,
  
  // Custom endpoint (optional)
  endpoint: undefined, // Let HMS SDK choose
  
  // Additional HMS SDK options
  // See 100ms documentation for full list
}}
```

### Token vs Room Code

**Using Token (Recommended)**:
```javascript
<HMSPrebuilt
  token={customerToken}  // From backend API
  options={{ userName }}
/>
```

**Using Room Code**:
```javascript
<HMSPrebuilt
  roomCode={roomCode}    // From backend API
  options={{ userName }}
/>
```

**Best Practice**: Use token for production, room code for testing.

---

## 🌐 Network Configuration

### Android Network Security Config

**File**: `100ms-React-Native/android/app/src/main/res/xml/network_security_config.xml`

This file is **CRITICAL** for Android to allow HTTP connections to your backend.

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Allow cleartext traffic to local development servers -->
    <domain-config cleartextTrafficPermitted="true">
        <!-- Production/Staging Backend -->
        <domain includeSubdomains="false">hello-acko-281319555566.asia-south1.run.app</domain>
        
        <!-- ngrok URLs (for testing) -->
        <domain includeSubdomains="false">c0f5c273b3cd.ngrok-free.app</domain>
        <domain includeSubdomains="false">144927879e48.ngrok-free.app</domain>
        
        <!-- Local Network IPs (for development) -->
        <domain includeSubdomains="false">localhost</domain>
        <domain includeSubdomains="false">10.0.2.2</domain>  <!-- Android Emulator -->
        <domain includeSubdomains="false">10.0.3.2</domain>  <!-- Genymotion -->
        <domain includeSubdomains="false">192.168.1.100</domain>  <!-- Your local IP -->
        <domain includeSubdomains="false">10.173.150.216</domain>
        <domain includeSubdomains="false">134.231.216.251</domain>
    </domain-config>
    
    <!-- Allow HTTPS traffic to 100ms domains -->
    <domain-config cleartextTrafficPermitted="false">
        <domain includeSubdomains="true">100ms.live</domain>
        <domain includeSubdomains="true">prod-init.100ms.live</domain>
        <domain includeSubdomains="true">api.100ms.live</domain>
        <domain includeSubdomains="true">init.100ms.live</domain>
    </domain-config>
</network-security-config>
```

### AndroidManifest.xml Reference

**File**: `100ms-React-Native/android/app/src/main/AndroidManifest.xml`

Ensure network security config is referenced:

```xml
<application
    android:networkSecurityConfig="@xml/network_security_config"
    ...>
    ...
</application>
```

### Adding New Backend URLs

When adding a new backend URL:

1. **Add to network_security_config.xml**:
   ```xml
   <domain includeSubdomains="false">your-new-backend.com</domain>
   ```

2. **Rebuild Android app**:
   ```bash
   cd 100ms-React-Native
   npx react-native run-android
   ```

### Common IP Addresses

| IP Address | Description |
|------------|-------------|
| `10.0.2.2` | Android Emulator → Host machine |
| `10.0.3.2` | Genymotion Emulator → Host machine |
| `localhost` | Local development |
| `192.168.x.x` | Local network IP (find with `ipconfig` or `ifconfig`) |

---

## 🔑 Environment Variables

### Setup

**File**: `100ms-React-Native/.env`

```bash
# API Configuration
API_BASE_URL=https://hello-acko-281319555566.asia-south1.run.app
API_HOST=hello-acko-281319555566.asia-south1.run.app
API_PORT=443
```

### Usage in Code

**File**: `100ms-React-Native/src/config/api.js`

```javascript
import { API_BASE_URL } from '@env';

const API_CONFIG = {
  BASE_URL: API_BASE_URL || 'https://hello-acko-281319555566.asia-south1.run.app',
  // ... other config
};
```

### Babel Configuration

**File**: `100ms-React-Native/babel.config.js`

```javascript
module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    ['module:react-native-dotenv', {
      moduleName: '@env',
      path: '.env',
    }],
  ],
};
```

### Package Dependency

**File**: `100ms-React-Native/package.json`

```json
{
  "dependencies": {
    "react-native-dotenv": "^3.0.0"
  }
}
```

---

## ⚙️ HMS Configuration

### HMS Config File

**File**: `100ms-React-Native/src/config/hms.js`

```javascript
export const HMS_CONFIG = {
  defaultConfig: {
    debugMode: __DEV__,
    logLevel: __DEV__ ? 'verbose' : 'error',
    enableAGC: true,                    // Automatic Gain Control
    enableNoiseSuppression: true,
    enableEchoCancellation: true,
    audioSampleRate: 48000,
    videoResolution: {
      width: 1280,
      height: 720
    },
    videoFrameRate: 30,
    enableHardwareAcceleration: true,
  },
  networkConfig: {
    connectionTimeout: 30000,           // 30 seconds
    maxRetryAttempts: 3,
    retryDelay: 2000,                  // 2 seconds
  },
  errorHandling: {
    enableAutoRecovery: true,
    maxRecoveryAttempts: 3,
    recoveryDelay: 5000,               // 5 seconds
  }
};
```

### Network Configuration

The HMS SDK handles network connectivity automatically, but you can configure:

```javascript
networkConfig: {
  connectionTimeout: 30000,    // Max time to connect
  maxRetryAttempts: 3,         // Retry on failure
  retryDelay: 2000,            // Delay between retries
}
```

---

## 🐛 Troubleshooting

### Issue: "Network request failed" or "Unable to resolve host"

**Symptoms**:
- App can't connect to backend API
- CORS errors in logs

**Solutions**:

1. **Check network_security_config.xml**:
   ```xml
   <!-- Ensure backend domain is listed -->
   <domain includeSubdomains="false">your-backend.com</domain>
   ```

2. **Check API_BASE_URL**:
   ```bash
   # Verify .env file has correct URL
   API_BASE_URL=https://your-backend.com
   ```

3. **Check device/emulator network**:
   ```bash
   # For emulator, use 10.0.2.2
   # For physical device, use your computer's local IP
   ```

4. **Rebuild app**:
   ```bash
   cd 100ms-React-Native
   npx react-native run-android
   ```

### Issue: "HMS connection failed"

**Symptoms**:
- Prebuilt UI shows connection error
- Can't join video room

**Solutions**:

1. **Check token/room code**:
   ```javascript
   console.log('Token:', customerToken);
   console.log('Room Code:', roomCode);
   // Ensure at least one is provided
   ```

2. **Check HMS domains in network_security_config.xml**:
   ```xml
   <domain includeSubdomains="true">100ms.live</domain>
   <domain includeSubdomains="true">prod-init.100ms.live</domain>
   ```

3. **Check permissions**:
   ```javascript
   // Camera and microphone permissions required
   await PermissionsAndroid.requestMultiple([
     PermissionsAndroid.PERMISSIONS.CAMERA,
     PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
   ]);
   ```

4. **Check network connectivity**:
   ```javascript
   // Test HMS connectivity
   import { testHMSConnectivity } from '../config/hms';
   const results = await testHMSConnectivity();
   console.log('HMS Connectivity:', results);
   ```

### Issue: "Cleartext traffic not permitted"

**Error Message**:
```
java.net.UnknownServiceException: CLEARTEXT communication to your-backend.com not permitted
```

**Solutions**:

1. **Add domain to network_security_config.xml**:
   ```xml
   <domain-config cleartextTrafficPermitted="true">
       <domain includeSubdomains="false">your-backend.com</domain>
   </domain-config>
   ```

2. **Use HTTPS instead of HTTP**:
   ```bash
   # Change API_BASE_URL to HTTPS
   API_BASE_URL=https://your-backend.com
   ```

3. **Rebuild app**:
   ```bash
   npx react-native run-android
   ```

### Issue: Environment variables not loading

**Symptoms**:
- `API_BASE_URL` is undefined
- API calls fail

**Solutions**:

1. **Check babel.config.js**:
   ```javascript
   plugins: [
     ['module:react-native-dotenv', {
       moduleName: '@env',
       path: '.env',
     }],
   ],
   ```

2. **Clear Metro cache**:
   ```bash
   npx react-native start --reset-cache
   ```

3. **Restart Metro bundler**:
   ```bash
   # Stop (Ctrl+C)
   npx react-native start
   ```

4. **Rebuild app**:
   ```bash
   npx react-native run-android
   ```

### Issue: Prebuilt UI not rendering

**Symptoms**:
- Blank screen
- Component crashes

**Solutions**:

1. **Check required props**:
   ```javascript
   // Either token OR roomCode must be provided
   <HMSPrebuilt
     token={customerToken}  // ✅ Has value
     // OR
     roomCode={roomCode}   // ✅ Has value
   />
   ```

2. **Check error handler**:
   ```javascript
   <HMSPrebuilt
     onError={(error) => {
       console.error('HMS Error:', error);
       // Handle error
     }}
   />
   ```

3. **Check permissions**:
   ```javascript
   // Ensure camera/mic permissions granted
   const permissions = await requestPermissions();
   if (!permissions.camera || !permissions.audio) {
     // Show error
   }
   ```

---

## 📝 Quick Reference

### Required Files

| File | Purpose |
|------|---------|
| `network_security_config.xml` | Android network permissions |
| `.env` | Environment variables |
| `babel.config.js` | Babel config for env vars |
| `src/config/api.js` | API configuration |
| `src/config/hms.js` | HMS SDK configuration |

### Key Configuration Points

1. **Network Security Config**: Must include all backend domains
2. **Environment Variables**: Must be prefixed correctly
3. **HMS Domains**: Must allow 100ms.live domains
4. **Permissions**: Camera and microphone required
5. **Token/Room Code**: At least one must be provided to Prebuilt UI

---

## ✅ Checklist

- [ ] `network_security_config.xml` configured with backend URLs
- [ ] `AndroidManifest.xml` references network security config
- [ ] `.env` file created with `API_BASE_URL`
- [ ] `babel.config.js` configured for `react-native-dotenv`
- [ ] `react-native-dotenv` package installed
- [ ] HMS domains added to network security config
- [ ] Permissions requested (camera, microphone)
- [ ] Prebuilt UI props configured correctly
- [ ] Error handlers implemented
- [ ] Tested on physical device
- [ ] Tested on emulator

---

## 📚 Additional Resources

- [100ms React Native SDK](https://www.100ms.live/docs/react-native/v2/foundation/basics)
- [100ms Prebuilt UI](https://www.100ms.live/docs/react-native/v2/prebuilt/overview)
- [Android Network Security Config](https://developer.android.com/training/articles/security-config)
- [React Native Environment Variables](https://github.com/goatandsheep/react-native-dotenv)

---

**Last Updated**: January 2025



