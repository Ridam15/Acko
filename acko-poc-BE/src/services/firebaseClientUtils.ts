import { firebaseAuth, firestoreDB } from '../config/firebase';
import logger from '../utils/logger';

// User profile interface
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'agent' | 'customer';
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * Sign in a user with email and password (Admin SDK - for server-side verification)
 * Note: This is for server-side token verification, not client-side authentication
 */
export async function verifyUserToken(idToken: string): Promise<any> {
  try {
    const decodedToken = await firebaseAuth.verifyIdToken(idToken);
    logger.info(`User token verified: ${decodedToken.email}`);
    return decodedToken;
  } catch (error) {
    logger.error({ error }, `Failed to verify user token`);
    throw error;
  }
}

/**
 * Create a new user with email and password (Admin SDK)
 */
export async function createUserAccount(email: string, password: string, displayName?: string): Promise<any> {
  try {
    const userRecord = await firebaseAuth.createUser({
      email,
      password,
      displayName
    });
    logger.info(`User created: ${email}`);
    return userRecord;
  } catch (error) {
    logger.error({ error }, `Failed to create user: ${email}`);
    throw error;
  }
}

/**
 * Get user by UID (Admin SDK)
 */
export async function getUserByUid(uid: string): Promise<any> {
  try {
    const userRecord = await firebaseAuth.getUser(uid);
    logger.info(`User retrieved: ${userRecord.email}`);
    return userRecord;
  } catch (error) {
    logger.error({ error }, `Failed to get user: ${uid}`);
    throw error;
  }
}

/**
 * Create a user profile in Firestore (Admin SDK)
 */
export async function createUserProfile(
  uid: string,
  name: string,
  email: string,
  role: 'agent' | 'customer'
): Promise<UserProfile> {
  try {
    const userProfile: UserProfile = {
      uid,
      name,
      email,
      role,
      createdAt: new Date()
    };

    await firestoreDB.collection('users').doc(uid).set(userProfile);
    logger.info(`User profile created: ${email} (${role})`);
    
    return userProfile;
  } catch (error) {
    logger.error({ error }, `Failed to create user profile: ${email}`);
    throw error;
  }
}

/**
 * Get user profile from Firestore (Admin SDK)
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const userDoc = await firestoreDB.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      logger.warn(`User profile not found: ${uid}`);
      return null;
    }

    const userData = userDoc.data();
    return {
      uid: userDoc.id,
      name: userData?.name || '',
      email: userData?.email || '',
      role: userData?.role || 'customer',
      createdAt: userData?.createdAt?.toDate() || new Date(),
      updatedAt: userData?.updatedAt?.toDate()
    };
  } catch (error) {
    logger.error({ error }, `Failed to get user profile: ${uid}`);
    throw error;
  }
}

/**
 * Update user profile in Firestore (Admin SDK)
 */
export async function updateUserProfile(
  uid: string,
  updates: Partial<Omit<UserProfile, 'uid' | 'createdAt'>>
): Promise<void> {
  try {
    const updateData = {
      ...updates,
      updatedAt: new Date()
    };

    await firestoreDB.collection('users').doc(uid).update(updateData);
    logger.info(`User profile updated: ${uid}`);
  } catch (error) {
    logger.error({ error }, `Failed to update user profile: ${uid}`);
    throw error;
  }
}

/**
 * Get all users by role (Admin SDK)
 */
export async function getUsersByRole(role: 'agent' | 'customer'): Promise<UserProfile[]> {
  try {
    const usersQuery = firestoreDB.collection('users').where('role', '==', role);
    const querySnapshot = await usersQuery.get();
    const users: UserProfile[] = [];
    
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      users.push({
        uid: doc.id,
        name: userData?.name || '',
        email: userData?.email || '',
        role: userData?.role || 'customer',
        createdAt: userData?.createdAt?.toDate() || new Date(),
        updatedAt: userData?.updatedAt?.toDate()
      });
    });

    logger.info(`Found ${users.length} users with role: ${role}`);
    return users;
  } catch (error) {
    logger.error({ error }, `Failed to get users by role: ${role}`);
    throw error;
  }
}

/**
 * Generate password reset link (Admin SDK)
 */
export async function generateUserPasswordResetLink(email: string): Promise<string> {
  try {
    const resetLink = await firebaseAuth.generatePasswordResetLink(email);
    logger.info(`Password reset link generated for: ${email}`);
    return resetLink;
  } catch (error) {
    logger.error({ error }, `Failed to generate password reset link for: ${email}`);
    throw error;
  }
}
