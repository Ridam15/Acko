import { Router } from 'express';
import { 
  hmsWebhookHandler,
  generateAuthTokenHandler
} from '../controllers/call.controller';
import { isAuthenticated, isAuthorized } from '../../middleware/authMiddleware';

const router = Router();

/**
 * @swagger
 * /api/calls/generate-auth-token:
 *   post:
 *     summary: Generate HMS auth token for client SDKs
 *     description: |
 *       Generates a JWT authentication token for HMS client SDKs to join a specific room.
 *       The token includes user identification, room access, and role-based permissions.
 *       
 *       **Token Usage:**
 *       - Use the returned token with HMS React/Web/Mobile SDKs
 *       - Token includes user role and room access permissions
 *       - Optional expiration and timing controls available
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthTokenRequest'
 *           examples:
 *             basic:
 *               summary: Basic token generation
 *               value:
 *                 userId: "user_12345"
 *                 roomId: "68d05320252d7b52c526f900"
 *                 role: "participant"
 *             host_token:
 *               summary: Token for room host
 *               value:
 *                 userId: "host_789"
 *                 roomId: "68d05320252d7b52c526f900"
 *                 role: "host"
 *             advanced:
 *               summary: Token with custom expiration
 *               value:
 *                 userId: "user_456"
 *                 roomId: "68d05320252d7b52c526f900"
 *                 role: "moderator"
 *                 validForSeconds: 7200
 *                 issuedAt: 1695395400
 *     responses:
 *       200:
 *         description: Auth token generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/AuthTokenResponse'
 *             example:
 *               success: true
 *               message: "Auth token generated successfully"
 *               data:
 *                 authToken:
 *                   token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 userId: "user_12345"
 *                 roomId: "68d05320252d7b52c526f900"
 *                 role: "participant"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 message: "userId is required"
 *                 type: "ValidationError"
 *                 details:
 *                   field: "userId"
 *               timestamp: "2025-09-21T19:51:46.077Z"
 *               path: "/api/calls/generate-auth-token"
 *               method: "POST"
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Insufficient permissions (agent role required)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error or HMS service error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/generate-auth-token', 
  isAuthenticated,
  isAuthorized(['agent']),
  generateAuthTokenHandler
);

/**
 * @swagger
 * /api/calls/webhooks:
 *   post:
 *     summary: HMS webhook events handler
 *     description: |
 *       Receives and processes webhook events from HMS (100ms) servers.
 *       This endpoint handles various HMS events including:
 *       
 *       **Supported Events:**
 *       - `beam.recording.success` - Recording is ready for download
 *       - `recording.success` - Alternative recording completion event
 *       - `transcription.success` - Transcript is ready for download
 *       - `transcription.started.success` - Transcription has begun
 *       
 *       **Automated Processing:**
 *       - Downloads and stores recordings in Google Cloud Storage
 *       - Downloads and stores transcripts in Google Cloud Storage
 *       - Generates AI-powered call summaries using Google Gemini
 *       - Updates Firebase with session data and metadata
 *       
 *       **Note:** This is a public endpoint called by HMS servers - no authentication required.
 *     tags: [Webhooks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/HMSWebhookEvent'
 *           examples:
 *             recording_ready:
 *               summary: Recording ready event
 *               value:
 *                 type: "beam.recording.success"
 *                 id: "webhook_event_123"
 *                 timestamp: "2025-09-21T19:30:00.000Z"
 *                 data:
 *                   room_id: "68d05320252d7b52c526f900"
 *                   session_id: "session_123456"
 *                   recording_presigned_url: "https://hms-recordings.s3.amazonaws.com/recording.mp4?..."
 *             transcript_ready:
 *               summary: Transcript ready event
 *               value:
 *                 type: "transcription.success"
 *                 id: "webhook_event_456"
 *                 timestamp: "2025-09-21T19:35:00.000Z"
 *                 data:
 *                   room_id: "68d05320252d7b52c526f900"
 *                   session_id: "session_123456"
 *                   transcript_txt_presigned_url: "https://hms-transcripts.s3.amazonaws.com/transcript.txt?..."
 *     responses:
 *       200:
 *         description: Webhook event received and processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     event_type:
 *                       type: string
 *                       example: "beam.recording.success"
 *                     event_id:
 *                       type: string
 *                       example: "webhook_event_123"
 *             example:
 *               success: true
 *               message: "Webhook event received and processed"
 *               event_type: "beam.recording.success"
 *               event_id: "webhook_event_123"
 *       400:
 *         description: Invalid JSON in webhook payload
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: string
 *                   example: "Invalid JSON in webhook payload"
 */
router.post('/webhooks', hmsWebhookHandler);

export default router;