# ACKO HMS Video Calling Backend API

A comprehensive backend API for HMS (100ms) video calling platform integration with AI-powered features, Firebase data persistence, and Google Cloud Storage.

## 🚀 Features

- **HMS Room Management**: Create and update video rooms with custom configurations
- **JWT Authentication**: Generate secure tokens for HMS client SDKs
- **Webhook Processing**: Automated handling of HMS events (recordings, transcriptions)
- **AI-Powered Summarization**: Automatic call summaries using Google Gemini AI
- **Cloud Storage**: Automated media file storage in Google Cloud Storage
- **Firebase Integration**: Real-time data persistence and session tracking
- **Comprehensive Error Handling**: Structured error responses with detailed logging
- **OpenAPI Documentation**: Full Swagger/OpenAPI 3.0 specification

## 📚 API Documentation

**Interactive API Documentation**: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

The Swagger UI provides:
- ✅ Interactive endpoint testing
- ✅ Complete request/response schemas
- ✅ Authentication examples
- ✅ Validation rules and error responses
- ✅ Code examples for all endpoints

## 🛠️ Quick Start

### Prerequisites

- Node.js (v16+)
- npm or yarn
- Firebase Admin SDK credentials
- Google Cloud Storage credentials
- HMS (100ms) API credentials

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd acko-poc-BE

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your credentials

# Build the project
npm run build

# Start development server
npm run dev
```

### Environment Variables

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# HMS (100ms) Configuration
HMS_ACCESS_KEY=your_hms_access_key
HMS_SECRET=your_hms_secret

# Firebase Configuration
FIREBASE_APPLICATION_CREDENTIALS=path/to/firebase-adminsdk.json

# Google Cloud Storage
GOOGLE_CLOUD_STORAGE_BUCKET=your-gcs-bucket
GOOGLE_APPLICATION_CREDENTIALS=path/to/gcs-credentials.json

# Google AI (Gemini) Configuration
GOOGLE_AI_API_KEY=your_google_ai_api_key
```

## 📋 API Endpoints

### 🏠 HMS Rooms

| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/calls/create-room` | Create new HMS room | ✅ | agent |
| PUT | `/api/calls/{roomId}` | Update existing room | ✅ | agent |

### 🔐 Authentication

| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/calls/generate-auth-token` | Generate JWT for client SDKs | ✅ | agent |

### 🔗 Webhooks

| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| POST | `/api/calls/webhooks` | HMS webhook events handler | ❌ | - |

### 📞 Call Sessions

| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/calls/{sessionId}/summary` | Get call session details | ✅ | - |
| PUT | `/api/calls/{sessionId}/summary` | Update session summary | ✅ | agent |

### 🔧 System

| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/` | API information | ❌ | - |
| GET | `/healthcheck` | Health status | ❌ | - |
| GET | `/api-docs` | Swagger documentation | ❌ | - |

## 🔒 Authentication

All protected endpoints require a Bearer token in the Authorization header:

```bash
Authorization: Bearer <your-jwt-token>
```

### Role-Based Access Control

- **No authentication**: Webhooks, health check, documentation
- **Any authenticated user**: Get call session summaries
- **Agent role required**: Room management, token generation, summary updates

## 💾 Data Flow

### Recording Processing
1. HMS sends `beam.recording.success` webhook
2. API downloads recording from HMS pre-signed URL
3. Recording uploaded to Google Cloud Storage
4. Firebase updated with recording metadata

### Transcription & AI Summary
1. HMS sends `transcription.success` webhook
2. API downloads transcript from HMS pre-signed URL
3. Transcript uploaded to Google Cloud Storage
4. Google Gemini AI generates call summary
5. Firebase updated with transcript and summary

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   HMS Platform  │    │   Your API      │    │   Client Apps   │
│                 │    │                 │    │                 │
│ • Video Rooms   │◄──►│ • Authentication│◄──►│ • Web/Mobile    │
│ • Recordings    │    │ • Webhooks      │    │ • React/Native  │
│ • Transcripts   │    │ • AI Summary    │    │ • HMS SDKs      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐    ┌─────────────────┐
                    │   Firebase      │    │ Google Cloud    │
                    │                 │    │                 │
                    │ • Session Data  │    │ • File Storage  │
                    │ • Summaries     │    │ • AI Services   │
                    │ • Metadata      │    │ • Credentials   │
                    └─────────────────┘    └─────────────────┘
```

## 🚨 Error Handling

All API responses follow a consistent error format:

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* response data */ }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "message": "Descriptive error message",
    "type": "ValidationError|NotFoundError|AuthenticationError|...",
    "details": { /* additional context */ }
  },
  "timestamp": "2025-09-21T18:09:41.520Z",
  "path": "/api/endpoint",
  "method": "HTTP_METHOD"
}
```

### Error Types
- **ValidationError**: Invalid input data
- **NotFoundError**: Resource not found
- **AuthenticationError**: Invalid or missing authentication
- **AuthorizationError**: Insufficient permissions
- **ExternalServiceError**: Third-party service failures
- **InternalServerError**: Unexpected server errors

## 📊 Monitoring & Logging

- **Structured Logging**: JSON-formatted logs with context
- **Request Tracking**: Unique request IDs for debugging
- **Error Aggregation**: Detailed error stack traces
- **Performance Metrics**: Response times and status codes

## 🧪 Testing

### Manual Testing with curl

```bash
# Health check
curl http://localhost:3000/healthcheck

# Create room (requires auth)
curl -X POST http://localhost:3000/api/calls/create-room \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Room"}'

# Generate auth token
curl -X POST http://localhost:3000/api/calls/generate-auth-token \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "roomId": "room456", 
    "role": "participant"
  }'
```

### Testing with Swagger UI

1. Open [http://localhost:3000/api-docs](http://localhost:3000/api-docs)
2. Click "Authorize" and enter Bearer token
3. Expand any endpoint and click "Try it out"
4. Fill in parameters and click "Execute"

## 🔧 Development

### Build Commands

```bash
npm run build     # TypeScript compilation
npm run dev       # Development with hot reload
npm start         # Production server
```

### Project Structure

```
src/
├── api/
│   ├── controllers/    # Request handlers
│   └── routes/        # Route definitions with Swagger docs
├── config/            # Configuration and Swagger setup
├── middleware/        # Auth, error handling, validation
├── services/          # Business logic (HMS, Firebase, AI)
├── types/            # TypeScript interfaces
├── utils/            # Utilities and helpers
└── server.ts         # Express app setup
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Update documentation (including Swagger annotations)
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)
- **Health Check**: [http://localhost:3000/healthcheck](http://localhost:3000/healthcheck)
- **Issues**: Create an issue in the repository
- **Email**: dev@acko.com

---

**Built with ❤️ by the ACKO Development Team**