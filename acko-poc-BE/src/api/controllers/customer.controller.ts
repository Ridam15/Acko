import { Request, Response, NextFunction } from 'express';
import { createCallSession, joinLobby, getSession, getLobbyQueue, cancelSession, getDetailedLobbyStatus } from '../../services/session.service';
import logger from '../../utils/logger';

interface CreateCustomerSessionRequest {
  customerName: string;
  customerEmail?: string;
  customerPhoneNumber?: string;
  caseId?: string;
  department?: string;
  priority?: 'low' | 'medium' | 'high';
  enableRecording?: boolean;
  enableTranscription?: boolean;
}

interface JoinLobbyRequest {
  sessionId: string;
  customerName: string;
  customerEmail?: string;
}

/**
 * Create a new customer session
 */
export const createCallSessionHandler = async (
  req: Request<{}, {}, CreateCustomerSessionRequest>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhoneNumber,
      caseId,
      department = 'General Support',
      priority = 'medium',
      enableRecording = true,
      enableTranscription = true
    } = req.body;

    const customer = req.user;
    if (!customer) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Authentication required' } 
      });
    }

    logger.info(`Creating customer session for: ${customerName} by customer: ${customer.name} (${customer.email})`);

    // Create the call session
    const sessionData = await createCallSession({
      customerName,
      customerEmail: customerEmail || customer.email, // Use provided email or authenticated user's email
      customerPhoneNumber,
      caseId,
      department,
      priority,
      enableRecording,
      enableTranscription
    });

    res.status(201).json({
      success: true,
      message: 'Customer session created successfully',
      data: {
        session: sessionData.session,
        customerToken: sessionData.customerToken,
        customerName,
        roomCode: sessionData.session.roomCode
      }
    });

  } catch (error) {
    logger.error({ error }, 'Failed to create customer session');
    next(error);
  }
};

/**
 * Join the customer lobby
 */
export const joinLobbyHandler = async (
  req: Request<{}, {}, JoinLobbyRequest>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const { sessionId, customerName, customerEmail } = req.body;

    if (!sessionId || !customerName) {
      return res.status(400).json({
        success: false,
        error: { message: 'Session ID and customer name are required' }
      });
    }

    const customer = req.user;
    if (!customer) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Authentication required' } 
      });
    }

    logger.info(`Customer ${customerName} joining lobby for session: ${sessionId}`);

    // Join the lobby
    const lobbyData = await joinLobby({
      sessionId,
      customerName,
      customerEmail: customerEmail || customer.email // Use provided email or authenticated user's email
    });

    res.json({
      success: true,
      message: 'Successfully joined lobby',
      data: {
        session: lobbyData.session,
        sessionId,
        customerName,
        status: 'waiting_for_agent',
        joinedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error({ error }, 'Failed to join lobby');
    next(error);
  }
};

/**
 * Get lobby status for customer
 */
export const getLobbyStatusHandler = async (
  req: Request<{}, {}, {}, { sessionId: string }>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const { sessionId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: { message: 'Session ID is required' }
      });
    }

    const customer = req.user;
    if (!customer) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Authentication required' } 
      });
    }

    logger.info(`Getting lobby status for session: ${sessionId}`);

    // Get detailed lobby status with accurate position and wait time
    try {
      const detailedStatus = getDetailedLobbyStatus(sessionId);
      
      res.json({
        success: true,
        data: detailedStatus
      });
    } catch (error) {
      logger.error({ error }, `Error getting lobby status for session ${sessionId}`);
      // Fallback to waiting status if session not found
      res.json({
        success: true,
        data: {
          sessionId,
          status: 'waiting_for_agent',
          position: 1,
          estimatedWaitTime: '2-5 minutes',
          lastUpdated: new Date().toISOString(),
          sessionStatus: 'not_found'
        }
      });
    }

  } catch (error) {
    logger.error({ error }, 'Failed to get lobby status');
    next(error);
  }
};

/**
 * Create a new customer session (Mobile App - No Auth Required)
 */
export const createCallSessionHandlerMobile = async (
  req: Request<{}, {}, CreateCustomerSessionRequest>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhoneNumber,
      caseId,
      department = 'General Support',
      priority = 'medium',
      enableRecording = true,
      enableTranscription = true
    } = req.body;

    logger.info(`Creating mobile customer session for: ${customerName}`);

    const sessionData = await createCallSession({
      customerName,
      customerEmail,
      customerPhoneNumber,
      caseId,
      department,
      priority,
      enableRecording,
      enableTranscription
    });

    res.status(201).json({
      success: true,
      message: 'Customer session created successfully',
      data: sessionData
    });

  } catch (error) {
    logger.error('Error in createCallSessionHandlerMobile:');
    logger.error(error);
    next(error);
  }
};

/**
 * Customer joins the lobby (Mobile - No Auth Required)
 */
export const joinLobbyHandlerMobile = async (
  req: Request<{}, {}, JoinLobbyRequest>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const { sessionId, customerName, customerEmail } = req.body;

    logger.info(`Mobile customer ${customerName} joining lobby for session: ${sessionId}`);

    const lobbyData = await joinLobby({
      sessionId,
      customerName,
      customerEmail
    });

    res.json({
      success: true,
      message: 'Successfully joined lobby',
      data: lobbyData
    });

  } catch (error) {
    logger.error('Error in joinLobbyHandlerMobile:');
    logger.error(error);
    next(error);
  }
};

/**
 * Get lobby status for customer (Mobile - No Auth Required)
 */
export const getLobbyStatusHandlerMobile = async (
  req: Request<{}, {}, {}, { sessionId: string }>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const { sessionId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: { message: 'Session ID is required' }
      });
    }

    logger.info(`Getting mobile lobby status for session: ${sessionId}`);

    // Get detailed lobby status with accurate position and wait time
    try {
      const detailedStatus = getDetailedLobbyStatus(sessionId);
      
      res.json({
        success: true,
        data: detailedStatus
      });
    } catch (error) {
      logger.error({ error }, `Error getting lobby status for session ${sessionId} (Mobile)`);
      // Fallback to waiting status if session not found
      res.json({
        success: true,
        data: {
          sessionId,
          status: 'waiting_for_agent',
          position: 1,
          estimatedWaitTime: '2-5 minutes',
          lastUpdated: new Date().toISOString(),
          sessionStatus: 'not_found'
        }
      });
    }

  } catch (error) {
    logger.error('Error in getLobbyStatusHandlerMobile:');
    logger.error(error);
    next(error);
  }
};

/**
 * Cancel a session (Mobile App - No Auth Required)
 */
export const cancelSessionHandlerMobile = async (
  req: Request<{}, {}, { sessionId: string; reason: string }>, 
  res: Response, 
  next: NextFunction
) => {
  try {
    const { sessionId, reason } = req.body;

    if (!sessionId?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Session ID is required' }
      });
    }

    if (!reason?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Reason is required' }
      });
    }

    logger.info(`Mobile customer cancelling session: ${sessionId}, reason: ${reason}`);

    const result = await cancelSession(sessionId, reason);

    res.json({
      success: true,
      message: 'Session cancelled successfully',
      data: result
    });

  } catch (error) {
    logger.error('Error in cancelSessionHandlerMobile:');
    logger.error(error);
    next(error);
  }
};
