import { Request, Response, NextFunction } from 'express';
import jwt, { type JwtPayload, type Secret } from 'jsonwebtoken';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { IUser } from '../models/User.js';
import User from '../models/User.js';
import { firebaseAdminAuth } from '../config/firebaseAdmin.js';
import { ensureAdminRoleForEmail } from '../utils/adminAccess.js';

export interface AuthRequest extends Request {
  userId?: string;
  firebaseUid?: string;
  firebaseToken?: DecodedIdToken;
  user?: IUser;
}

interface AuthTokenPayload extends JwtPayload {
  userId: string;
}

interface FirebaseTokenPayload extends JwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  user_id?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

const getSecret = (): Secret => process.env.JWT_SECRET || 'secret';

const getUserIdFromToken = (token: string): string | null => {
  const decoded = jwt.verify(token, getSecret());
  if (typeof decoded === 'string' || !('userId' in decoded)) {
    return null;
  }

  return (decoded as AuthTokenPayload).userId;
};

const getBearerToken = (req: AuthRequest): string | null => {
  const [scheme, token] = req.headers.authorization?.split(' ') || [];
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
};

const isFirebaseIdToken = (token: string) => {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string') return false;

  const payload = decoded as FirebaseTokenPayload;
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;

  return Boolean(
    projectId &&
      payload.aud === projectId &&
      payload.iss === `https://securetoken.google.com/${projectId}`
  );
};

const getDecodedFirebasePayload = (token: string): FirebaseTokenPayload | null => {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string') return null;
  return decoded as FirebaseTokenPayload;
};

const canUseLocalFirebaseFallback = () => {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_UNVERIFIED_FIREBASE_TOKENS === 'true'
  );
};

const decodeFirebaseTokenForLocalDev = (token: string): DecodedIdToken | null => {
  if (!canUseLocalFirebaseFallback() || !isFirebaseIdToken(token)) return null;

  const payload = getDecodedFirebasePayload(token);
  const nowInSeconds = Math.floor(Date.now() / 1000);

  if (!payload?.exp || payload.exp <= nowInSeconds) {
    return null;
  }

  const uid = payload.user_id || payload.sub;
  if (!uid || !payload.email) {
    return null;
  }

  console.warn('Using local development Firebase token fallback. Configure Firebase Admin credentials before production.');

  return {
    ...payload,
    uid,
    email: payload.email,
    email_verified: payload.email_verified || false,
    name: payload.name,
    picture: payload.picture,
  } as unknown as DecodedIdToken;
};

const getDisplayName = (decodedToken: DecodedIdToken) => {
  return decodedToken.name || decodedToken.email?.split('@')[0] || 'Firebase User';
};

export const syncFirebaseUser = async (decodedToken: DecodedIdToken) => {
  const email = decodedToken.email?.toLowerCase();

  if (!email) {
    throw new Error('Firebase token does not include an email address');
  }

  const existingByFirebaseUid = await User.findOne({ firebaseUid: decodedToken.uid });
  if (existingByFirebaseUid) {
    existingByFirebaseUid.role = existingByFirebaseUid.role || 'athlete';
    await ensureAdminRoleForEmail(existingByFirebaseUid);
    await existingByFirebaseUid.save();
    return existingByFirebaseUid;
  }

  const existingByEmail = await User.findOne({ email });
  if (existingByEmail) {
    existingByEmail.firebaseUid = decodedToken.uid;
    existingByEmail.name = existingByEmail.name || getDisplayName(decodedToken);
    existingByEmail.profilePicture = existingByEmail.profilePicture || decodedToken.picture;
    existingByEmail.isVerified = decodedToken.email_verified || existingByEmail.isVerified;
    await ensureAdminRoleForEmail(existingByEmail);
    await existingByEmail.save();
    return existingByEmail;
  }

  return User.create({
    firebaseUid: decodedToken.uid,
    name: getDisplayName(decodedToken),
    email,
    password: `firebase:${decodedToken.uid}`,
    profilePicture: decodedToken.picture,
    isVerified: decodedToken.email_verified || false,
    role: 'athlete',
    sports: [],
  });
};

const authenticateFirebaseToken = async (req: AuthRequest, token: string) => {
  let decodedToken: DecodedIdToken;

  try {
    decodedToken = await firebaseAdminAuth.verifyIdToken(token);
  } catch (error) {
    const localDecodedToken = decodeFirebaseTokenForLocalDev(token);
    if (!localDecodedToken) {
      throw error;
    }
    decodedToken = localDecodedToken;
  }

  const user = await syncFirebaseUser(decodedToken);

  req.firebaseUid = decodedToken.uid;
  req.firebaseToken = decodedToken;
  req.user = user;
  req.userId = user._id.toString();
};

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = getBearerToken(req);

  if (!token) {
    res.status(401).json({ success: false, message: 'No token provided' });
    return;
  }

  try {
    await authenticateFirebaseToken(req, token);
    next();
  } catch (firebaseError) {
    if (isFirebaseIdToken(token)) {
      console.error('Firebase token verification failed:', firebaseError);
      res.status(401).json({
        success: false,
        message: 'Firebase token verification failed. Check backend Firebase configuration.',
      });
      return;
    }

    try {
      const userId = getUserIdFromToken(token);
      if (!userId) {
        res.status(401).json({ success: false, message: 'Invalid token' });
        return;
      }

      req.userId = userId;
      next();
    } catch {
      res.status(401).json({ success: false, message: 'Invalid token' });
    }
  }
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = getBearerToken(req);

    if (token) {
      try {
        await authenticateFirebaseToken(req, token);
      } catch {
        const userId = getUserIdFromToken(token);
        if (userId) {
          req.userId = userId;
        }
      }
    }
    next();
  } catch {
    // Silently continue if token is invalid
    next();
  }
};

export const adminMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user || (req.userId ? await User.findById(req.userId) : null);

    if (!user || user.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Admin access required' });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Admin authorization error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify admin access' });
  }
};
