import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';
import { generateAuthToken, createRoom } from './hms.service';
import { createCallSession as createFirestoreSession, updateCallData } from './firebase.service';
import {
  throwValidationError,
  throwNotFoundError,
  throwBusinessLogicError,
  throwExternalServiceError,
  throwDatabaseError,
  validateNonEmptyString,
  validateStringLength,
  validateEmail,
  validateNumberRange
} from '../utils/errors';
import { 
  CallSession, 
  CallSessionStatus, 
  ParticipantRole, 
  Participant,
  CreateCallSessionRequest,
  JoinLobbyRequest,
  StartCallRequest,
  EndCallRequest,
  CallSessionResponse,
  LobbyStatusResponse
} from '../types/callSession.types';

// In-memory session storage (in production, use Redis or similar)
const activeSessions = new Map<string, CallSession>();
const sessionTimeouts = new Map<string, NodeJS.Timeout>();

// Service-specific logger with enhanced methods
const baseServiceLogger = logger.forService('Session');
const serviceLogger = {
  info: baseServiceLogger.info.bind(baseServiceLogger),
  warn: baseServiceLogger.warn.bind(baseServiceLogger),
  error: baseServiceLogger.error.bind(baseServiceLogger),
  debug: baseServiceLogger.debug.bind(baseServiceLogger),
  trace: baseServiceLogger.trace.bind(baseServiceLogger),
  fatal: baseServiceLogger.fatal.bind(baseServiceLogger),
  logError: (error: Error, context: Record<string, any> = {}) => {
    logger.logError(error, { service: 'Session', ...context });
  },
  logBusinessEvent: (event: string, data: Record<string, any> = {}) => {
    logger.logBusinessEvent(event, { service: 'Session', ...data });
  }
};

/**
 * Create a new call session with virtual lobby
 */
export async function createCallSession(request: CreateCallSessionRequest): Promise<CallSessionResponse> {
  const sessionId = uuidv4();
  const roomName = `acko-call-${sessionId}`;
  
  try {
    // Input validation
    validateNonEmptyString(request.customerName, 'customerName');
    validateStringLength(request.customerName, 1, 100, 'customerName');
    
    if (request.customerEmail) {
      validateEmail(request.customerEmail, 'customerEmail');
    }
    
    if (request.customerPhoneNumber) {
      validateStringLength(request.customerPhoneNumber, 1, 20, 'customerPhoneNumber');
    }
    
    if (request.caseId) {
      validateStringLength(request.caseId, 1, 100, 'caseId');
    }
    
    if (request.department) {
      validateStringLength(request.department, 1, 50, 'department');
    }
    
    if (request.priority) {
      const allowedPriorities = ['low', 'medium', 'high', 'urgent'];
      if (!allowedPriorities.includes(request.priority)) {
        throwValidationError(`Invalid priority. Must be one of: ${allowedPriorities.join(', ')}`);
      }
    }
    
    if (request.maxWaitTimeMinutes !== undefined) {
      validateNumberRange(request.maxWaitTimeMinutes, 1, 120, 'maxWaitTimeMinutes');
    }
    
    serviceLogger.info('Creating call session', {
      sessionId,
      customerName: request.customerName,
      hasEmail: !!request.customerEmail,
      hasPhone: !!request.customerPhoneNumber,
      hasCaseId: !!request.caseId,
      department: request.department,
      priority: request.priority || 'medium',
      maxWaitTime: request.maxWaitTimeMinutes || 30,
      recordingEnabled: request.enableRecording !== false,
      transcriptionEnabled: request.enableTranscription !== false
    });

    // Create HMS room with recording enabled
    const room = await createRoom({
      name: roomName,
      description: `Call session for ${request.customerName}`,
      recording_info: {
        enabled: request.enableRecording !== false,
      }
    });

    serviceLogger.info('HMS room created', {
      sessionId,
      roomId: room.id,
      roomCode: (room as any).room_code || 'N/A'
    });

    // Create session object
    const session: CallSession = {
      id: sessionId,
      roomId: room.id,
      roomCode: (room as any).room_code || room.id, // Use room_code if available, fallback to id
      roomName: roomName,
      status: CallSessionStatus.LOBBY,
      customerName: request.customerName,
      participants: [],
      lobby: {
        maxWaitTimeMinutes: request.maxWaitTimeMinutes || 30,
      },
      call: {},
      recording: {
        enabled: request.enableRecording !== false,
      },
      transcription: {
        enabled: request.enableTranscription !== false,
        realTimeEnabled: true,
      },
      summary: {},
      metadata: {
        customerPhoneNumber: request.customerPhoneNumber,
        caseId: request.caseId,
        department: request.department,
        priority: request.priority || 'medium',
        customerEmail: request.customerEmail, // Store customer email in metadata
        hmsSessionId: undefined, // Will be set when HMS session starts
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Store session in memory
    activeSessions.set(sessionId, session);

    // Also store session in Firestore with proper data using roomId as document ID
    try {
      await createFirestoreSession(room.id, room.id, session); // Use roomId as document ID
      serviceLogger.info('Session saved to Firestore', { sessionId, roomId: room.id });
    } catch (error) {
      serviceLogger.logError(error as Error, {
        operation: 'createFirestoreSession',
        sessionId,
        roomId: room.id
      });
      // Don't throw error here as the session is still created in memory
    }

    // Set timeout for maximum wait time
    const timeoutMs = (request.maxWaitTimeMinutes || 30) * 60 * 1000;
    const timeout = setTimeout(() => {
      cancelSessionDueToTimeout(sessionId);
    }, timeoutMs);
    sessionTimeouts.set(sessionId, timeout);

    // Generate customer token for lobby
    const customerToken = await generateAuthToken({
      userId: `customer-${sessionId}`,
      roomId: room.id,
      role: 'guest', // Customer role for lobby
    });

    serviceLogger.logBusinessEvent('call_session_created', {
      sessionId,
      customerName: request.customerName,
      roomId: room.id,
      priority: request.priority || 'medium',
      maxWaitTime: request.maxWaitTimeMinutes || 30
    });

    return {
      session,
      customerToken: customerToken.token,
    };

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'createCallSession',
      sessionId,
      customerName: request.customerName,
      roomName
    });
    throw error;
  }
}

/**
 * Customer joins the lobby
 */
export async function joinLobby(request: JoinLobbyRequest): Promise<CallSessionResponse> {
  try {
    // Input validation
    validateNonEmptyString(request.sessionId, 'sessionId');
    validateNonEmptyString(request.customerName, 'customerName');
    validateStringLength(request.sessionId, 1, 100, 'sessionId');
    validateStringLength(request.customerName, 1, 100, 'customerName');
    
    if (request.customerEmail) {
      validateEmail(request.customerEmail, 'customerEmail');
    }
    
    serviceLogger.info('Customer joining lobby', {
      sessionId: request.sessionId,
      customerName: request.customerName,
      hasEmail: !!request.customerEmail
    });

    const session = activeSessions.get(request.sessionId);
    
    if (!session) {
      throwNotFoundError(`Call session '${request.sessionId}'`);
    }

    if (session.status !== CallSessionStatus.LOBBY) {
      throwBusinessLogicError(
        `Session is not in lobby state. Current status: ${session.status}`,
        'session_status_check',
        { sessionId: request.sessionId, currentStatus: session.status }
      );
    }

    // Check if customer is already in the session
    const existingCustomer = session.participants.find(p => p.role === ParticipantRole.CUSTOMER);
    if (existingCustomer) {
      serviceLogger.warn('Customer already in session', {
        sessionId: request.sessionId,
        existingCustomerId: existingCustomer.id
      });
      return { session };
    }

    // Add customer to participants
    const customerParticipant: Participant = {
      id: `customer-${request.sessionId}`,
      name: request.customerName,
      email: request.customerEmail, // Include customer email
      role: ParticipantRole.CUSTOMER,
      joinedAt: new Date(),
      isConnected: true,
    };

    session.participants.push(customerParticipant);
    session.lobby.customerWaitingAt = new Date();
    session.updatedAt = new Date();

    activeSessions.set(request.sessionId, session);

    // Update Firestore with participant data using roomId as document ID
    try {
      await updateCallData(session.roomId, { // Use roomId as document ID
        participants: session.participants,
        customerName: request.customerName,
        updatedAt: session.updatedAt
      } as any);
      serviceLogger.info('Updated Firestore with customer participant', {
        sessionId: request.sessionId,
        roomId: session.roomId
      });
    } catch (error) {
      serviceLogger.logError(error as Error, {
        operation: 'updateCallData',
        sessionId: request.sessionId,
        roomId: session.roomId
      });
      // Don't throw error here as the session is still updated in memory
    }

    serviceLogger.logBusinessEvent('customer_joined_lobby', {
      sessionId: request.sessionId,
      customerName: request.customerName,
      customerEmail: request.customerEmail
    });

    return { session };

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'joinLobby',
      sessionId: request.sessionId,
      customerName: request.customerName
    });
    throw error;
  }
}

/**
 * Agent starts the call (moves from lobby to active)
 */
export async function startCall(request: StartCallRequest): Promise<CallSessionResponse> {
  try {
    // Input validation
    validateNonEmptyString(request.sessionId, 'sessionId');
    validateNonEmptyString(request.agentName, 'agentName');
    validateStringLength(request.sessionId, 1, 100, 'sessionId');
    validateStringLength(request.agentName, 1, 100, 'agentName');
    
    if (request.agentEmail) {
      validateEmail(request.agentEmail, 'agentEmail');
    }
    
    serviceLogger.info('Agent starting call', {
      sessionId: request.sessionId,
      agentName: request.agentName,
      hasEmail: !!request.agentEmail
    });

    const session = activeSessions.get(request.sessionId);
    
    if (!session) {
      throwNotFoundError(`Call session '${request.sessionId}'`);
    }

    if (session.status !== CallSessionStatus.LOBBY) {
      throwBusinessLogicError(
        `Session is not in lobby state. Current status: ${session.status}`,
        'session_status_check',
        { sessionId: request.sessionId, currentStatus: session.status }
      );
    }

    // Check if customer is waiting in lobby
    const customerParticipant = session.participants.find(p => p.role === ParticipantRole.CUSTOMER);
    if (!customerParticipant) {
      throwBusinessLogicError(
        'No customer is waiting in the lobby',
        'customer_availability_check',
        { sessionId: request.sessionId }
      );
    }

    // Clear timeout
    const timeout = sessionTimeouts.get(request.sessionId);
    if (timeout) {
      clearTimeout(timeout);
      sessionTimeouts.delete(request.sessionId);
      serviceLogger.info('Cleared session timeout', { sessionId: request.sessionId });
    }

    // Update session to active
    session.status = CallSessionStatus.ACTIVE;
    session.agentName = request.agentName;
    session.call.startedAt = new Date();
    session.updatedAt = new Date();
    
    // Set HMS session ID in metadata for webhook linking
    if (session.metadata) {
      session.metadata.hmsSessionId = session.roomId; // Use roomId as HMS session ID
    }

    // Check if agent is already in the session
    const existingAgent = session.participants.find(p => p.role === ParticipantRole.AGENT);
    if (existingAgent) {
      serviceLogger.warn('Agent already in session', {
        sessionId: request.sessionId,
        existingAgentId: existingAgent.id
      });
    } else {
      // Add agent to participants
      const agentParticipant: Participant = {
        id: `agent-${request.sessionId}`,
        name: request.agentName,
        email: request.agentEmail, // Include agent email
        role: ParticipantRole.AGENT,
        joinedAt: new Date(),
        isConnected: true,
      };

      session.participants.push(agentParticipant);
    }

    // Generate agent token with host permissions
    const agentToken = await generateAuthToken({
      userId: `agent-${request.sessionId}`,
      roomId: session.roomId,
      role: 'host', // Agent has host permissions
    });

    activeSessions.set(request.sessionId, session);

    // Update Firestore with agent participant and status using roomId as document ID
    try {
      await updateCallData(session.roomId, { // Use roomId as document ID
        participants: session.participants,
        status: session.status,
        agentName: request.agentName,
        call: session.call,
        updatedAt: session.updatedAt
      } as any);
      serviceLogger.info('Updated Firestore with agent participant', {
        sessionId: request.sessionId,
        roomId: session.roomId
      });
    } catch (error) {
      serviceLogger.logError(error as Error, {
        operation: 'updateCallData',
        sessionId: request.sessionId,
        roomId: session.roomId
      });
      // Don't throw error here as the session is still updated in memory
    }

    serviceLogger.logBusinessEvent('call_started', {
      sessionId: request.sessionId,
      agentName: request.agentName,
      agentEmail: request.agentEmail,
      customerName: customerParticipant.name,
      customerEmail: customerParticipant.email
    });

    return {
      session,
      agentToken: agentToken.token,
    };

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'startCall',
      sessionId: request.sessionId,
      agentName: request.agentName
    });
    throw error;
  }
}

/**
 * End the call
 */
export async function endCall(request: EndCallRequest): Promise<CallSession> {
  try {
    // Input validation
    validateNonEmptyString(request.sessionId, 'sessionId');
    validateStringLength(request.sessionId, 1, 100, 'sessionId');
    
    if (request.reason) {
      validateStringLength(request.reason, 1, 500, 'reason');
    }
    
    serviceLogger.info('Ending call', {
      sessionId: request.sessionId,
      reason: request.reason || 'No reason provided'
    });

    const session = activeSessions.get(request.sessionId);
    
    if (!session) {
      throwNotFoundError(`Call session '${request.sessionId}'`);
    }

    if (session.status !== CallSessionStatus.ACTIVE) {
      throwBusinessLogicError(
        `Session is not active. Current status: ${session.status}`,
        'session_status_check',
        { sessionId: request.sessionId, currentStatus: session.status }
      );
    }

    // Update session to ended
    session.status = CallSessionStatus.ENDED;
    session.call.endedAt = new Date();
    
    if (session.call.startedAt) {
      session.call.duration = Math.floor(
        (session.call.endedAt.getTime() - session.call.startedAt.getTime()) / 1000
      );
    }

    // Mark participants as disconnected
    session.participants.forEach(participant => {
      if (participant.isConnected) {
        participant.isConnected = false;
        participant.leftAt = new Date();
      }
    });

    session.updatedAt = new Date();

    activeSessions.set(request.sessionId, session);

    // Update Firestore with session end data
    try {
      await updateCallData(session.roomId, {
        status: session.status,
        call: session.call,
        participants: session.participants,
        updatedAt: session.updatedAt
      } as any);
      serviceLogger.info('Updated Firestore with call end data', {
        sessionId: request.sessionId,
        roomId: session.roomId,
        duration: session.call.duration
      });
    } catch (error) {
      serviceLogger.logError(error as Error, {
        operation: 'updateCallData',
        sessionId: request.sessionId,
        roomId: session.roomId
      });
      // Don't throw error here as the session is still updated in memory
    }

    serviceLogger.logBusinessEvent('call_ended', {
      sessionId: request.sessionId,
      reason: request.reason || 'No reason provided',
      duration: session.call.duration,
      participantCount: session.participants.length
    });

    return session;

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'endCall',
      sessionId: request.sessionId,
      reason: request.reason
    });
    throw error;
  }
}

/**
 * Get lobby status for a session
 */
export function getLobbyStatus(sessionId: string): LobbyStatusResponse {
  try {
    // Input validation
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');
    
    serviceLogger.info('Getting lobby status', { sessionId });

    const session = activeSessions.get(sessionId);
    
    if (!session) {
      throwNotFoundError(`Call session '${sessionId}'`);
    }

    let waitingTime = 0;
    if (session.lobby.customerWaitingAt) {
      waitingTime = Math.floor((new Date().getTime() - session.lobby.customerWaitingAt.getTime()) / 1000);
    }

    const response = {
      sessionId,
      status: session.status,
      waitingTime,
      estimatedWaitTime: 120, // 2 minutes estimate (could be dynamic)
    };

    serviceLogger.info('Lobby status retrieved', {
      sessionId,
      status: session.status,
      waitingTime,
      participantCount: session.participants.length
    });

    return response;

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'getLobbyStatus',
      sessionId
    });
    throw error;
  }
}

/**
 * Get session by ID
 */
export function getSession(sessionId: string): CallSession | undefined {
  try {
    // Input validation
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');
    
    serviceLogger.info('Getting session', { sessionId });

    const session = activeSessions.get(sessionId);
    
    if (session) {
      serviceLogger.info('Session retrieved', {
        sessionId,
        status: session.status,
        participantCount: session.participants.length,
        createdAt: session.createdAt
      });
    } else {
      serviceLogger.warn('Session not found', { sessionId });
    }

    return session;

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'getSession',
      sessionId
    });
    throw error;
  }
}

/**
 * Get all active sessions (for agent dashboard)
 */
export function getActiveSessions(): CallSession[] {
  try {
    serviceLogger.info('Getting all active sessions');

    const sessions = Array.from(activeSessions.values());
    
    serviceLogger.info('Active sessions retrieved', {
      totalSessions: sessions.length,
      sessionIds: sessions.map(s => s.id),
      statusCounts: sessions.reduce((acc, s) => {
        acc[s.status] = (acc[s.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    });

    return sessions;

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'getActiveSessions'
    });
    throw error;
  }
}

/**
 * Get sessions waiting in lobby, ordered by priority and join time
 */
export function getLobbyQueue(): CallSession[] {
  try {
    serviceLogger.info('Getting lobby queue');

    const lobbySessions = Array.from(activeSessions.values())
      .filter(session => session.status === CallSessionStatus.LOBBY);
    
    // Sort by priority first (high > medium > low), then by join time
    const queue = lobbySessions.sort((a, b) => {
      // Priority order: high = 3, medium = 2, low = 1
      const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
      const aPriority = priorityOrder[a.metadata?.priority as keyof typeof priorityOrder] || 2;
      const bPriority = priorityOrder[b.metadata?.priority as keyof typeof priorityOrder] || 2;
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority; // Higher priority first
      }
      
      // If same priority, sort by join time (earlier first)
      const aJoinTime = a.lobby.customerWaitingAt?.getTime() || 0;
      const bJoinTime = b.lobby.customerWaitingAt?.getTime() || 0;
      return aJoinTime - bJoinTime;
    });
    
    serviceLogger.info('Lobby queue retrieved', {
      queueLength: queue.length,
      sessionIds: queue.map(s => s.id),
      customerNames: queue.map(s => s.customerName)
    });

    return queue;

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'getLobbyQueue'
    });
    throw error;
  }
}

/**
 * Get queue position for a specific session
 */
export function getQueuePosition(sessionId: string): number {
  const queue = getLobbyQueue();
  const position = queue.findIndex(session => session.id === sessionId);
  return position >= 0 ? position + 1 : 0; // Return 1-based position or 0 if not found
}

/**
 * Calculate estimated wait time based on queue position and historical data
 */
export function calculateEstimatedWaitTime(sessionId: string): string {
  const position = getQueuePosition(sessionId);
  const queue = getLobbyQueue();
  
  if (position === 0) {
    return 'Session not in queue';
  }
  
  // Base wait time per position (in minutes)
  const baseWaitTimePerPosition = 2; // 2 minutes per position
  const estimatedMinutes = position * baseWaitTimePerPosition;
  
  // Add some variance based on queue length
  const queueLength = queue.length;
  if (queueLength > 5) {
    // If queue is long, add extra time
    const extraMinutes = Math.floor(queueLength / 5) * 1; // 1 extra minute per 5 people
    const totalMinutes = estimatedMinutes + extraMinutes;
    
    if (totalMinutes < 60) {
      return `${totalMinutes} minutes`;
    } else {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
    }
  }
  
  if (estimatedMinutes < 60) {
    return `${estimatedMinutes} minutes`;
  } else {
    const hours = Math.floor(estimatedMinutes / 60);
    const minutes = estimatedMinutes % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
  }
}

/**
 * Get detailed lobby status with accurate position and wait time
 */
export function getDetailedLobbyStatus(sessionId: string): {
  sessionId: string;
  status: string;
  position: number;
  estimatedWaitTime: string;
  totalInQueue: number;
  waitingTime: number;
  lastUpdated: string;
  sessionStatus: string;
} {
  const session = getSession(sessionId);
  
  if (!session) {
    return {
      sessionId,
      status: 'session_not_found',
      position: 0,
      estimatedWaitTime: 'Unknown',
      totalInQueue: 0,
      waitingTime: 0,
      lastUpdated: new Date().toISOString(),
      sessionStatus: 'not_found'
    };
  }
  
  // Calculate waiting time in seconds
  let waitingTime = 0;
  if (session.lobby.customerWaitingAt) {
    waitingTime = Math.floor((new Date().getTime() - session.lobby.customerWaitingAt.getTime()) / 1000);
  }
  
  // Get queue position
  const position = getQueuePosition(sessionId);
  const queue = getLobbyQueue();
  
  // Map session status to customer-friendly status
  let customerStatus = 'waiting_for_agent';
  switch (session.status) {
    case 'lobby':
      customerStatus = 'waiting_for_agent';
      break;
    case 'active':
      customerStatus = 'agent_joined';
      break;
    case 'ended':
      customerStatus = 'call_ended';
      break;
    case 'cancelled':
      customerStatus = 'call_cancelled';
      break;
  }
  
  return {
    sessionId,
    status: customerStatus,
    position,
    estimatedWaitTime: calculateEstimatedWaitTime(sessionId),
    totalInQueue: queue.length,
    waitingTime,
    lastUpdated: new Date().toISOString(),
    sessionStatus: session.status
  };
}

/**
 * Cancel session due to timeout
 */
function cancelSessionDueToTimeout(sessionId: string): void {
  try {
    serviceLogger.info('Cancelling session due to timeout', { sessionId });

    const session = activeSessions.get(sessionId);
    
    if (session && session.status === CallSessionStatus.LOBBY) {
      session.status = CallSessionStatus.CANCELLED;
      session.updatedAt = new Date();
      
      activeSessions.set(sessionId, session);
      sessionTimeouts.delete(sessionId);
      
      serviceLogger.logBusinessEvent('session_cancelled_timeout', {
        sessionId,
        customerName: session.customerName,
        maxWaitTime: session.lobby.maxWaitTimeMinutes
      });
    } else {
      serviceLogger.warn('Session not found or not in lobby state for timeout cancellation', {
        sessionId,
        sessionExists: !!session,
        currentStatus: session?.status
      });
    }
  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'cancelSessionDueToTimeout',
      sessionId
    });
  }
}

/**
 * Cancel session (customer or agent initiated)
 */
export async function cancelSession(sessionId: string, reason: string): Promise<CallSession> {
  const session = activeSessions.get(sessionId);
  
  if (!session) {
    throw new Error('Session not found');
  }

  if (session.status === CallSessionStatus.CANCELLED) {
    throw new Error('Session already cancelled');
  }

  if (session.status === CallSessionStatus.ENDED) {
    throw new Error('Session already ended');
  }

  // Clear timeout if exists
  const timeout = sessionTimeouts.get(sessionId);
  if (timeout) {
    clearTimeout(timeout);
    sessionTimeouts.delete(sessionId);
  }

  // Update session status
  session.status = CallSessionStatus.CANCELLED;
  session.updatedAt = new Date();
  
  // Add cancellation metadata
  if (!session.metadata) {
    session.metadata = {};
  }
  session.metadata.cancellationReason = reason;
  session.metadata.cancelledAt = new Date();

  // Mark participants as disconnected
  session.participants.forEach(participant => {
    if (participant.isConnected) {
      participant.isConnected = false;
      participant.leftAt = new Date();
    }
  });

  activeSessions.set(sessionId, session);

  // Update Firestore with cancellation data
  try {
    await updateCallData(session.roomId, {
      status: session.status,
      metadata: session.metadata,
      participants: session.participants,
      updatedAt: session.updatedAt
    } as any);
    logger.info(`Updated Firestore with cancellation for session: ${sessionId}`);
  } catch (error) {
    logger.error(`Failed to update Firestore with cancellation for session ${sessionId}:`, error as any);
  }

  logger.info(`Session ${sessionId} cancelled (reason: ${reason})`);

  return session;
}

/**
 * Upload transcription text to GCS
 */
export async function uploadTranscription(
  sessionId: string,
  transcriptionText: string
): Promise<{ success: boolean; gcsPath?: string; error?: string }> {
  try {
    // Input validation
    validateNonEmptyString(sessionId, 'sessionId');
    validateStringLength(sessionId, 1, 100, 'sessionId');
    
    if (typeof transcriptionText !== 'string') {
      throwValidationError('Transcription text must be a string');
    }

    serviceLogger.info('Uploading transcription to GCS', {
      sessionId,
      textLength: transcriptionText.length
    });

    // Try to get session from memory first
    let session = activeSessions.get(sessionId);
    let roomId: string | undefined = session?.roomId;
    let hmsSessionId: string | undefined = session?.metadata?.hmsSessionId;

    serviceLogger.info('Initial session lookup', {
      sessionId,
      foundInMemory: !!session,
      roomId,
      hmsSessionId,
      metadata: session?.metadata ? JSON.stringify(session.metadata) : 'no metadata'
    });

    // Always query Firestore to get the latest HMS session ID
    // The webhook may have updated it after the session was loaded into memory
    // CRITICAL: Query by roomId as document ID (this is how sessions are stored)
    if (roomId) {
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore();
        
        // Query by roomId as document ID (this is how sessions are stored)
        const docRef = db.collection('callSessions').doc(roomId);
        const doc = await docRef.get();
        
        if (doc.exists) {
          const sessionData = doc.data();
          const firestoreRoomId = sessionData?.roomId || doc.id;
          const firestoreHmsSessionId = sessionData?.metadata?.hmsSessionId;
          
          // Update roomId if we got it from Firestore
          if (!roomId || roomId !== firestoreRoomId) {
            roomId = firestoreRoomId;
          }
          
          // Always use HMS session ID from Firestore if available (webhook updates it)
          if (firestoreHmsSessionId) {
            hmsSessionId = firestoreHmsSessionId;
            serviceLogger.info('Retrieved HMS session ID from Firestore', {
              sessionId,
              roomId,
              hmsSessionId,
              documentId: doc.id,
              metadataExists: !!sessionData?.metadata
            });
          } else {
            // Log full metadata structure for debugging
            serviceLogger.warn('HMS session ID not found in Firestore document', {
              sessionId,
              roomId,
              documentId: doc.id,
              hasMetadata: !!sessionData?.metadata,
              metadataKeys: sessionData?.metadata ? Object.keys(sessionData.metadata) : [],
              fullMetadata: sessionData?.metadata ? JSON.stringify(sessionData.metadata) : 'no metadata',
              sessionDataKeys: Object.keys(sessionData || {})
            });
          }
        } else {
          serviceLogger.warn('Session document not found in Firestore by roomId', {
            sessionId,
            roomId,
            documentId: roomId
          });
        }
      } catch (firestoreError) {
        serviceLogger.logError(firestoreError as Error, {
          operation: 'getHmsSessionIdFromFirestore',
          sessionId,
          roomId
        });
      }
    }

    // If not in memory or missing roomId, try to get from Firestore by querying
    if (!session || !roomId) {
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore();
        const sessionsRef = db.collection('callSessions');
        
        // Try to find session by id field (sessionId)
        const querySnapshot = await sessionsRef.where('id', '==', sessionId).limit(1).get();
        
        if (!querySnapshot.empty) {
          const doc = querySnapshot.docs[0];
          const sessionData = doc.data();
          roomId = sessionData.roomId || doc.id; // Use roomId from data or document ID as fallback
          hmsSessionId = sessionData.metadata?.hmsSessionId || hmsSessionId; // Keep existing if found
          serviceLogger.info('Retrieved session from Firestore by id field', {
            sessionId,
            roomId,
            hmsSessionId,
            documentId: doc.id
          });
        } else {
          // Try to find by metadata.hmsSessionId as fallback
          const hmsQuerySnapshot = await sessionsRef.where('metadata.hmsSessionId', '==', sessionId).limit(1).get();
          if (!hmsQuerySnapshot.empty) {
            const doc = hmsQuerySnapshot.docs[0];
            const sessionData = doc.data();
            roomId = sessionData.roomId || doc.id;
            hmsSessionId = sessionData.metadata?.hmsSessionId || sessionId; // If found by hmsSessionId, use it
            serviceLogger.info('Retrieved session from Firestore by hmsSessionId', {
              sessionId,
              roomId,
              hmsSessionId,
              documentId: doc.id
            });
          } else {
            // Last resort: try using sessionId as document ID (for backward compatibility)
            const { getCallSession } = await import('./firebase.service');
            const firestoreSession = await getCallSession(sessionId);
            if (firestoreSession) {
              roomId = firestoreSession.roomId;
              hmsSessionId = firestoreSession.metadata?.hmsSessionId || hmsSessionId;
              serviceLogger.info('Retrieved session from Firestore by document ID', {
                sessionId,
                roomId,
                hmsSessionId
              });
            }
          }
        }
      } catch (firestoreError) {
        serviceLogger.logError(firestoreError as Error, {
          operation: 'getCallSession',
          sessionId
        });
      }
    } else {
      // Session found in memory, but we already checked Firestore above for latest HMS session ID
      serviceLogger.info('Session found in memory, using HMS session ID from Firestore if available', {
        sessionId,
        roomId,
        hmsSessionIdFromMemory: session.metadata?.hmsSessionId,
        hmsSessionIdFromFirestore: hmsSessionId
      });
    }

    // Validate we have roomId
    if (!roomId) {
      throwNotFoundError(`Session '${sessionId}' not found or missing roomId`);
    }

    // Determine the session ID to use in the path
    // CRITICAL: The webhook handler uses session_id from webhook (HMS session ID) directly
    // We need to use the same HMS session ID that recordings use
    // The HMS session ID is stored in metadata.hmsSessionId by webhooks
    let pathSessionId = hmsSessionId;
    
    // If we still don't have HMS session ID, we MUST query by roomId to find it
    // This is the same approach the webhook uses - it queries by roomId
    if (!pathSessionId && roomId) {
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore();
        
        // Query by roomId as document ID (sessions are stored with roomId as document ID)
        const docRef = db.collection('callSessions').doc(roomId);
        const doc = await docRef.get();
        
        if (doc.exists) {
          const sessionData = doc.data();
          pathSessionId = sessionData?.metadata?.hmsSessionId;
          
          if (pathSessionId) {
            serviceLogger.info('Found HMS session ID from roomId document query', {
              roomId,
              hmsSessionId: pathSessionId,
              documentId: doc.id
            });
          } else {
            // If not found in document, try querying by roomId field
            const sessionsRef = db.collection('callSessions');
            const roomQuerySnapshot = await sessionsRef.where('roomId', '==', roomId).limit(1).get();
            
            if (!roomQuerySnapshot.empty) {
              const roomDoc = roomQuerySnapshot.docs[0];
              const roomSessionData = roomDoc.data();
              pathSessionId = roomSessionData?.metadata?.hmsSessionId;
              
              if (pathSessionId) {
                serviceLogger.info('Found HMS session ID from roomId field query', {
                  roomId,
                  hmsSessionId: pathSessionId,
                  documentId: roomDoc.id
                });
              }
            }
          }
        }
      } catch (error) {
        serviceLogger.logError(error as Error, {
          operation: 'getHmsSessionIdFromRoomId',
          roomId
        });
      }
    }
    
    // If we STILL don't have HMS session ID, try to extract it from the recording URL
    // The recording path contains the HMS session ID: {roomId}/{hmsSessionId}/recording_*.mp4
    if (!pathSessionId && roomId) {
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore();
        const docRef = db.collection('callSessions').doc(roomId);
        const doc = await docRef.get();
        
        if (doc.exists) {
          const sessionData = doc.data();
          const recordingUrl = sessionData?.recording?.recordingUrl;
          
          // Extract HMS session ID from recording URL path
          // Format: {roomId}/{hmsSessionId}/recording_*.mp4
          if (recordingUrl && typeof recordingUrl === 'string') {
            // Handle both full URLs and relative paths
            let pathToParse = recordingUrl;
            
            // If it's a full URL, extract the path part
            try {
              const urlObj = new URL(recordingUrl);
              pathToParse = urlObj.pathname;
            } catch {
              // Not a URL, assume it's already a path
              pathToParse = recordingUrl;
            }
            
            // Remove leading slash if present
            pathToParse = pathToParse.replace(/^\/+/, '');
            
            // Split by '/' to get path segments
            const pathParts = pathToParse.split('/');
            
            // Find the segment that comes after roomId
            // Format: {roomId}/{hmsSessionId}/recording_*.mp4
            // Or: {roomId}/{hmsSessionId}/recording_*.mp4 (in GCS path format)
            const roomIdIndex = pathParts.findIndex(part => part === roomId);
            if (roomIdIndex >= 0 && roomIdIndex < pathParts.length - 1) {
              const potentialHmsSessionId = pathParts[roomIdIndex + 1];
              
              // Validate it's not the roomId and looks like an HMS session ID
              // HMS session IDs are typically 24-character hex strings
              if (potentialHmsSessionId && 
                  potentialHmsSessionId !== roomId && 
                  potentialHmsSessionId.length >= 20 &&
                  /^[a-f0-9]+$/i.test(potentialHmsSessionId)) {
                pathSessionId = potentialHmsSessionId;
                serviceLogger.info('Extracted HMS session ID from recording URL', {
                  roomId,
                  hmsSessionId: pathSessionId,
                  recordingUrl,
                  pathToParse
                });
              } else {
                serviceLogger.warn('Potential HMS session ID from recording URL failed validation', {
                  roomId,
                  potentialHmsSessionId,
                  recordingUrl
                });
              }
            } else {
              serviceLogger.warn('Could not parse HMS session ID from recording URL path', {
                roomId,
                recordingUrl,
                pathParts,
                roomIdIndex
              });
            }
          }
        }
      } catch (error) {
        serviceLogger.logError(error as Error, {
          operation: 'extractHmsSessionIdFromRecordingUrl',
          roomId
        });
      }
    }
    
    // If we STILL don't have HMS session ID, this is a critical issue
    // The webhook should have set it, but if it hasn't, we need to log this clearly
    if (!pathSessionId) {
      serviceLogger.error('CRITICAL: HMS session ID not found in Firestore', {
        originalSessionId: sessionId,
        roomId,
        note: 'Webhook may not have processed yet, or HMS session ID was not stored correctly. Using UUID sessionId as fallback - transcript will be in different location than recordings!'
      });
      pathSessionId = sessionId; // Fallback to UUID, but this is wrong
    }
    
    serviceLogger.info('Using session ID for path', {
      originalSessionId: sessionId,
      hmsSessionId: pathSessionId,
      roomId,
      usingHmsSessionId: pathSessionId !== sessionId,
      pathWillMatchRecordings: pathSessionId !== sessionId && pathSessionId !== roomId
    });

    // Generate destination path: {room_id}/{hms_session_id}/transcript.txt
    // This matches the format used by recordings: {room_id}/{session_id}/
    const destinationPath = `${roomId}/${pathSessionId}/transcript.txt`;

    // Upload to GCS
    const { uploadTextToGcs } = await import('./gcs-chunked.service');
    const gcsPath = await uploadTextToGcs(transcriptionText, destinationPath);

    // Update Firestore with transcription URL
    try {
      const { updateCallData } = await import('./firebase.service');
      await updateCallData(roomId, {
        transcription: {
          enabled: true,
          transcriptUrl: gcsPath,
          status: 'ready' as const,
          realTimeEnabled: false,
          uploadedAt: new Date()
        },
        updatedAt: new Date()
      } as any);
      
      serviceLogger.info('Updated Firestore with transcription URL', {
        sessionId,
        roomId,
        gcsPath
      });
    } catch (firebaseError) {
      serviceLogger.logError(firebaseError as Error, {
        operation: 'updateCallData',
        sessionId,
        roomId
      });
      // Don't fail the upload if Firestore update fails
    }

    serviceLogger.logBusinessEvent('transcription_uploaded', {
      sessionId,
      roomId,
      gcsPath,
      textLength: transcriptionText.length
    });

    // Generate AI summary from the live transcription
    // Fire and forget - don't block the response on summary generation
    (async () => {
      try {
        serviceLogger.info('Starting AI summary generation from live transcript', {
          sessionId,
          roomId,
          transcriptLength: transcriptionText.length
        });
        
        const { generateSummaryFromText } = await import('./summary.service');
        await generateSummaryFromText(transcriptionText, roomId);
        
        serviceLogger.info('Successfully generated AI summary from live transcript', {
          sessionId,
          roomId
        });
      } catch (summaryError) {
        serviceLogger.logError(summaryError as Error, {
          operation: 'generateSummaryFromLiveTranscript',
          sessionId,
          roomId,
          note: 'Summary generation failed but transcript was uploaded successfully'
        });
      }
    })();

    return {
      success: true,
      gcsPath
    };

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'uploadTranscription',
      sessionId
    });
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Clean up expired sessions
 */
export function cleanupExpiredSessions(): void {
  try {
    const now = new Date();
    const expiredSessionIds: string[] = [];

    serviceLogger.info('Starting session cleanup');

    for (const [sessionId, session] of activeSessions) {
      // Remove sessions older than 24 hours
      const ageHours = (now.getTime() - session.createdAt.getTime()) / (1000 * 60 * 60);
      
      if (ageHours > 24 || session.status === CallSessionStatus.CANCELLED) {
        expiredSessionIds.push(sessionId);
      }
    }

    expiredSessionIds.forEach(sessionId => {
      activeSessions.delete(sessionId);
      
      const timeout = sessionTimeouts.get(sessionId);
      if (timeout) {
        clearTimeout(timeout);
        sessionTimeouts.delete(sessionId);
      }
    });

    if (expiredSessionIds.length > 0) {
      serviceLogger.logBusinessEvent('sessions_cleaned_up', {
        expiredCount: expiredSessionIds.length,
        expiredSessionIds
      });
    } else {
      serviceLogger.info('No expired sessions to clean up');
    }

  } catch (error) {
    serviceLogger.logError(error as Error, {
      operation: 'cleanupExpiredSessions'
    });
  }
}

// Run cleanup every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000); 