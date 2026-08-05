import { Response } from 'express';
import { Types } from 'mongoose';
import Activity from '../models/Activity.js';
import AdminSetting from '../models/AdminSetting.js';
import User from '../models/User.js';
import Video from '../models/Video.js';
import { AuthRequest } from '../middleware/auth.js';

const getDateRange = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const formatDashboardStats = async () => {
  const [totalUsers, totalVideos, aiVideos, realVideos, uploadedToday, uploadedWeek, activeUsers] = await Promise.all([
    User.countDocuments(),
    Video.countDocuments(),
    Video.countDocuments({ 'moderation.prediction': 'fake' }),
    Video.countDocuments({ 'moderation.prediction': 'genuine' }),
    Video.countDocuments({ createdAt: { $gte: getDateRange(1) } }),
    Video.countDocuments({ createdAt: { $gte: getDateRange(7) } }),
    User.countDocuments({ updatedAt: { $gte: getDateRange(30) } }),
  ]);

  return {
    totalUsers,
    totalVideos,
    aiVideos,
    realVideos,
    uploadedToday,
    uploadedWeek,
    activeUsers,
  };
};

export const getDashboard = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [stats, recentUploads, mostActiveUsers, recentLogins, recentActivity] = await Promise.all([
      formatDashboardStats(),
      Video.find().sort({ createdAt: -1 }).limit(5).populate('userId', 'name email profilePicture'),
      User.find().sort({ totalVideosUploaded: -1 }).limit(5).select('name email totalVideosUploaded profilePicture'),
      User.find().sort({ updatedAt: -1 }).limit(5).select('name email updatedAt'),
      Activity.find().sort({ createdAt: -1 }).limit(8).populate('userId', 'name email'),
    ]);

    res.status(200).json({
      success: true,
      stats,
      recentUploads: recentUploads.map((video) => ({
        _id: video._id,
        title: video.title,
        user: video.userId,
        createdAt: video.get('createdAt') as Date | undefined,
        moderation: video.moderation,
      })),
      mostActiveUsers,
      recentLogins,
      recentActivity,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load admin dashboard' });
  }
};

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;

    const query = search ? {
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ],
    } : {};

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ [sortBy]: order })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-password'),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ success: false, message: 'Failed to load users' });
  }
};

export const updateUserStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { status } = req.body;
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (user.role === 'admin') {
      res.status(400).json({ success: false, message: 'Admin accounts cannot be disabled' });
      return;
    }

    const isActive = status === 'active';
    user.isVerified = isActive;
    await user.save();

    await Activity.create({
      userId: req.user?._id || new Types.ObjectId(req.userId),
      actionType: 'follow',
      actionData: { description: `${isActive ? 'Enabled' : 'Disabled'} user ${user.email}` },
    });

    res.status(200).json({ success: true, message: `User ${isActive ? 'enabled' : 'disabled'}` });
  } catch (error) {
    console.error('Admin update status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (user.role === 'admin') {
      res.status(400).json({ success: false, message: 'Cannot delete admin users' });
      return;
    }

    await Video.deleteMany({ userId });
    await User.findByIdAndDelete(userId);
    await Activity.create({
      userId: req.user?._id || new Types.ObjectId(req.userId),
      actionType: 'follow',
      actionData: { description: `Deleted user ${user.email}` },
    });

    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};

export const getVideos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';

    const query: Record<string, unknown> = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { sport: { $regex: search, $options: 'i' } },
      ];
    }

    if (filter === 'ai') query['moderation.prediction'] = 'fake';
    if (filter === 'real') query['moderation.prediction'] = 'genuine';

    const [videos, total] = await Promise.all([
      Video.find(query)
        .populate('userId', 'name email profilePicture')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Video.countDocuments(query),
    ]);

    res.status(200).json({ success: true, videos, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error('Admin videos error:', error);
    res.status(500).json({ success: false, message: 'Failed to load videos' });
  }
};

export const deleteVideo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;
    const video = await Video.findById(videoId);

    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    await Video.findByIdAndDelete(videoId);
    await Activity.create({
      userId: req.user?._id || new Types.ObjectId(req.userId),
      actionType: 'follow',
      actionData: { description: `Deleted video ${video.title}` },
    });

    res.status(200).json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Admin delete video error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete video' });
  }
};

export const getAnalytics = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dailyUploads = await Video.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const weeklyUploads = await Video.aggregate([
      { $group: { _id: { $isoWeek: '$createdAt' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const monthlyUploads = await Video.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const aiVsReal = await Video.aggregate([
      { $group: { _id: '$moderation.prediction', count: { $sum: 1 } } },
    ]);
    const topUploaders = await Video.aggregate([
      { $group: { _id: '$userId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);
    const mostViewed = await Video.find().sort({ views: -1 }).limit(5).select('title views');

    res.status(200).json({ success: true, dailyUploads, weeklyUploads, monthlyUploads, aiVsReal, topUploaders, mostViewed });
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to load analytics' });
  }
};

export const getReports = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find().select('-password');
    const videos = await Video.find().populate('userId', 'name email');
    const aiDetectionStats = await Video.aggregate([{ $group: { _id: '$moderation.prediction', count: { $sum: 1 } } }]);
    const uploads = await Video.aggregate([{ $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);

    res.status(200).json({ success: true, users, videos, aiDetectionStats, uploads });
  } catch (error) {
    console.error('Admin reports error:', error);
    res.status(500).json({ success: false, message: 'Failed to load reports' });
  }
};

export const getActivityLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const query = search ? { description: { $regex: search, $options: 'i' } } : {};
    const logs = await Activity.find(query).sort({ createdAt: -1 }).limit(100).populate('userId', 'name email');

    res.status(200).json({ success: true, logs });
  } catch (error) {
    console.error('Admin activity error:', error);
    res.status(500).json({ success: false, message: 'Failed to load activity logs' });
  }
};

export const getSettings = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const settings = await AdminSetting.findOne();
    res.status(200).json({ success: true, settings: settings || new AdminSetting() });
  } catch (error) {
    console.error('Admin settings error:', error);
    res.status(500).json({ success: false, message: 'Failed to load settings' });
  }
};

export const updateSettings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const payload = req.body;
    const settings = await AdminSetting.findOneAndUpdate({}, payload, { new: true, upsert: true });
    res.status(200).json({ success: true, settings });
  } catch (error) {
    console.error('Admin settings update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
};
