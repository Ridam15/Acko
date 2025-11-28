import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import logger from '../utils/logger';

// Use the environment variable for credentials
// const serviceAccountPath = process.env.FIREBASE_APPLICATION_CREDENTIALS!;

// if (!serviceAccountPath) {
//   throw new Error('FIREBASE_APPLICATION_CREDENTIALS environment variable is required but not defined');
// }

try {
  // Check if Firebase app is already initialized
  if (admin.apps.length === 0) {
    // Initialize Firebase Admin SDK
    // admin.initializeApp({
    //   credential: admin.credential.cert(serviceAccountPath),
    // });
    admin.initializeApp();
    logger.info('Firebase Admin SDK initialized successfully.');
  } else {
    logger.info('Firebase Admin SDK already initialized.');
  }
} catch (error) {
  logger.error({ error }, 'Failed to initialize Firebase Admin SDK');
  throw error;
}

export const firebaseAuth = getAuth();
export const firestoreDB = getFirestore();
