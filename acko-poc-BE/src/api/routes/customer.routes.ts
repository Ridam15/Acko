import { Router } from 'express';
import { 
  createCallSessionHandlerMobile,
  joinLobbyHandlerMobile,
  getLobbyStatusHandlerMobile,
  cancelSessionHandlerMobile
} from '../controllers/customer.controller';

const router = Router();

/**
 * @swagger
 * /api/customer/sessions/mobile:
 *   post:
 *     summary: Create a new customer session (Mobile App - No Auth Required)
 *     tags: [Customer APIs - Mobile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerName
 *             properties:
 *               customerName:
 *                 type: string
 *                 description: Customer's name
 *               customerPhoneNumber:
 *                 type: string
 *                 description: Customer's phone number
 *               caseId:
 *                 type: string
 *                 description: Case ID for tracking
 *               department:
 *                 type: string
 *                 description: Department for routing
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 description: Priority level
 *               enableRecording:
 *                 type: boolean
 *                 description: Enable call recording
 *               enableTranscription:
 *                 type: boolean
 *                 description: Enable call transcription
 *     responses:
 *       201:
 *         description: Session created successfully
 *       400:
 *         description: Invalid request data
 */
router.post('/sessions/mobile', createCallSessionHandlerMobile);

/**
 * @swagger
 * /api/customer/sessions/mobile/join-lobby:
 *   post:
 *     summary: Join the customer lobby (Mobile App - No Auth Required)
 *     tags: [Customer APIs - Mobile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *               - customerName
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: Session ID
 *               customerName:
 *                 type: string
 *                 description: Customer's name
 *     responses:
 *       200:
 *         description: Successfully joined lobby
 *       400:
 *         description: Invalid request data
 */
router.post('/sessions/mobile/join-lobby', joinLobbyHandlerMobile);

/**
 * @swagger
 * /api/customer/sessions/mobile/lobby/status:
 *   get:
 *     summary: Get lobby status for customer (Mobile App - No Auth Required)
 *     tags: [Customer APIs - Mobile]
 *     parameters:
 *       - in: query
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Lobby status retrieved
 */
router.get('/sessions/mobile/lobby/status', getLobbyStatusHandlerMobile);

/**
 * @swagger
 * /api/customer/sessions/mobile/cancel:
 *   post:
 *     summary: Cancel a session (Mobile App - No Auth Required)
 *     tags: [Customer APIs - Mobile]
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
router.post('/sessions/mobile/cancel', cancelSessionHandlerMobile);

export default router;
