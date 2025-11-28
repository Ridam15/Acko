import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { 
  getUserProfile,
  getUsersByRole,
  verifyUserToken
} from '../../services/firebaseClientUtils';
import { firestoreDB } from '../../config/firebase';
import { isAuthenticated, isAuthorized } from '../../middleware/authMiddleware';
import logger from '../../utils/logger';

const router = Router();

/**
 * @swagger
 * /api/firebase/signin:
 *   post:
 *     summary: Sign in with Firebase Client SDK
 *     tags: [Firebase Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: User signed in successfully
 *       400:
 *         description: Invalid credentials
 *       500:
 *         description: Server error
 */
router.post('/signin', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email and password are required' }
      });
    }

    // Check if user exists in Firestore by email
    const usersSnapshot = await firestoreDB.collection('users').where('email', '==', email).get();
    
    if (usersSnapshot.empty) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid credentials' }
      });
    }

    const userDoc = usersSnapshot.docs[0];
    const userData = userDoc.data();
    
    // Validate password if it exists in Firestore (for users created with bcrypt)
    if (userData.passwordHash) {
      const isPasswordValid = await bcrypt.compare(password, userData.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: { message: 'Invalid credentials' }
        });
      }
    } else {
      // For users created with Firebase Auth, we need to verify with Firebase Auth
      // For now, we'll accept any password for Firebase Auth users (POC behavior)
      logger.warn(`User ${email} was created with Firebase Auth, password validation skipped for POC`);
    }
    
    // Create a mock token for now (in production, use proper JWT)
    const mockToken = `mock_token_${Date.now()}_${userDoc.id}`;

    res.json({
      success: true,
      message: 'User signed in successfully',
      data: {
        user: {
          uid: userDoc.id,
          email: userData.email,
          emailVerified: true
        },
        profile: {
          uid: userDoc.id,
          name: userData.name,
          email: userData.email,
          role: userData.role,
          createdAt: userData.createdAt
        },
        token: mockToken
      }
    });

  } catch (error) {
    logger.error({ error }, 'Sign in failed');
    res.status(400).json({
      success: false,
      error: { message: 'Invalid credentials' }
    });
  }
});

/**
 * @swagger
 * /api/firebase/verify-token:
 *   post:
 *     summary: Verify Firebase ID token and get user profile
 *     tags: [Firebase Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idToken
 *             properties:
 *               idToken:
 *                 type: string
 *                 description: Firebase ID token from client
 *     responses:
 *       200:
 *         description: Token verified successfully
 *       400:
 *         description: Invalid token
 *       500:
 *         description: Server error
 */
router.post('/verify-token', async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        error: { message: 'ID token is required' }
      });
    }

    // Verify the Firebase ID token
    const decodedToken = await verifyUserToken(idToken);
    
    // Get user profile from Firestore
    let userProfile = await getUserProfile(decodedToken.uid);
    
    if (!userProfile) {
      // If user profile doesn't exist, try to find by email
      const usersSnapshot = await firestoreDB.collection('users').where('email', '==', decodedToken.email).get();
      
      if (!usersSnapshot.empty) {
        // User exists in Firestore with different UID, create a new profile for the Firebase Auth UID
        const existingUserDoc = usersSnapshot.docs[0];
        const existingUserData = existingUserDoc.data();
        
        // Create a new user profile with the Firebase Auth UID
        const newUserProfile = {
          uid: decodedToken.uid,
          name: decodedToken.name || existingUserData.name || decodedToken.email.split('@')[0],
          email: decodedToken.email,
          role: (existingUserData.role as 'agent' | 'customer') || 'agent', // Default to agent for web users
          createdAt: new Date()
        };
        
        await firestoreDB.collection('users').doc(decodedToken.uid).set(newUserProfile);
        logger.info(`Created user profile for Firebase Auth UID: ${decodedToken.uid}`);
        
        userProfile = newUserProfile;
      } else {
        // User doesn't exist in Firestore at all, create a new profile
        const newUserProfile = {
          uid: decodedToken.uid,
          name: decodedToken.name || decodedToken.email.split('@')[0],
          email: decodedToken.email,
          role: 'agent' as 'agent' | 'customer', // Default to agent for web users
          createdAt: new Date()
        };
        
        await firestoreDB.collection('users').doc(decodedToken.uid).set(newUserProfile);
        logger.info(`Created new user profile: ${decodedToken.email}`);
        
        userProfile = newUserProfile;
      }
    }

    if (!userProfile) {
      return res.status(500).json({
        success: false,
        error: { message: 'Failed to create or retrieve user profile' }
      });
    }

    res.json({
      success: true,
      message: 'Token verified successfully',
      data: {
        user: {
          uid: decodedToken.uid,
          email: decodedToken.email,
          emailVerified: decodedToken.email_verified
        },
        profile: {
          uid: userProfile.uid,
          name: userProfile.name,
          email: userProfile.email,
          role: userProfile.role,
          createdAt: userProfile.createdAt
        },
        token: idToken
      }
    });

  } catch (error) {
    logger.error({ error }, 'Token verification failed');
    res.status(400).json({
      success: false,
      error: { message: 'Invalid token' }
    });
  }
});

/**
 * @swagger
 * /api/firebase/signup:
 *   post:
 *     summary: Create user profile in Firestore (after Firebase Auth user creation)
 *     tags: [Firebase Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - name
 *               - role
 *               - uid
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               name:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [agent, customer]
 *               uid:
 *                 type: string
 *                 description: Firebase Auth UID
 *     responses:
 *       201:
 *         description: User profile created successfully
 *       400:
 *         description: Invalid data
 *       500:
 *         description: Server error
 */
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, name, role, uid } = req.body;

    if (!email || !name || !role || !uid) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email, name, role, and uid are required' }
      });
    }

    if (!['agent', 'customer'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Role must be either "agent" or "customer"' }
      });
    }

    // Check if user already exists
    const existingUserSnapshot = await firestoreDB.collection('users').where('email', '==', email).get();
    if (!existingUserSnapshot.empty) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email already exists' }
      });
    }
    
    // Create user profile in Firestore
    const userProfile = {
      uid,
      name,
      email,
      role: role as 'agent' | 'customer',
      createdAt: new Date()
    };

    await firestoreDB.collection('users').doc(uid).set(userProfile);
    logger.info(`User profile created: ${email} (${role})`);

    res.status(201).json({
      success: true,
      message: 'User profile created successfully',
      data: {
        user: {
          uid: uid,
          email: email,
          emailVerified: true
        },
        profile: {
          uid: uid,
          name: name,
          email: email,
          role: role,
          createdAt: userProfile.createdAt
        }
      }
    });

  } catch (error) {
    logger.error({ error }, 'Sign up failed');
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create user profile' }
    });
  }
});

/**
 * @swagger
 * /api/firebase/mobile/signup:
 *   post:
 *     summary: Create user for mobile app (with password storage)
 *     tags: [Firebase Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *               - role
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [agent, customer]
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Invalid data
 *       500:
 *         description: Server error
 */
router.post('/mobile/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email, password, name, and role are required' }
      });
    }

    if (!['agent', 'customer'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Role must be either "agent" or "customer"' }
      });
    }

    // Check if user already exists
    const existingUserSnapshot = await firestoreDB.collection('users').where('email', '==', email).get();
    if (!existingUserSnapshot.empty) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email already exists' }
      });
    }

    // Hash the password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    // Generate a unique UID for the user
    const uid = `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    
    // Create user profile in Firestore with hashed password
    const userProfile = {
      uid,
      name,
      email,
      role: role as 'agent' | 'customer',
      passwordHash, // Store the hashed password for mobile auth
      createdAt: new Date()
    };

    await firestoreDB.collection('users').doc(uid).set(userProfile);
    logger.info(`Mobile user profile created: ${email} (${role})`);

    // Create a token for mobile authentication
    const mobileToken = `mobile_token_${Date.now()}_${uid}`;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        user: {
          uid: uid,
          email: email,
          emailVerified: true
        },
        profile: {
          uid: uid,
          name: name,
          email: email,
          role: role,
          createdAt: userProfile.createdAt
        },
        token: mobileToken
      }
    });

  } catch (error) {
    logger.error({ error }, 'Mobile sign up failed');
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create user' }
    });
  }
});

/**
 * @swagger
 * /api/firebase/current-user:
 *   get:
 *     summary: Get current user information
 *     tags: [Firebase Client]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Current user information
 *       401:
 *         description: Not authenticated
 */
router.get('/current-user', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const userProfile = await getUserProfile(req.user!.uid);

    res.json({
      success: true,
      data: {
        user: req.user ? {
          uid: req.user.uid,
          email: req.user.email,
          emailVerified: true
        } : null,
        profile: userProfile
      }
    });

  } catch (error) {
    logger.error({ error }, 'Failed to get current user');
    res.status(500).json({
      success: false,
      error: { message: 'Failed to get current user' }
    });
  }
});


export default router;
