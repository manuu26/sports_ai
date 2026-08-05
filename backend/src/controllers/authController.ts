import { Response } from 'express';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { AuthRequest } from '../middleware/auth.js';
import { firebaseAdminAuth } from '../config/firebaseAdmin.js';
import { ensureAdminRoleForEmail } from '../utils/adminAccess.js';

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const { name, email, password, phone, sports, location, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409).json({ success: false, message: 'Email already registered' });
      return;
    }

    const hashedPassword = await hashPassword(password);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      phone,
      sports: sports || [],
      location,
      role,
      isVerified: false,
    });

    await user.save();

    const token = generateToken(user._id.toString());

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password required' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
      return;
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
      return;
    }

    await ensureAdminRoleForEmail(user);
    await user.save();

    const token = generateToken(user._id.toString());

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

const updateUserRole = async (user: InstanceType<typeof User>, firebaseUid?: string, role: 'admin' | 'athlete' = 'athlete') => {
  user.role = role;
  await user.save();

  if (firebaseUid) {
    await firebaseAdminAuth.setCustomUserClaims(firebaseUid, { role });
  }
};

export const assignRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role } = req.body;
    const normalizedRole = role === 'admin' ? 'admin' : 'athlete';

    if (!req.userId || !req.firebaseUid) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    await updateUserRole(user, req.firebaseUid, normalizedRole);

    res.status(200).json({ success: true, role: normalizedRole, message: 'Role updated successfully' });
  } catch (error) {
    console.error('Assign role error:', error);
    res.status(500).json({ success: false, message: 'Failed to update role' });
  }
};

export const promoteToAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId || !req.firebaseUid) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (user.role === 'admin') {
      res.status(200).json({ success: true, role: 'admin', message: 'User is already an admin' });
      return;
    }

    const existingAdmin = await User.findOne({ role: 'admin' });
    const allowPromotion = !existingAdmin || process.env.NODE_ENV !== 'production';

    if (!allowPromotion) {
      res.status(403).json({ success: false, message: 'Admin promotion is disabled in production' });
      return;
    }

    await updateUserRole(user, req.firebaseUid, 'admin');

    res.status(200).json({ success: true, role: 'admin', message: 'User promoted to admin successfully' });
  } catch (error) {
    console.error('Promote to admin error:', error);
    res.status(500).json({ success: false, message: 'Failed to promote user to admin' });
  }
};

export const logout = async (_req: AuthRequest, res: Response): Promise<void> => {
  // JWT tokens are stateless, so just return success
  res.status(200).json({ success: true, message: 'Logout successful' });
};
