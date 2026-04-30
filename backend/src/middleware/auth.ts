import { Request, Response, NextFunction } from 'express';
import jwt, { type JwtPayload, type Secret } from 'jsonwebtoken';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { IUser } from '../models/User.js';
import User from '../models/User.js';
import { firebaseAdminAuth } from '../config/firebaseAdmin.js';

export interface AuthRequest extends Request {
  userId?: string;
  firebaseUid?: string;
  firebaseToken?: DecodedIdToken;
  user?: IUser;
}

interface AuthTokenPayload extends JwtPayload {
  userId: string;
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

const getDisplayName = (decodedToken: DecodedIdToken) => {
  return decodedToken.name || decodedToken.email?.split('@')[0] || 'Firebase User';
};

const syncFirebaseUser = async (decodedToken: DecodedIdToken) => {
  const email = decodedToken.email?.toLowerCase();

  if (!email) {
    throw new Error('Firebase token does not include an email address');
  }

  const existingByFirebaseUid = await User.findOne({ firebaseUid: decodedToken.uid });
  if (existingByFirebaseUid) {
    return existingByFirebaseUid;
  }

  const existingByEmail = await User.findOne({ email });
  if (existingByEmail) {
    existingByEmail.firebaseUid = decodedToken.uid;
    existingByEmail.name = existingByEmail.name || getDisplayName(decodedToken);
    existingByEmail.profilePicture = existingByEmail.profilePicture || decodedToken.picture;
    existingByEmail.isVerified = decodedToken.email_verified || existingByEmail.isVerified;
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
  const decodedToken = await firebaseAdminAuth.verifyIdToken(token);
  const user = await syncFirebaseUser(decodedToken);

  req.firebaseUid = decodedToken.uid;
  req.firebaseToken = decodedToken;
  req.user = user;
  req.userId = user._id.toString();
};

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = getBearerToken(req);

    if (!token) {
      res.status(401).json({ success: false, message: 'No token provided' });
      return;
    }

    await authenticateFirebaseToken(req, token);
    next();
  } catch {
    try {
      const token = getBearerToken(req);
      const userId = token ? getUserIdFromToken(token) : null;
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
