import { firestoreDB } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';
import logger from '../utils/logger';

// Type definitions for Firestore documents
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'agent' | 'customer';
  createdAt: Timestamp;
}

export interface FirestoreCallSession {
  sessionId: string;
  agentId: string;
  customerId: string;
  gcsVideoLink?: string;
  createdAt: Timestamp;
  status: 'processing' | 'completed' | 'failed';
}

/**
 * Retrieves a user document by their Firebase UID
 * @param uid - Firebase UID of the user
 * @returns User profile or null if not found
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const userDoc = await firestoreDB.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      logger.warn(`User with UID ${uid} not found in Firestore`);
      return null;
    }

    const userData = userDoc.data();
    return {
      uid: userDoc.id,
      name: userData?.name || '',
      email: userData?.email || '',
      role: userData?.role || 'customer',
      createdAt: userData?.createdAt || Timestamp.now()
    } as UserProfile;
  } catch (error) {
    logger.error({ error }, 'Error fetching user profile');
    throw new Error('Failed to fetch user profile');
  }
}

/**
 * Creates a new document in the callSessions collection
 * @param sessionId - HMS session ID
 * @param agentId - Firebase UID of the agent
 * @param customerId - Firebase UID of the customer
 * @returns Created call session document
 */
export async function createCallSession(
  sessionId: string, 
  agentId: string, 
  customerId: string
): Promise<FirestoreCallSession> {
  try {
    const sessionData = {
      sessionId,
      agentId,
      customerId,
      createdAt: Timestamp.now(),
      status: 'processing' as const
    };

    await firestoreDB.collection('callSessions').doc(sessionId).set(sessionData);
    
    logger.info(`Call session created: ${sessionId}`);
    
    return {
      sessionId,
      agentId,
      customerId,
      createdAt: sessionData.createdAt,
      status: 'processing'
    };
  } catch (error) {
    logger.error({ error }, 'Error creating call session');
    throw new Error('Failed to create call session');
  }
}

/**
 * Updates a session document with the GCS video link
 * @param sessionId - HMS session ID
 * @param gcsLink - URL to the video in Google Cloud Storage
 * @returns Updated call session document
 */
export async function updateCallSessionWithRecording(
  sessionId: string, 
  gcsLink: string
): Promise<FirestoreCallSession | null> {
  try {
    const sessionRef = firestoreDB.collection('callSessions').doc(sessionId);
    const sessionDoc = await sessionRef.get();
    
    if (!sessionDoc.exists) {
      logger.warn(`Call session ${sessionId} not found`);
      return null;
    }

    await sessionRef.update({
      gcsVideoLink: gcsLink,
      status: 'completed'
    });

    const updatedData = sessionDoc.data();
    return {
      sessionId,
      agentId: updatedData?.agentId || '',
      customerId: updatedData?.customerId || '',
      gcsVideoLink: gcsLink,
      createdAt: updatedData?.createdAt || Timestamp.now(),
      status: 'completed'
    };
  } catch (error) {
    logger.error({ error }, 'Error updating call session with recording');
    throw new Error('Failed to update call session with recording');
  }
}


/**
 * Retrieves a full call session document
 * @param sessionId - HMS session ID
 * @returns Call session document or null if not found
 */
export async function getCallSession(sessionId: string): Promise<FirestoreCallSession | null> {
  try {
    const sessionDoc = await firestoreDB.collection('callSessions').doc(sessionId).get();
    
    if (!sessionDoc.exists) {
      logger.warn(`Call session ${sessionId} not found`);
      return null;
    }

    const sessionData = sessionDoc.data();
    return {
      sessionId,
      agentId: sessionData?.agentId || '',
      customerId: sessionData?.customerId || '',
      gcsVideoLink: sessionData?.gcsVideoLink,
      createdAt: sessionData?.createdAt || Timestamp.now(),
      status: sessionData?.status || 'processing'
    };
  } catch (error) {
    logger.error({ error }, 'Error fetching call session');
    throw new Error('Failed to fetch call session');
  }
}

/**
 * Creates a new user profile in Firestore
 * @param uid - Firebase UID
 * @param name - User's name
 * @param email - User's email
 * @param role - User's role ('agent' or 'customer')
 * @returns Created user profile
 */
export async function createUserProfile(
  uid: string,
  name: string,
  email: string,
  role: 'agent' | 'customer'
): Promise<UserProfile> {
  try {
    const userData = {
      name,
      email,
      role,
      createdAt: Timestamp.now()
    };

    await firestoreDB.collection('users').doc(uid).set(userData);
    
    logger.info(`User profile created: ${uid} (${role})`);
    
    return {
      uid,
      name,
      email,
      role,
      createdAt: userData.createdAt
    };
  } catch (error) {
    logger.error({ error }, 'Error creating user profile');
    throw new Error('Failed to create user profile');
  }
}
