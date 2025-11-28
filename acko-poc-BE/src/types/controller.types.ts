export interface CreateRoomRequest {
  name: string;
  description?: string;
  template_id?: string;
  recording_info?: {
    enabled: boolean;
    upload_info?: {
      type: string;
      location: string;
      prefix?: string;
      options?: {
        region: string;
      };
      credentials?: {
        key: string;
        secret: string;
      };
    };
  };
}

export interface UpdateRoomRequest {
  name?: string;
  description?: string;
  recording_info?: {
    enabled: boolean;
    upload_info?: {
      type: string;
      location: string;
      prefix?: string;
      options?: {
        region: string;
      };
      credentials?: {
        key: string;
        secret: string;
      };
    };
  };
}

export interface GenerateAuthTokenRequest {
  userId: string;
  roomId: string;
  role: string;
  issuedAt?: number;
  notValidBefore?: number;
  validForSeconds?: number;
}

export interface HMSWebhookEvent {
  type: string;
  id: string;
  timestamp: string;
  data: {
    session_id?: string;
    room_id?: string;
    recording_id?: string;
    location?: string;
    size?: number;
    duration?: number;
    status?: string;
    recording_presigned_url?: string;
    transcript_txt_presigned_url?: string;
    [key: string]: any;
  };
}

export interface UpdateCallSessionSummaryRequest {
  summaryText: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: {
    message: string;
    type: string;
    details?: any;
  };
}