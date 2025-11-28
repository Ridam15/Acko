import { Request, Response, NextFunction } from 'express';
import { firebaseAuth } from '../config/firebase';
import { getUserProfile } from '../services/firestoreService';
import logger from '../utils/logger';

// Extend the Request interface to include user information
declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        name: string;
        email: string;
        role: 'agent' | 'customer';
        [key: string]: any;
      };
    }
  }
}

/**
 * Authentication middleware to verify Firebase ID tokens
 * Extracts the Bearer token from the Authorization header and verifies it using Firebase Auth
 * On successful verification, fetches the user's full profile from Firestore
 */
export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Extract the Bearer token from the Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Authorization header with Bearer token is required',
          type: 'AuthenticationError'
        },
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      });
    }

    const token = authHeader.split(' ')[1]; // Extract token after 'Bearer '
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Bearer token is required',
          type: 'AuthenticationError'
        },
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      });
    }

    // Verify the Firebase ID token
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    // Fetch the user's full profile from Firestore
    const userProfile = await getUserProfile(uid);
    
    if (!userProfile) {
      return res.status(403).json({
        success: false,
        error: {
          message: 'User profile not found in database',
          type: 'AuthenticationError'
        },
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      });
    }

    // Attach the complete user profile to the request
    req.user = {
      uid: userProfile.uid,
      name: userProfile.name,
      email: userProfile.email,
      role: userProfile.role
    };

    logger.info(`User authenticated: ${userProfile.email} (${userProfile.role})`);
    next();

  } catch (error) {
    logger.error({ error }, 'Authentication error');
    
    // Handle specific Firebase Auth errors
    if (error instanceof Error) {
      if (error.message.includes('Token expired')) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Token has expired',
            type: 'AuthenticationError'
          },
          timestamp: new Date().toISOString(),
          path: req.path,
          method: req.method
        });
      }
      
      if (error.message.includes('Invalid token')) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Invalid token',
            type: 'AuthenticationError'
          },
          timestamp: new Date().toISOString(),
          path: req.path,
          method: req.method
        });
      }
    }

    return res.status(401).json({
      success: false,
      error: {
        message: 'Authentication failed',
        type: 'AuthenticationError'
      },
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method
    });
  }
};

/**
 * Authorization middleware to check if user has required roles
 * This is a higher-order function that accepts an array of allowed roles
 * @param roles - Array of allowed roles
 * @returns Middleware function
 */
export const isAuthorized = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Authentication required',
            type: 'AuthenticationError'
          },
          timestamp: new Date().toISOString(),
          path: req.path,
          method: req.method
        });
      }

      // Check if user's role is in the allowed roles
      if (!roles.includes(req.user.role)) {
        logger.warn(`Access denied for user ${req.user.email} with role ${req.user.role}. Required roles: ${roles.join(', ')}`);
        
        return res.status(403).json({
          success: false,
          error: {
            message: `Access denied. Required roles: ${roles.join(', ')}`,
            type: 'AuthorizationError'
          },
          timestamp: new Date().toISOString(),
          path: req.path,
          method: req.method
        });
      }

      logger.info(`User authorized: ${req.user.email} (${req.user.role})`);
      next();

    } catch (error) {
      logger.error({ error }, 'Authorization error');
      return res.status(500).json({
        success: false,
        error: {
          message: 'Authorization check failed',
          type: 'AuthorizationError'
        },
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method
      });
    }
  };
};
