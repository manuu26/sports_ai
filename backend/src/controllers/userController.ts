import { Response } from 'express';
import { Types } from 'mongoose';
import User from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.userId)
      .select('-password')
      .populate('badges')
      .populate('followers')
      .populate('following');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, bio, profilePicture, sports, level, location } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        ...(name && { name }),
        ...(bio && { bio }),
        ...(profilePicture && { profilePicture }),
        ...(sports && { sports }),
        ...(level && { level }),
        ...(location && { location }),
      },
      { new: true }
    ).select('-password');

    res.status(200).json({ success: true, user, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('-password')
      .populate('badges')
      .populate('followers')
      .populate('following');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};

export const followUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId: targetUserId } = req.params;

    if (req.userId === targetUserId) {
      res.status(400).json({ success: false, message: 'Cannot follow yourself' });
      return;
    }

    const currentUser = await User.findById(req.userId);
    const targetUser = await User.findById(targetUserId);

    if (!currentUser || !targetUser) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (currentUser.following.some((id) => id.toString() === targetUserId)) {
      res.status(400).json({ success: false, message: 'Already following this user' });
      return;
    }

    currentUser.following.push(new Types.ObjectId(targetUserId));
    targetUser.followers.push(new Types.ObjectId(req.userId));

    await currentUser.save();
    await targetUser.save();

    res.status(200).json({ success: true, message: 'User followed successfully' });
  } catch (error) {
    console.error('Follow user error:', error);
    res.status(500).json({ success: false, message: 'Failed to follow user' });
  }
};

export const unfollowUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId: targetUserId } = req.params;

    const currentUser = await User.findById(req.userId);
    const targetUser = await User.findById(targetUserId);

    if (!currentUser || !targetUser) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    currentUser.following = currentUser.following.filter((id) => id.toString() !== targetUserId);
    targetUser.followers = targetUser.followers.filter((id) => id.toString() !== req.userId);

    await currentUser.save();
    await targetUser.save();

    res.status(200).json({ success: true, message: 'User unfollowed successfully' });
  } catch (error) {
    console.error('Unfollow user error:', error);
    res.status(500).json({ success: false, message: 'Failed to unfollow user' });
  }
};
