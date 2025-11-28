import { Router } from 'express';
import {
  startCallHandler,
  endCallHandler,
  getSessionHandler,
  getActiveSessionsHandler,
  getLobbyQueueHandler,
  cancelSessionHandler,
  uploadTranscriptionHandler
} from '../controllers/session.controller';
import { isAuthenticated, isAuthorized } from '../../middleware/authMiddleware';

const router = Router();

/**
 * @swagger
 * /api/sessions/start-call:
 *   post:
 *     summary: Agent starts the call (move from lobby to active)
 *     tags: [Sessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - agentName
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Session ID
 *               agentName:
 *                 type: string
 *                 description: Agent name
 *     responses:
 *       200:
 *         description: Call started successfully
 *       400:
 *         description: Invalid request or session not in lobby state
 *       404:
 *         description: Session not found
 *       500:
 *         description: Server error
 */
router.post('/start-call', 
  isAuthenticated,
  isAuthorized(['agent']),
  startCallHandler
);

/**
 * @swagger
 * /api/sessions/end-call:
 *   post:
 *     summary: End the call
 *     tags: [Sessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Session ID
 *               reason:
 *                 type: string
 *                 description: Reason for ending the call
 *     responses:
 *       200:
 *         description: Call ended successfully
 *       400:
 *         description: Invalid request or session not active
 *       404:
 *         description: Session not found
 *       500:
 *         description: Server error
 */
router.post('/end-call', endCallHandler);

/**
 * @swagger
 * /api/sessions/{sessionId}:
 *   get:
 *     summary: Get session details by ID
 *     tags: [Sessions]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Session details retrieved successfully
 *       404:
 *         description: Session not found
 *       500:
 *         description: Server error
 */
router.get('/:sessionId', getSessionHandler);

/**
 * @swagger
 * /api/sessions:
 *   get:
 *     summary: Get all active sessions (for agent dashboard)
 *     tags: [Sessions]
 *     responses:
 *       200:
 *         description: Active sessions retrieved successfully
 *       500:
 *         description: Server error
 */
router.get('/', 
  isAuthenticated,
  isAuthorized(['agent']),
  getActiveSessionsHandler
);

/**
 * @swagger
 * /api/sessions/lobby/queue:
 *   get:
 *     summary: Get lobby queue (sessions waiting for agent)
 *     tags: [Sessions]
 *     responses:
 *       200:
 *         description: Lobby queue retrieved successfully
 *       500:
 *         description: Server error
 */
router.get('/lobby/queue', 
  isAuthenticated,
  isAuthorized(['agent']),
  getLobbyQueueHandler
);

/**
 * @swagger
 * /api/sessions/cancel:
 *   post:
 *     summary: Cancel a session (customer or agent initiated)
 *     tags: [Sessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - reason
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Session ID to cancel
 *               reason:
 *                 type: string
 *                 enum: [customer_cancelled, agent_cancelled]
 *                 description: Reason for cancellation
 *     responses:
 *       200:
 *         description: Session cancelled successfully
 *       400:
 *         description: Invalid request or session cannot be cancelled
 *       404:
 *         description: Session not found
 *       500:
 *         description: Server error
 */
router.post('/cancel', cancelSessionHandler);

/**
 * @swagger
 * /api/sessions/upload-transcription:
 *   post:
 *     summary: Upload transcription text to GCS
 *     tags: [Sessions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - transcriptionText
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Session ID
 *               transcriptionText:
 *                 type: string
 *                 description: Transcription text content
 *     responses:
 *       200:
 *         description: Transcription uploaded successfully
 *       400:
 *         description: Invalid request
 *       404:
 *         description: Session not found
 *       500:
 *         description: Server error or GCS upload failed
 */
router.post('/upload-transcription', uploadTranscriptionHandler);

export default router;
