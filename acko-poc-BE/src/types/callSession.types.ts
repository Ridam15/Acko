// Removed unused import

// Call session status enumeration for tracking session lifecycle
export enum CallSessionStatus {
  LOBBY = 'lobby',           // Customer waiting in virtual lobby
  ACTIVE = 'active',         // Call is ongoing
  ENDED = 'ended',           // Call has ended
  CANCELLED = 'cancelled'    // Call was cancelled before starting
}

// Participant role enumeration
export enum ParticipantRole {
  AGENT = 'agent',
  CUSTOMER = 'customer'
}

// Participant information interface
export interface Participant {
  id: string;
  name: string;
  email?: string; // Add email field for participants
  role: ParticipantRole;
  joinedAt?: Date;
  leftAt?: Date;
  isConnected: boolean;
}

// Extended call session interface
export interface CallSession {
  id: string;
  roomId: string;
  roomCode: string;
  roomName: string;
  status: CallSessionStatus;
  customerName: string;
  agentName?: string;
  participants: Participant[];
  lobby: {
    customerWaitingAt?: Date;
    maxWaitTimeMinutes: number;
  };
  call: {
    startedAt?: Date;
    endedAt?: Date;
    duration?: number; // in seconds
  };
  recording: {
    enabled: boolean;
    recordingId?: string;
    recordingUrl?: string;
    status?: 'pending' | 'ready' | 'failed';
  };
  transcription: {
    enabled: boolean;
    transcriptUrl?: string;
    status?: 'pending' | 'ready' | 'failed';
    realTimeEnabled: boolean;
  };
  summary: {
    content?: string;
    generatedAt?: Date;
    status?: 'pending' | 'ready' | 'failed';
  };
  metadata: {
    customerEmail?: string;
    customerPhoneNumber?: string;
    caseId?: string;
    department?: string;
    priority?: 'low' | 'medium' | 'high';
    tags?: string[];
    hmsSessionId?: string; // HMS session ID for linking webhook data
    cancellationReason?: string; // Reason for session cancellation
    cancelledAt?: Date; // When the session was cancelled
  };
  createdAt: Date;
  updatedAt: Date;
}

// Request interfaces for API endpoints
export interface CreateCallSessionRequest {
  customerName: string;
  customerEmail?: string; // Add customer email field
  customerPhoneNumber?: string;
  caseId?: string;
  department?: string;
  priority?: 'low' | 'medium' | 'high';
  maxWaitTimeMinutes?: number;
  enableRecording?: boolean;
  enableTranscription?: boolean;
}

export interface JoinLobbyRequest {
  sessionId: string;
  customerName: string;
  customerEmail?: string; // Add customer email field
}

export interface StartCallRequest {
  sessionId: string;
  agentName: string;
  agentEmail?: string; // Add agent email field
}

export interface EndCallRequest {
  sessionId: string;
  reason?: string;
}

// Partial update type for sessions
export type CallSessionUpdate = Partial<Omit<CallSession, 'id' | 'createdAt'>>;

// Response interfaces
export interface CallSessionResponse {
  session: CallSession;
  customerToken?: string;
  agentToken?: string;
}

export interface LobbyStatusResponse {
  sessionId: string;
  status: CallSessionStatus;
  waitingTime: number; // in seconds
  estimatedWaitTime?: number; // in seconds
  position?: number; // position in queue
}