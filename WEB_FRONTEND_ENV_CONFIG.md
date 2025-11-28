# Web Frontend Environment Configuration Guide

This guide covers the **critical** environment variable configuration for the Acko Agent Frontend (web application).

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Required Environment Variables](#required-environment-variables)
3. [Environment File Setup](#environment-file-setup)
4. [Configuration Details](#configuration-details)
5. [Environment-Specific Configurations](#environment-specific-configurations)
6. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

The web frontend uses **Vite** as the build tool, which requires environment variables to be prefixed with `VITE_` to be accessible in the browser.

**Important**: Environment variables are embedded at build time, not runtime. You must rebuild after changing them.

---

## 🔑 Required Environment Variables

### Core Configuration

Create a `.env` file in `acko_agent_frontend/` directory:

```bash
# ============================================
# API Configuration (CRITICAL)
# ============================================

# Primary API Base URL
VITE_API_BASE_URL=https://hello-acko-281319555566.asia-south1.run.app

# Fallback API URLs (comma-separated)
# Used if primary URL fails
VITE_API_FALLBACK_URLS=http://localhost:3000,http://127.0.0.1:3000,http://10.106.13.216:3000,http://10.173.150.216:3000,http://192.168.0.101:3000

# ============================================
# Application Configuration
# ============================================

# Application Name
VITE_APP_NAME=Acko MVP

# Application Version
VITE_APP_VERSION=1.0.0

# ============================================
# Firebase Configuration (if using Firebase)
# ============================================

# Firebase API Key
VITE_FIREBASE_API_KEY=your_firebase_api_key

# Firebase Auth Domain
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com

# Firebase Project ID
VITE_FIREBASE_PROJECT_ID=your-project-id

# Firebase Storage Bucket
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com

# Firebase Messaging Sender ID
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789

# Firebase App ID
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef

# Firebase Measurement ID (optional)
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

---

## 📁 Environment File Setup

### Step 1: Create `.env` File

```bash
cd acko_agent_frontend
touch .env
```

### Step 2: Add Environment Variables

Copy the template above and fill in your values.

### Step 3: Create `.env.example` (for team)

```bash
cp .env .env.example
# Remove sensitive values from .env.example
```

### Step 4: Update `.gitignore`

Ensure `.env` is in `.gitignore`:

```gitignore
# Environment variables
.env
.env.local
.env.production
.env.development
```

---

## ⚙️ Configuration Details

### API Configuration

**File**: `acko_agent_frontend/src/config/api.js`

```javascript
const API_CONFIG = {
  // Base URL for API requests - using environment variable
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://hello-acko-281319555566.asia-south1.run.app',
  
  // Alternative URLs to try if primary fails
  FALLBACK_URLS: import.meta.env.VITE_API_FALLBACK_URLS 
    ? import.meta.env.VITE_API_FALLBACK_URLS.split(',').map(url => url.trim())
    : [
        'https://hello-acko-281319555566.asia-south1.run.app',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
      ],
  
  // Request timeout in milliseconds
  TIMEOUT: 10000,
  
  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000
};
```

### How It Works

1. **Primary URL**: First attempt uses `VITE_API_BASE_URL`
2. **Fallback URLs**: If primary fails, tries each fallback URL in order
3. **Automatic Retry**: Retries up to 3 times with 1 second delay

### Firebase Configuration (if used)

**File**: `acko_agent_frontend/src/config/firebase.js`

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};
```

---

## 🌍 Environment-Specific Configurations

### Development Environment

**File**: `.env.development`

```bash
# Development API Configuration
VITE_API_BASE_URL=http://localhost:3000
VITE_API_FALLBACK_URLS=http://localhost:3000,http://127.0.0.1:3000

# Development App Config
VITE_APP_NAME=Acko MVP (Dev)
VITE_APP_VERSION=1.0.0-dev
```

### Staging Environment

**File**: `.env.staging`

```bash
# Staging API Configuration
VITE_API_BASE_URL=https://staging-api.acko.com
VITE_API_FALLBACK_URLS=https://staging-api.acko.com

# Staging App Config
VITE_APP_NAME=Acko MVP (Staging)
VITE_APP_VERSION=1.0.0-staging
```

### Production Environment

**File**: `.env.production`

```bash
# Production API Configuration
VITE_API_BASE_URL=https://api.acko.com
VITE_API_FALLBACK_URLS=https://api.acko.com

# Production App Config
VITE_APP_NAME=Acko MVP
VITE_APP_VERSION=1.0.0
```

### Loading Environment Files

Vite automatically loads the correct file:
- `npm run dev` → `.env.development`
- `npm run build` → `.env.production`
- `npm run build -- --mode staging` → `.env.staging`

---

## 🚀 Usage in Code

### Accessing Environment Variables

```javascript
// In any component or file
const apiUrl = import.meta.env.VITE_API_BASE_URL;
const appName = import.meta.env.VITE_APP_NAME;

// Type checking (TypeScript)
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_FALLBACK_URLS: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_APP_VERSION: string;
}
```

### Example: API Configuration

```javascript
// src/config/api.js
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL,
  FALLBACK_URLS: import.meta.env.VITE_API_FALLBACK_URLS?.split(',') || [],
};
```

---

## 🔒 Security Best Practices

### 1. Never Commit `.env` Files

```gitignore
.env
.env.local
.env.*.local
```

### 2. Use `.env.example` for Documentation

```bash
# .env.example (safe to commit)
VITE_API_BASE_URL=https://api.example.com
VITE_API_FALLBACK_URLS=https://api.example.com
VITE_APP_NAME=App Name
VITE_APP_VERSION=1.0.0
```

### 3. Sensitive Data

**DO NOT** put sensitive data in `VITE_*` variables:
- ❌ API keys (use backend proxy)
- ❌ Secret keys
- ❌ Private tokens

**DO** put:
- ✅ Public API endpoints
- ✅ Feature flags
- ✅ App configuration

### 4. Production Secrets

For production, use:
- Environment variables in deployment platform
- CI/CD pipeline secrets
- Secret management services

---

## 🐛 Troubleshooting

### Issue: Environment variables not loading

**Symptoms**:
- `import.meta.env.VITE_API_BASE_URL` returns `undefined`
- API calls fail

**Solutions**:

1. **Check variable prefix**:
   ```bash
   # ✅ Correct
   VITE_API_BASE_URL=http://localhost:3000
   
   # ❌ Wrong (won't be exposed)
   API_BASE_URL=http://localhost:3000
   ```

2. **Restart dev server**:
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```

3. **Clear Vite cache**:
   ```bash
   rm -rf node_modules/.vite
   npm run dev
   ```

4. **Check file location**:
   - `.env` must be in `acko_agent_frontend/` root
   - Same level as `package.json`

### Issue: Fallback URLs not working

**Symptoms**:
- Primary URL fails
- Fallback URLs not tried

**Solutions**:

1. **Check format**:
   ```bash
   # ✅ Correct (comma-separated, no spaces around commas)
   VITE_API_FALLBACK_URLS=http://localhost:3000,http://127.0.0.1:3000
   
   # ❌ Wrong (spaces will break parsing)
   VITE_API_FALLBACK_URLS=http://localhost:3000, http://127.0.0.1:3000
   ```

2. **Verify API config**:
   ```javascript
   console.log('Fallback URLs:', API_CONFIG.FALLBACK_URLS);
   ```

### Issue: Different values in dev vs production

**Symptoms**:
- Development works, production doesn't
- Wrong API URL in production

**Solutions**:

1. **Check build command**:
   ```bash
   # Ensure production build uses .env.production
   npm run build
   ```

2. **Verify deployment environment**:
   - Check deployment platform environment variables
   - Ensure `.env.production` is used

3. **Build locally and test**:
   ```bash
   npm run build
   npm run preview  # Test production build
   ```

### Issue: CORS errors

**Symptoms**:
- Browser console shows CORS errors
- API calls blocked

**Solutions**:

1. **Check backend CORS configuration**:
   - See `BACKEND_CORS_CONFIG.md`
   - Ensure frontend URL is whitelisted

2. **Verify API URL**:
   ```bash
   # Ensure URL matches backend CORS origins
   VITE_API_BASE_URL=http://localhost:3000
   ```

---

## 📝 Quick Reference

### Required Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | ✅ Yes | `https://hello-acko-281319555566.asia-south1.run.app` | Primary API endpoint |
| `VITE_API_FALLBACK_URLS` | ⚠️ Recommended | `[]` | Comma-separated fallback URLs |
| `VITE_APP_NAME` | ❌ No | `Acko MVP` | Application name |
| `VITE_APP_VERSION` | ❌ No | `1.0.0` | Application version |

### File Structure

```
acko_agent_frontend/
├── .env                    # Local development (gitignored)
├── .env.example            # Template (committed)
├── .env.development        # Development config
├── .env.staging            # Staging config
├── .env.production         # Production config
└── src/
    └── config/
        ├── api.js          # Uses VITE_API_BASE_URL
        └── firebase.js     # Uses VITE_FIREBASE_*
```

---

## ✅ Checklist

- [ ] `.env` file created in `acko_agent_frontend/`
- [ ] `VITE_API_BASE_URL` configured
- [ ] `VITE_API_FALLBACK_URLS` configured (if needed)
- [ ] `.env` added to `.gitignore`
- [ ] `.env.example` created (without secrets)
- [ ] Environment-specific files created (`.env.development`, `.env.production`)
- [ ] Variables tested in development
- [ ] Production environment variables configured
- [ ] Build tested with production config

---

## 📚 Additional Resources

- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [Environment Configuration Documentation](./ENVIRONMENT_CONFIG.md)

---

**Last Updated**: January 2025



