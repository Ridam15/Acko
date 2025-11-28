import dotenv from 'dotenv';

dotenv.config();

if (!process.env.GCS_BUCKET_NAME) {
  throw new Error('GCS_BUCKET_NAME environment variable is required but not defined');
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error('GOOGLE_APPLICATION_CREDENTIALS environment variable is required but not defined');
}

if (!process.env.FIREBASE_APPLICATION_CREDENTIALS) {
  throw new Error('FIREBASE_APPLICATION_CREDENTIALS environment variable is required but not defined');
}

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
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  cors: {
    origins: parseCorsOrigins(),
  },
  hms: {
    accessKey: process.env.HMS_ACCESS_KEY,
    secret: process.env.HMS_SECRET,
    tokenEndpoint: process.env.HMS_TOKEN_ENDPOINT,
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
  },
  gcs: {
    bucketName: process.env.GCS_BUCKET_NAME,
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  },
  firebase: {
    credentialsPath: process.env.FIREBASE_APPLICATION_CREDENTIALS,
    // Firebase Client SDK Configuration
    client: {
      apiKey: process.env.FIREBASE_API_KEY,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN,
      projectId: process.env.FIREBASE_PROJECT_ID,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.FIREBASE_APP_ID,
      measurementId: process.env.FIREBASE_MEASUREMENT_ID,
    },
  },
};

export default config;