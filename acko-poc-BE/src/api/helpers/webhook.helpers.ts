import logger from '../../utils/logger';
import { transferUrlToGcs } from '../../services/gcs-chunked.service';
import { 
  updateCallSessionWithRecording, 
  getCallSession 
} from '../../services/firestoreService';
import { generateSummaryFromTranscriptUrl } from '../../services/summary.service';

/**
 * Generates a unique filename with timestamp and random suffix to prevent collisions
 * @param roomId The room ID
 * @param sessionId The session ID
 * @param fileType The type of file (recording, transcript, etc.)
 * @param extension The file extension (mp4, txt, etc.)
 * @returns Unique filename path
 */
function generateUniqueFilename(roomId: string, sessionId: string, fileType: string, extension: string): string {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 15);
  return `${roomId}/${sessionId}/${fileType}_${timestamp}_${randomId}.${extension}`;
}

export async function handleRecordingSuccess(data: any): Promise<void> {
  const { room_id, session_id, recording_presigned_url } = data;
  
  logger.info(`Beam recording is ready for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}`);
  logger.info(`Recording URL: ${recording_presigned_url}`);
  
  if (!recording_presigned_url || !room_id) {
    logger.warn(`Missing required data for beam recording: room_id=${room_id}, session_id=${session_id}, recording_url=${recording_presigned_url}`);
    return;
  }

  // If session_id is not provided, try to find it by room_id
  let actualSessionId = session_id;
  if (!actualSessionId) {
    const sessionByRoom = await findSessionByRoomId(room_id);
    if (sessionByRoom) {
      actualSessionId = sessionByRoom.id;
      logger.info(`Found session by room ID: ${room_id} -> ${actualSessionId}`);
    } else {
      logger.warn(`No session found for room ID: ${room_id}`);
      return;
    }
  }

  const finalSessionId = await ensureCallSessionExists(actualSessionId, room_id, data);
  const destinationPath = generateUniqueFilename(room_id, actualSessionId, 'recording', 'mp4');
  
  try {
    await processFileTransfer(
      recording_presigned_url,
      destinationPath,
      finalSessionId, // Use the final session ID
      'recording',
      async (sessionId, path) => {
        // Update the existing Firebase service for backward compatibility
        const { updateCallData } = await import('../../services/firebase.service');
        await updateCallData(sessionId, { 
          recording: { 
            enabled: true, 
            recordingUrl: path, 
            status: 'ready' as const 
          } 
        });
        
        // Also update the new Firestore service if we have the session
        const session = await getCallSession(sessionId);
        if (session) {
          await updateCallSessionWithRecording(sessionId, path);
        }
      }
    );
  } catch (error) {
    logger.error(`Recording transfer invocation failed for session ID: ${actualSessionId}`);
    logger.error(error);
    await handleTransferError(actualSessionId, error, 'Recording transfer invocation failed');
  }
}

export async function handleTranscriptionSuccess(data: any): Promise<void> {
  const { room_id, session_id, transcript_txt_presigned_url } = data;
  
  logger.info(`Transcription is ready for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}`);
  logger.info(`Transcript URL: ${transcript_txt_presigned_url}`);
  
  if (!transcript_txt_presigned_url || !room_id) {
    logger.warn(`Missing required data for transcription: room_id=${room_id}, session_id=${session_id}, transcript_url=${transcript_txt_presigned_url}`);
    return;
  }

  // If session_id is not provided, try to find it by room_id
  let actualSessionId = session_id;
  if (!actualSessionId) {
    const sessionByRoom = await findSessionByRoomId(room_id);
    if (sessionByRoom) {
      actualSessionId = sessionByRoom.id;
      logger.info(`Found session by room ID: ${room_id} -> ${actualSessionId}`);
    } else {
      logger.warn(`No session found for room ID: ${room_id}`);
      return;
    }
  }

  const finalSessionId = await ensureCallSessionExists(actualSessionId, room_id, data);
  const destinationPath = generateUniqueFilename(room_id, actualSessionId, 'transcript', 'txt');
  
  try {
    await processFileTransfer(
      transcript_txt_presigned_url,
      destinationPath,
      finalSessionId, // Use the final session ID
      'transcript',
      async (sessionId, path) => {
        // Update the existing Firebase service for backward compatibility
        const { updateCallData } = await import('../../services/firebase.service');
        await updateCallData(sessionId, { 
          transcription: { 
            enabled: true, 
            transcriptUrl: path, 
            status: 'ready' as const,
            realTimeEnabled: false
          } 
        });
      }
    );
  } catch (error) {
    logger.error(`Transcript transfer invocation failed for session ID: ${actualSessionId}`);
    logger.error(error);
    await handleTransferError(actualSessionId, error, 'Transcript transfer invocation failed');
  }

  // Always try to generate summary, even if GCS transfer failed
  try {
    await processSummaryGeneration(transcript_txt_presigned_url, finalSessionId);
  } catch (summaryError) {
    logger.error(`Summary generation failed for session ID: ${finalSessionId}`);
    logger.error(summaryError);
  }
}

export function handleRecordingReady(data: any): void {
  const { session_id, location, recording_id } = data;
  
  logger.info(`Recording is ready for session ID: ${session_id}`);
  if (location) {
    logger.info(`Recording location: ${location}`);
  }
  if (recording_id) {
    logger.info(`Recording ID: ${recording_id}`);
  }
  
  // This event indicates that recording is ready but may not be the final processed version
  // The actual recording processing and transfer will be handled by beam.recording.success
  // This is mainly for logging and monitoring purposes
}

export function handleTranscriptionStarted(data: any): void {
  const { room_id, session_id } = data;
  
  logger.info(`Transcription started for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}`);
  
  // This webhook indicates that transcription has begun
  // No file transfer needed at this stage, just logging for monitoring
  // The actual transcript will be available via transcription.success webhook
}

export async function handleSessionOpen(data: any): Promise<void> {
  const { room_id, session_id, room_name } = data;
  
  logger.info(`Session opened for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}, Room Name: ${room_name}`);
  
  // Ensure session exists in Firestore with proper data
  await ensureCallSessionExists(session_id, room_id, data);
}

export async function handlePeerJoin(data: any): Promise<void> {
  const { room_id, session_id, peer_id, role, user_name, user_id } = data;
  
  logger.info(`Peer joined: ${user_name} (${role}) for session ID: ${session_id}`);
  logger.info(`Peer ID: ${peer_id}, User ID: ${user_id}`);
  
  // Ensure session exists first
  const actualSessionId = await ensureCallSessionExists(session_id, room_id, data);
  
  // Update participants list
  try {
    const { getCallSession, updateCallData } = await import('../../services/firebase.service');
    const session = await getCallSession(actualSessionId);
    
    if (session) {
      // Check if participant already exists by role (not by peer_id to avoid duplicates)
      const existingParticipantByRole = session.participants?.find(p => p.role === (role === 'host' ? 'agent' : 'customer'));
      
      if (!existingParticipantByRole) {
        // Get customer email from session metadata if this is a customer
        let participantEmail = undefined;
        if (role === 'customer' && session.metadata?.customerEmail) {
          participantEmail = session.metadata.customerEmail;
        }
        
        const newParticipant = {
          id: peer_id,
          name: user_name || `User ${user_id}`,
          email: participantEmail, // Use customer email from metadata if available
          role: (role === 'host' ? 'agent' : 'customer') as any,
          joinedAt: new Date(),
          isConnected: true
        };
        
        const updatedParticipants = [...(session.participants || []), newParticipant];
        
        await updateCallData(actualSessionId, {
          participants: updatedParticipants,
          updatedAt: new Date()
        });
        
        logger.info(`Added participant ${user_name} to session ${session_id}`);
      } else {
        // Update existing participant's connection status and peer_id
        const updatedParticipants = session.participants?.map(p => {
          if (p.role === (role === 'host' ? 'agent' : 'customer')) {
            return {
              ...p,
              id: peer_id, // Update with new peer_id
              isConnected: true,
              joinedAt: new Date()
            };
          }
          return p;
        });
        
        await updateCallData(actualSessionId, {
          participants: updatedParticipants,
          updatedAt: new Date()
        });
        
        logger.info(`Updated existing participant ${user_name} connection status in session ${session_id}`);
      }
    }
  } catch (error) {
    logger.error(`Failed to update participants for session ${session_id}:`, error as any);
  }
}

export async function handlePeerLeave(data: any): Promise<void> {
  const { session_id, peer_id, user_name, duration } = data;
  
  logger.info(`Peer left: ${user_name} for session ID: ${session_id}`);
  logger.info(`Peer ID: ${peer_id}, Duration: ${duration}s`);
  
  // Update participants list to mark as disconnected
  try {
    const { getCallSession, updateCallData } = await import('../../services/firebase.service');
    // First find the actual session ID, but use roomId as document ID
    const existingSessionByHmsId = await findSessionByHmsId(session_id);
    const actualSessionId = existingSessionByHmsId ? existingSessionByHmsId.id : session_id;
    const session = await getCallSession(actualSessionId);
    const documentId = existingSessionByHmsId?.roomId || session_id; // Use roomId as document ID
    
    if (session?.participants) {
      // Find participant by peer_id and update their status
      const updatedParticipants = session.participants.map(participant => {
        if (participant.id === peer_id) {
          return {
            ...participant,
            isConnected: false,
            leftAt: new Date()
          };
        }
        return participant;
      });
      
      await updateCallData(documentId, { // Use roomId as document ID
        participants: updatedParticipants,
        updatedAt: new Date()
      });
      
      logger.info(`Marked participant ${user_name} as disconnected in session ${session_id}`);
    }
  } catch (error) {
    logger.error(`Failed to update participant status for session ${session_id}:`, error as any);
  }
}

export async function handleRoomEnd(data: any): Promise<void> {
  const { room_id, session_id, reason } = data;
  
  logger.info(`Room ended for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}, Reason: ${reason}`);
  
  // Update session status to ended
  try {
    const { updateCallData } = await import('../../services/firebase.service');
    // First find the actual session ID, but use roomId as document ID
    const existingSessionByHmsId = await findSessionByHmsId(session_id);
    const actualSessionId = existingSessionByHmsId ? existingSessionByHmsId.id : session_id;
    const documentId = existingSessionByHmsId?.roomId || session_id; // Use roomId as document ID
    await updateCallData(documentId, {
      status: 'ended' as any,
      updatedAt: new Date()
    });
    
    logger.info(`Updated session ${session_id} status to ended`);
  } catch (error) {
    logger.error(`Failed to update session status for ${session_id}:`, error as any);
  }
}

export async function handleSessionClose(data: any): Promise<void> {
  const { room_id, session_id, session_duration } = data;
  
  logger.info(`Session closed for session ID: ${session_id}`);
  logger.info(`Room ID: ${room_id}, Duration: ${session_duration}s`);
  
  // Update session with final duration and status
  try {
    const { updateCallData } = await import('../../services/firebase.service');
    // First find the actual session ID, but use roomId as document ID
    const existingSessionByHmsId = await findSessionByHmsId(session_id);
    const actualSessionId = existingSessionByHmsId ? existingSessionByHmsId.id : session_id;
    const documentId = existingSessionByHmsId?.roomId || session_id; // Use roomId as document ID
    await updateCallData(documentId, {
      status: 'ended' as any,
      call: {
        endedAt: new Date(),
        duration: session_duration
      },
      updatedAt: new Date()
    });
    
    logger.info(`Updated session ${session_id} with final duration and status`);
  } catch (error) {
    logger.error(`Failed to update session close for ${session_id}:`, error as any);
  }
}

async function ensureCallSessionExists(sessionId: string, roomId: string, webhookData?: any): Promise<string> {
  try {
    const { getFirestore, Timestamp } = await import('firebase-admin/firestore');
    const db = getFirestore();
    
    // Use Firestore transaction to ensure atomicity
    return await db.runTransaction(async (transaction) => {
      const sessionRef = db.collection('callSessions').doc(roomId);
      const sessionDoc = await transaction.get(sessionRef);
      
      if (sessionDoc.exists) {
        // Session already exists - perform atomic update if webhook data is provided
        logger.info(`Found existing session: ${roomId}`);
        
        if (webhookData) {
          const existingData = sessionDoc.data();
          const updateData = buildSessionUpdateData(webhookData, existingData, sessionId);
          
          if (Object.keys(updateData).length > 0) {
            transaction.update(sessionRef, updateData);
            logger.info(`Updated existing session ${roomId} with webhook data`);
          }
        }
        
        return roomId;
      } else {
        // Session doesn't exist - create it atomically
        logger.info(`Creating new session: ${roomId}`);
        
        const sessionData = buildNewSessionData(roomId, sessionId, webhookData);
        transaction.set(sessionRef, sessionData);
        
        logger.info(`Created new session ${roomId} with webhook data`);
        return roomId;
      }
    });
    
  } catch (error) {
    logger.error(`Failed to ensure session exists for ${sessionId}:`, error as any);
    // Return roomId as fallback to prevent webhook processing from failing
    return roomId;
  }
}

/**
 * Builds update data for existing session with webhook data
 */
function buildSessionUpdateData(webhookData: any, existingData: any, sessionId: string): any {
  const updateData: any = {};
  
  // Update room name if provided and different
  if (webhookData?.room_name && webhookData.room_name !== existingData.roomName) {
    updateData.roomName = webhookData.room_name;
  }
  
  // Update customer name if provided and not "Unknown Customer"
  if (webhookData?.customer_name && 
      webhookData.customer_name !== 'Unknown Customer' && 
      webhookData.customer_name !== existingData.customerName) {
    updateData.customerName = webhookData.customer_name;
  }
  
  // Update metadata - preserve existing values, only update if webhook has better data
  if (webhookData?.customer_email || webhookData?.customer_phone || 
      webhookData?.case_id || webhookData?.department || webhookData?.priority) {
    updateData.metadata = { ...existingData.metadata }; // Preserve existing metadata
    
    // Only update if webhook data is not null/empty and different from existing
    if (webhookData.customer_email && webhookData.customer_email !== existingData.metadata?.customerEmail) {
      updateData.metadata.customerEmail = webhookData.customer_email;
    }
    if (webhookData.customer_phone && webhookData.customer_phone !== existingData.metadata?.customerPhoneNumber) {
      updateData.metadata.customerPhoneNumber = webhookData.customer_phone;
    }
    if (webhookData.case_id && webhookData.case_id !== existingData.metadata?.caseId) {
      updateData.metadata.caseId = webhookData.case_id;
    }
    if (webhookData.department && webhookData.department !== existingData.metadata?.department) {
      updateData.metadata.department = webhookData.department;
    }
    if (webhookData.priority && webhookData.priority !== existingData.metadata?.priority) {
      updateData.metadata.priority = webhookData.priority;
    }
    
    // Always ensure HMS session ID is set for future linking
    updateData.metadata.hmsSessionId = sessionId;
  } else {
    // Just ensure HMS session ID is set
    updateData.metadata = { ...existingData.metadata, hmsSessionId: sessionId };
  }
  
  // Update participants with correct email from existing session metadata
  if (webhookData?.participants && Array.isArray(webhookData.participants)) {
    const updatedParticipants = webhookData.participants.map((participant: any) => {
      // If this is a customer participant, use the email from existing session metadata
      if (participant.role === 'customer' && existingData.metadata?.customerEmail) {
        return {
          ...participant,
          email: existingData.metadata.customerEmail
        };
      }
      // If this is an agent participant, try to preserve existing email
      if (participant.role === 'agent' && existingData.participants) {
        const existingAgent = existingData.participants.find((p: any) => p.role === 'agent');
        if (existingAgent?.email) {
          return {
            ...participant,
            email: existingAgent.email
          };
        }
      }
      return participant;
    });
    
    updateData.participants = updatedParticipants;
  }
  
  // Always update the timestamp
  updateData.updatedAt = new Date();
  
  return updateData;
}

/**
 * Builds new session data from webhook data
 */
function buildNewSessionData(roomId: string, sessionId: string, webhookData?: any): any {
  const { Timestamp } = require('firebase-admin/firestore');
  
  const baseSessionData = {
    roomId,
    roomCode: roomId, // Use roomId as roomCode for now
    roomName: `Room ${roomId}`,
    status: 'lobby',
    customerName: 'Unknown Customer',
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
    metadata: {
      hmsSessionId: sessionId
    },
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  if (webhookData) {
    // Override with webhook data if available
    if (webhookData.room_name) {
      baseSessionData.roomName = webhookData.room_name;
    }
    if (webhookData.customer_name) {
      baseSessionData.customerName = webhookData.customer_name;
    }
    if (webhookData.participants) {
      baseSessionData.participants = webhookData.participants;
    }
    
    // Update metadata with webhook data
    baseSessionData.metadata = {
      customerEmail: webhookData.customer_email || null,
      customerPhoneNumber: webhookData.customer_phone || null,
      caseId: webhookData.case_id || null,
      department: webhookData.department || 'General Support',
      priority: webhookData.priority || 'medium',
      hmsSessionId: sessionId
    } as any;
  }
  
  return baseSessionData;
}

/**
 * Find session by HMS session ID
 */
async function findSessionByHmsId(hmsSessionId: string): Promise<any> {
  try {
    const { getFirestore } = await import('firebase-admin/firestore');
    const db = getFirestore();
    const sessionsRef = db.collection('callSessions');
    const querySnapshot = await sessionsRef.where('metadata.hmsSessionId', '==', hmsSessionId).get();
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    
    return null;
  } catch (error) {
    logger.error('Error finding session by HMS ID:', error as any);
    return null;
  }
}

/**
 * Find session by Room ID
 */
async function findSessionByRoomId(roomId: string): Promise<any> {
  try {
    const { getFirestore } = await import('firebase-admin/firestore');
    const db = getFirestore();
    const sessionsRef = db.collection('callSessions');
    const querySnapshot = await sessionsRef.where('roomId', '==', roomId).get();
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    
    return null;
  } catch (error) {
    logger.error('Error finding session by Room ID:', error as any);
    return null;
  }
}


async function processFileTransfer(
  sourceUrl: string,
  destinationPath: string,
  sessionId: string,
  fileType: string,
  updateCallback: (sessionId: string, path: string) => Promise<void>
): Promise<void> {
  transferUrlToGcs(sourceUrl, destinationPath)
    .then(async () => {
      logger.info(`${fileType} transfer completed for session ID: ${sessionId}`);
      
      try {
        await updateCallback(sessionId, destinationPath);
        logger.info(`Updated Firebase with ${fileType} URL for session: ${sessionId}`);
      } catch (firebaseError) {
        logger.error(`Failed to update Firebase with ${fileType} URL for session: ${sessionId}`);
        logger.error(firebaseError);
      }
    })
    .catch(async (error) => {
      logger.error(`${fileType} transfer failed for session ID: ${sessionId}`);
      logger.error(error);
      
      const { markCallSessionFailed } = await import('../../services/firebase.service');
      await markCallSessionFailed(sessionId, `${fileType} transfer failed: ${error.message}`);
    });
}

async function processSummaryGeneration(transcriptUrl: string, sessionId: string): Promise<void> {
  try {
    logger.info(`Started processing summary for session ID: ${sessionId}`);
    generateSummaryFromTranscriptUrl(transcriptUrl, sessionId)
      .then(async (summary) => {
        logger.info(`Summary generation completed for session ID: ${sessionId}`);
        logger.info(`Summary length: ${summary.length} characters`);
        
        // Update summary using the main Firebase service (which sets summary.content)
        try {
          const { updateCallSummary } = await import('../../services/firebase.service');
          await updateCallSummary(sessionId, summary);
          logger.info(`Successfully updated summary for session: ${sessionId}`);
        } catch (updateError) {
          logger.error({ error: updateError }, `Failed to update summary for session ${sessionId}`);
        }
      })
      .catch(async (error) => {
        logger.error(`Summary generation failed for session ID: ${sessionId}`);
        logger.error(error);
        
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const { markCallSessionFailed } = await import('../../services/firebase.service');
        await markCallSessionFailed(sessionId, `Summary generation failed: ${errorMessage}`);
      });
  } catch (error) {
    logger.error(`Summary generation invocation failed for session ID: ${sessionId}`);
    logger.error(error);
    await handleTransferError(sessionId, error, 'Summary generation invocation failed');
  }
}

async function handleTransferError(sessionId: string, error: any, context: string): Promise<void> {
  try {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const { markCallSessionFailed } = await import('../../services/firebase.service');
    await markCallSessionFailed(sessionId, `${context}: ${errorMessage}`);
  } catch (firebaseError) {
    logger.error(`Failed to mark session as failed in Firebase: ${sessionId}`);
    logger.error(firebaseError);
  }
}