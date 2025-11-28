# Backend CORS Configuration Guide

This guide covers the **critical** CORS (Cross-Origin Resource Sharing) configuration for the Acko Backend API to allow frontend applications to make requests.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [CORS Configuration](#cors-configuration)
3. [Environment Variables](#environment-variables)
4. [Configuration Details](#configuration-details)
5. [Troubleshooting](#troubleshooting)
6. [Security Best Practices](#security-best-practices)

---

## 🎯 Overview

CORS allows web browsers to make requests to your backend API from different origins (domains, ports, protocols). Without proper CORS configuration, browsers will block API requests from frontend applications.

**Why CORS is Critical**:
- Web frontend runs on `http://localhost:5173` (Vite dev server)
- Backend runs on `http://localhost:3000`
- Different ports = different origins = CORS required

---

## ⚙️ CORS Configuration

### Current Implementation

**File**: `acko-poc-BE/src/server.ts`

```typescript
import cors from 'cors';

// Enable CORS for frontend communication
app.use(cors({
  origin: config.cors.origins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
```

**File**: `acko-poc-BE/src/config/index.ts`

```typescript
// Parse CORS origins from environment variable
const parseCorsOrigins = (): string[] => {
  const corsOrigins = process.env.CORS_ORIGINS;
  if (corsOrigins) {
    return corsOrigins.split(',').map(origin => origin.trim());
  }
  
  // Default origins for development
  return [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'https://144927879e48.ngrok-free.app',
  ];
};

const config = {
  // ... other config
  cors: {
    origins: parseCorsOrigins(),
  },
};
```

---

## 🔑 Environment Variables

### Required Configuration

Add to `.env` file in `acko-poc-BE/`:

```bash
# ============================================
# CORS Configuration (CRITICAL)
# ============================================

# Allowed origins (comma-separated)
# Include all frontend URLs that need to access the API
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://127.0.0.1:5174,https://your-production-domain.com,https://your-ngrok-url.ngrok-free.app
```

### Environment-Specific Examples

#### Development

```bash
# .env.development
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:3000
```

#### Staging

```bash
# .env.staging
CORS_ORIGINS=https://staging-frontend.acko.com,https://staging-admin.acko.com
```

#### Production

```bash
# .env.production
CORS_ORIGINS=https://app.acko.com,https://admin.acko.com
```

---

## 📝 Configuration Details

### CORS Options Explained

```typescript
app.use(cors({
  // Allowed origins (frontend URLs)
  origin: config.cors.origins,
  
  // Allow cookies/credentials in requests
  credentials: true,
  
  // Allowed HTTP methods
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  
  // Allowed request headers
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
```

### Option Breakdown

| Option | Value | Description |
|--------|-------|-------------|
| `origin` | Array of strings | List of allowed frontend URLs |
| `credentials` | `true` | Allows cookies/auth headers |
| `methods` | Array | HTTP methods allowed |
| `allowedHeaders` | Array | Request headers allowed |

### Wildcard Configuration (NOT Recommended for Production)

```typescript
// ⚠️ Allows ALL origins (security risk)
app.use(cors({
  origin: '*',
  credentials: false, // Must be false with wildcard
}));
```

**Why not recommended**: Allows any website to make requests to your API.

---

## 🔧 Adding New Origins

### Step 1: Update Environment Variable

```bash
# Add new origin to CORS_ORIGINS
CORS_ORIGINS=http://localhost:5173,https://new-frontend.com
```

### Step 2: Restart Backend

```bash
cd acko-poc-BE
npm run dev
```

### Step 3: Test

Open browser console on frontend and check for CORS errors.

---

## 🐛 Troubleshooting

### Issue: "CORS policy blocked"

**Error Message**:
```
Access to fetch at 'http://localhost:3000/api/...' from origin 'http://localhost:5173' 
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present.
```

**Solutions**:

1. **Check CORS_ORIGINS includes frontend URL**:
   ```bash
   # Verify frontend URL is in CORS_ORIGINS
   CORS_ORIGINS=http://localhost:5173,http://localhost:5174
   ```

2. **Check exact URL match**:
   ```bash
   # ✅ Correct
   CORS_ORIGINS=http://localhost:5173
   
   # ❌ Wrong (missing port)
   CORS_ORIGINS=http://localhost
   
   # ❌ Wrong (different protocol)
   CORS_ORIGINS=https://localhost:5173  # Frontend uses http
   ```

3. **Restart backend server**:
   ```bash
   # Stop server (Ctrl+C)
   npm run dev
   ```

4. **Check backend logs**:
   ```bash
   # Look for CORS-related errors
   # Verify config.cors.origins is populated
   ```

### Issue: "Credentials not allowed"

**Error Message**:
```
Access to fetch ... has been blocked by CORS policy: 
The value of the 'Access-Control-Allow-Credentials' header in the response is '' 
which must be 'true' when the request's credentials mode is 'include'.
```

**Solutions**:

1. **Ensure credentials: true**:
   ```typescript
   app.use(cors({
     origin: config.cors.origins,
     credentials: true, // ✅ Must be true
   }));
   ```

2. **Check frontend request**:
   ```javascript
   // Frontend must include credentials
   fetch(url, {
     credentials: 'include', // ✅ Required
     headers: {
       'Authorization': `Bearer ${token}`
     }
   });
   ```

### Issue: "Preflight request failed"

**Error Message**:
```
Access to fetch ... has been blocked by CORS policy: 
Response to preflight request doesn't pass access control check
```

**Solutions**:

1. **Check OPTIONS method is allowed**:
   ```typescript
   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // ✅ Include OPTIONS
   ```

2. **Check custom headers are allowed**:
   ```typescript
   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
   // Add any custom headers your frontend sends
   ```

3. **Verify preflight response**:
   ```typescript
   // Backend should respond to OPTIONS requests
   app.options('*', cors()); // Handle all OPTIONS requests
   ```

### Issue: CORS works locally but not in production

**Solutions**:

1. **Check production CORS_ORIGINS**:
   ```bash
   # Ensure production frontend URL is included
   CORS_ORIGINS=https://app.acko.com
   ```

2. **Verify environment variables in deployment**:
   - Check deployment platform (GCP, AWS, etc.)
   - Ensure `CORS_ORIGINS` is set correctly

3. **Check for trailing slashes**:
   ```bash
   # ✅ Correct
   CORS_ORIGINS=https://app.acko.com
   
   # ❌ Wrong (trailing slash)
   CORS_ORIGINS=https://app.acko.com/
   ```

---

## 🔒 Security Best Practices

### 1. Never Use Wildcard in Production

```typescript
// ❌ BAD - Allows any origin
origin: '*'

// ✅ GOOD - Specific origins only
origin: ['https://app.acko.com', 'https://admin.acko.com']
```

### 2. Use Environment Variables

```bash
# ✅ GOOD - Different origins per environment
# Development
CORS_ORIGINS=http://localhost:5173

# Production
CORS_ORIGINS=https://app.acko.com
```

### 3. Validate Origins

```typescript
// Optional: Add origin validation
const allowedOrigins = process.env.CORS_ORIGINS?.split(',') || [];
const isValidOrigin = (origin: string) => {
  return allowedOrigins.includes(origin);
};

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || isValidOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
```

### 4. Log CORS Violations

```typescript
app.use(cors({
  origin: config.cors.origins,
  credentials: true,
}));

// Log CORS violations
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !config.cors.origins.includes(origin)) {
    logger.warn('CORS violation attempt', { origin, path: req.path });
  }
  next();
});
```

---

## 📋 Common Frontend URLs

### Development

```bash
# Vite default ports
http://localhost:5173
http://localhost:5174
http://127.0.0.1:5173
http://127.0.0.1:5174

# Create React App
http://localhost:3000

# Next.js
http://localhost:3001
```

### Testing (ngrok)

```bash
# Add ngrok URLs when testing webhooks
https://abc123.ngrok-free.app
```

### Production

```bash
# Your production domains
https://app.acko.com
https://admin.acko.com
```

---

## ✅ Checklist

- [ ] `CORS_ORIGINS` environment variable configured
- [ ] All frontend URLs included in `CORS_ORIGINS`
- [ ] `credentials: true` set (if using auth)
- [ ] `OPTIONS` method included in allowed methods
- [ ] Custom headers added to `allowedHeaders`
- [ ] Development CORS tested
- [ ] Production CORS configured
- [ ] CORS violations logged (optional)
- [ ] Security review completed

---

## 🔍 Testing CORS

### Test with curl

```bash
# Test preflight request
curl -X OPTIONS http://localhost:3000/api/sessions/queue \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: Authorization" \
  -v

# Should return:
# Access-Control-Allow-Origin: http://localhost:5173
# Access-Control-Allow-Credentials: true
# Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
```

### Test in Browser Console

```javascript
// Test from frontend
fetch('http://localhost:3000/api/sessions/queue', {
  method: 'GET',
  credentials: 'include',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN'
  }
})
.then(res => res.json())
.then(data => console.log('CORS working!', data))
.catch(err => console.error('CORS error:', err));
```

---

## 📚 Additional Resources

- [MDN CORS Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [Express CORS Middleware](https://github.com/expressjs/cors)
- [CORS Security Best Practices](https://portswigger.net/web-security/cors)

---

**Last Updated**: January 2025



