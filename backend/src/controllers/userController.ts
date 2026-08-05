import { Response } from 'express';
import { Types } from 'mongoose';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { AuthRequest, syncFirebaseUser } from '../middleware/auth.js';
import { notifyOnFollow } from '../notificationService.js';

const calculateProfileCompletion = (user: {
  name?: string;
  email?: string;
  bio?: string;
  sports?: string[];
  level?: string;
  location?: string;
  profilePicture?: string;
  athleteStats?: {
    heightCm?: number;
    weightKg?: number;
    dominantHand?: string;
    trainingYears?: number;
    weeklyTrainingHours?: number;
  };
  achievements?: unknown[];
}) => {
  const checks = [
    Boolean(user.name),
    Boolean(user.email),
    Boolean(user.bio),
    Boolean(user.sports?.length),
    Boolean(user.level),
    Boolean(user.location),
    Boolean(user.profilePicture),
    Boolean(user.athleteStats?.heightCm || user.athleteStats?.weightKg),
    Boolean(user.athleteStats?.dominantHand),
    Boolean(user.athleteStats?.trainingYears || user.athleteStats?.weeklyTrainingHours),
    Boolean(user.achievements?.length),
  ];

  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

const profileResponse = (user: { toObject: () => Record<string, unknown> }) => {
  const userObject = user.toObject();
  return {
    ...userObject,
    profileCompletionScore: calculateProfileCompletion(
      userObject as Parameters<typeof calculateProfileCompletion>[0]
    ),
  };
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId && !req.firebaseToken) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    let profileUserId = req.user?._id.toString() || req.userId;

    if (!profileUserId && req.firebaseToken) {
      const syncedUser = await syncFirebaseUser(req.firebaseToken);
      profileUserId = syncedUser._id.toString();
    }

    let user = profileUserId
      ? await User.findById(profileUserId)
          .select('-password')
          .populate('badges')
          .populate('followers')
          .populate('following')
      : null;

    if (!user && req.firebaseToken) {
      const syncedUser = await syncFirebaseUser(req.firebaseToken);
      user = await User.findById(syncedUser._id)
        .select('-password')
        .populate('badges')
        .populate('followers')
        .populate('following');
    }

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({ success: true, user: profileResponse(user) });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      bio,
      profilePicture,
      sports,
      level,
      location,
      athleteStats,
      achievements,
      notificationPreferences,
    } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : undefined;
    const trimmedBio = typeof bio === 'string' ? bio.trim() : undefined;
    const trimmedLocation = typeof location === 'string' ? location.trim() : undefined;
    const validLevels = ['beginner', 'intermediate', 'advanced', 'professional'];
    const validHands = ['left', 'right', 'ambidextrous'];

    if (trimmedName !== undefined && (trimmedName.length < 2 || trimmedName.length > 80)) {
      res.status(400).json({ success: false, message: 'Name must be 2-80 characters' });
      return;
    }

    if (trimmedBio !== undefined && trimmedBio.length > 500) {
      res.status(400).json({ success: false, message: 'Bio must be 500 characters or less' });
      return;
    }

    if (trimmedLocation !== undefined && trimmedLocation.length > 120) {
      res.status(400).json({ success: false, message: 'Location must be 120 characters or less' });
      return;
    }

    if (level !== undefined && !validLevels.includes(level)) {
      res.status(400).json({ success: false, message: 'Invalid profile level' });
      return;
    }

    if (Array.isArray(sports) && sports.some((sport) => typeof sport !== 'string' || sport.length > 60)) {
      res.status(400).json({ success: false, message: 'Invalid sports list' });
      return;
    }

    if (athleteStats) {
      const { heightCm, weightKg, dominantHand, trainingYears, weeklyTrainingHours } = athleteStats;
      if (heightCm !== undefined && (heightCm < 80 || heightCm > 250)) {
        res.status(400).json({ success: false, message: 'Height must be between 80 and 250 cm' });
        return;
      }
      if (weightKg !== undefined && (weightKg < 25 || weightKg > 250)) {
        res.status(400).json({ success: false, message: 'Weight must be between 25 and 250 kg' });
        return;
      }
      if (dominantHand !== undefined && !validHands.includes(dominantHand)) {
        res.status(400).json({ success: false, message: 'Invalid dominant hand' });
        return;
      }
      if (trainingYears !== undefined && (trainingYears < 0 || trainingYears > 80)) {
        res.status(400).json({ success: false, message: 'Training years must be between 0 and 80' });
        return;
      }
      if (weeklyTrainingHours !== undefined && (weeklyTrainingHours < 0 || weeklyTrainingHours > 80)) {
        res.status(400).json({ success: false, message: 'Weekly training hours must be between 0 and 80' });
        return;
      }
    }

    if (notificationPreferences) {
      const preferenceKeys = ['email', 'push', 'comments', 'rankings', 'badges'];
      const validPreferences = preferenceKeys.every(
        (key) =>
          notificationPreferences[key] === undefined ||
          typeof notificationPreferences[key] === 'boolean'
      );
      if (!validPreferences) {
        res.status(400).json({ success: false, message: 'Invalid notification preferences' });
        return;
      }
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        ...(trimmedName && { name: trimmedName }),
        ...(trimmedBio !== undefined && { bio: trimmedBio }),
        ...(profilePicture && { profilePicture }),
        ...(sports && { sports }),
        ...(level && { level }),
        ...(trimmedLocation !== undefined && { location: trimmedLocation }),
        ...(athleteStats && { athleteStats }),
        ...(achievements && { achievements }),
        ...(notificationPreferences && { notificationPreferences }),
      },
      { new: true }
    )
      .select('-password')
      .populate('badges')
      .populate('followers')
      .populate('following');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      user: profileResponse(user),
      message: 'Profile updated successfully',
    });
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

    // Log activity
    await Activity.create({
      userId: req.userId,
      actionType: 'follow',
      actionData: {
        followedUserId: new Types.ObjectId(targetUserId),
        description: `Started following ${targetUser.name}`,
      },
    });

    await notifyOnFollow(targetUserId, currentUser.name);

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

export const uploadAvatar = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const file = req.file;

    if (!file) {
      res.status(400).json({ success: false, message: 'No image file provided' });
      return;
    }

    // Validate image file types
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(file.mimetype)) {
      res.status(400).json({ success: false, message: 'Only JPEG, PNG, and WebP images are allowed' });
      return;
    }

    const avatarUrl = `/uploads/avatars/${file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.userId,
      { profilePicture: avatarUrl },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Avatar uploaded successfully',
      user,
      profilePicture: avatarUrl,
    });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload avatar' });
  }
};

export const getUserBadges = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).populate('badges');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      badges: user.badges,
      totalBadges: user.badges.length,
    });
  } catch (error) {
    console.error('Get user badges error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch badges' });
  }
};

export const getUserActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { limit = 20, page = 1 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const activities = await Activity.find({ userId })
      .populate({
        path: 'actionData.videoId',
        select: 'title sport',
      })
      .populate({
        path: 'actionData.followedUserId',
        select: 'name profilePicture',
      })
      .populate({
        path: 'actionData.badgeId',
        select: 'name icon',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Activity.countDocuments({ userId });

    res.status(200).json({
      success: true,
      activities,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch activity' });
  }
};

export const getFollowingActivityFeed = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { limit = 20, page = 1 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const activities = await Activity.find({
      userId: { $in: currentUser.following },
    })
      .populate({
        path: 'userId',
        select: 'name profilePicture',
      })
      .populate({
        path: 'actionData.videoId',
        select: 'title sport thumbnail',
      })
      .populate({
        path: 'actionData.followedUserId',
        select: 'name profilePicture',
      })
      .populate({
        path: 'actionData.badgeId',
        select: 'name icon',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Activity.countDocuments({
      userId: { $in: currentUser.following },
    });

    res.status(200).json({
      success: true,
      activities,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get activity feed error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch activity feed' });
  }
};
