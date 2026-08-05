import { Response } from 'express';
import Notification from '../models/Notification.js';
import { AuthRequest } from '../middleware/auth.js';
import { markAsRead, markAllAsRead } from '../notificationService.js';

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const notifications = await Notification.find({ userId: req.userId })
      .populate('data.videoId', 'title')
      .populate('data.userId', 'name profilePicture')
      .populate('data.badgeId', 'name icon')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Notification.countDocuments({ userId: req.userId });
    const unreadCount = await Notification.countDocuments({ userId: req.userId, isRead: false });

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
};

export const getUnreadCount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const unreadCount = await Notification.countDocuments({
      userId: req.userId,
      isRead: false,
    });

    res.status(200).json({ success: true, unreadCount });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ success: false, message: 'Failed to get unread count' });
  }
};

export const markNotificationAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { notificationId } = req.params;
    if (!notificationId) {
      res.status(400).json({ success: false, message: 'Notification ID is required' });
      return;
    }

    const notification = await Notification.findById(notificationId);
    if (!notification) {
      res.status(404).json({ success: false, message: 'Notification not found' });
      return;
    }

    if (notification.userId.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    await markAsRead(notificationId);

    res.status(200).json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark notification as read' });
  }
};

export const markAllNotificationsAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const count = await markAllAsRead(req.userId);

    res.status(200).json({
      success: true,
      message: `Marked ${count} notifications as read`,
      updatedCount: count,
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Failed to mark notifications as read' });
  }
};

export const deleteNotification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findById(notificationId);
    if (!notification) {
      res.status(404).json({ success: false, message: 'Notification not found' });
      return;
    }

    if (notification.userId.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    await Notification.findByIdAndDelete(notificationId);

    res.status(200).json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete notification' });
  }
};

export const deleteAllNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await Notification.deleteMany({ userId: req.userId });

    res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} notifications`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error('Delete all notifications error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Failed to delete notifications' });
  }
};
