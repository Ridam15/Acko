import * as admin from 'firebase-admin';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { CallSession, CallSessionUpdate, CallSessionStatus } from '../types/callSession.types';
import config from '../config';
import logger from '../utils/logger';

// Initialize Firebase Admin if not already initialized
// if (!admin.apps.length) {
//   admin.initializeApp({
//     credential: admin.credential.cert(config.firebase.credentialsPath),
//     projectId: config.firebase.client.projectId
//   });
// }
if (!admin.apps.length) {
  admin.initializeApp();
}

export const db: Firestore = admin.firestore();

// Collection name for call sessions
const CALL_SESSIONS_COLLECTION = 'callSessions';

/**
 * Creates a new call session document in Firestore
 * @param sessionId The session ID to use as document ID
 * @param roomId The HMS room ID
 * @param sessionData Optional session data to use instead of defaults
 * @returns Promise<void>
 */
export async function createCallSession(sessionId: string, roomId: string, sessionData?: Partial<CallSession>): Promise<void> {
  try {
    logger.info(`Creating call session in Firestore: ${sessionId}`);
    
    // Check if session already exists
    const existingDoc = await db.collection(CALL_SESSIONS_COLLECTION).doc(sessionId).get();
    if (existingDoc.exists) {
      logger.info(`Call session ${sessionId} already exists in Firestore, skipping creation`);
      return;
    }
    
    const defaultSessionData: Omit<CallSession, 'id'> = {
      roomId,
      roomCode: roomId, // Use roomId as roomCode for now
      roomName: `Room ${roomId}`,
      status: CallSessionStatus.LOBBY,
      customerName: 'Unknown Customer', // Default value
      participants: [],
      lobby: {
        maxWaitTimeMinutes: 30
      },
      call: {},
      recording: {
        enabled: false
      },
      transcription: {
        enabled: false,
        realTimeEnabled: false
      },
      summary: {},
      metadata: {},
      createdAt: Timestamp.now().toDate(),
      updatedAt: Timestamp.now().toDate()
    };

    // Merge with provided session data if available
    const finalSessionData = sessionData ? { ...defaultSessionData, ...sessionData } : defaultSessionData;

    // Remove undefined values to prevent Firestore errors
    const cleanSessionData = JSON.parse(JSON.stringify(finalSessionData, (key, value) => {
      return value === undefined ? null : value;
    }));

    await db.collection(CALL_SESSIONS_COLLECTION).doc(sessionId).set(cleanSessionData);
    
    logger.info(`Successfully created call session: ${sessionId}`);
  } catch (error) {
    logger.error(`Failed to create call session ${sessionId}:`);
    logger.error(error);
    throw error;
  }
}

/**
 * Updates a call session document with new data
 * @param sessionId The session ID (document ID)
 * @param data Partial data to update
 * @returns Promise<void>
 */
export async function updateCallData(sessionId: string, data: CallSessionUpdate): Promise<void> {
  try {
    logger.info(`Updating call session in Firestore: ${sessionId}`);
    logger.info(`Update data: ${JSON.stringify(data)}`);
    
    // Remove undefined values to prevent Firestore errors
    const cleanData = JSON.parse(JSON.stringify(data, (key, value) => {
      return value === undefined ? null : value;
    }));
    
    // Handle metadata updates - merge with existing metadata if it exists
    if (cleanData.metadata && typeof cleanData.metadata === 'object') {
      const existingDoc = await db.collection(CALL_SESSIONS_COLLECTION).doc(sessionId).get();
      if (existingDoc.exists) {
        const existingData = existingDoc.data();
        if (existingData?.metadata) {
          cleanData.metadata = { ...existingData.metadata, ...cleanData.metadata };
        }
      }
    }
    
    await db.collection(CALL_SESSIONS_COLLECTION).doc(sessionId).update(cleanData);
    
    logger.info(`Successfully updated call session: ${sessionId}`);
  } catch (error) {
    logger.error(`Failed to update call session ${sessionId}:`);
    logger.error(error);
    throw error;
  }
}

/**
 * Retrieves a call session document from Firestore
 * @param sessionId The session ID (document ID)
 * @returns Promise<CallSession | null>
 */
export async function getCallSession(sessionId: string): Promise<CallSession | null> {
  try {
    logger.info(`Retrieving call session from Firestore: ${sessionId}`);
    
    const doc = await db.collection(CALL_SESSIONS_COLLECTION).doc(sessionId).get();
    
    if (!doc.exists) {
      logger.warn(`Call session not found: ${sessionId}`);
      return null;
    }
    
    const data = doc.data();
    const callSession: CallSession = {
      id: doc.id,
      ...data
    } as CallSession;
    
    logger.info(`Successfully retrieved call session: ${sessionId}`);
    return callSession;
  } catch (error) {
    logger.error(`Failed to retrieve call session ${sessionId}:`);
    logger.error(error);
    throw error;
  }
}

/**
 * Updates the status of a call session to failed
 * @param sessionId The session ID
 * @param error The error that caused the failure
 * @returns Promise<void>
 */
export async function markCallSessionFailed(sessionId: string, error: string): Promise<void> {
  try {
    await updateCallData(sessionId, {
      status: CallSessionStatus.CANCELLED,
      // Could add an error field to the interface if needed
    });
    
    logger.error(`Marked call session as failed: ${sessionId} - ${error}`);
  } catch (updateError) {
    logger.error(`Failed to mark call session as failed ${sessionId}:`);
    logger.error(updateError);
  }
}

/**
 * Updates the summary for a call session and marks it as completed
 * @param sessionId The session ID
 * @param summaryText The AI-generated summary text
 * @returns Promise<void>
 */
export async function updateCallSummary(sessionId: string, summaryText: string): Promise<void> {
  try {
    logger.info(`Updating call summary for session: ${sessionId}`);
    
    await updateCallData(sessionId, {
      summary: {
        content: summaryText,
        generatedAt: Timestamp.now().toDate()
      },
      status: CallSessionStatus.ENDED
    });
    
    logger.info(`Successfully updated call summary: ${sessionId}`);
  } catch (error) {
    logger.error(`Failed to update call summary ${sessionId}:`);
    logger.error(error);
    throw error;
  }
}

/**
 * Updates participants in a call session
 * @param sessionId The session ID
 * @param participants Array of participants
 * @returns Promise<void>
 */
export async function updateCallParticipants(sessionId: string, participants: any[]): Promise<void> {
  try {
    logger.info(`Updating participants for session: ${sessionId}`);
    
    await updateCallData(sessionId, {
      participants: participants,
      updatedAt: Timestamp.now().toDate()
    });
    
    logger.info(`Successfully updated participants for session: ${sessionId}`);
  } catch (error) {
    logger.error(`Failed to update participants for session ${sessionId}:`);
    logger.error(error);
    throw error;
  }
}