import Notification, { INotification } from './models/Notification.js';
import User, { IUser } from './models/User.js';
import { sendEmail } from './config/email.js';
import { Types } from 'mongoose';

export interface NotificationInput {
  userId: string;
  type: 'comment' | 'ranking_change' | 'badge_earned' | 'follow' | 'like' | 'system';
  title: string;
  message: string;
  data?: {
    videoId?: string;
    userId?: string;
    badgeId?: string;
    ranking?: number;
    link?: string;
  };
  sendEmail?: boolean;
}

/**
 * Create notification and optionally send email
 */
const shouldEmailNotification = (
  preferences: IUser['notificationPreferences'] | undefined,
  type: NotificationInput['type']
) => {
  if (!preferences?.email) return false;
  if (type === 'comment') return preferences.comments;
  if (type === 'ranking_change') return preferences.rankings;
  if (type === 'badge_earned') return preferences.badges;
  return true;
};

/**
 * Create notification and optionally queue email
 */
export const createNotification = async (input: NotificationInput): Promise<INotification | null> => {
  try {
    const user = await User.findById(input.userId);
    if (!user) {
      console.error(`User ${input.userId} not found`);
      return null;
    }

    const notification = new Notification({
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      data: input.data
        ? {
            videoId: input.data.videoId ? new Types.ObjectId(input.data.videoId) : undefined,
            userId: input.data.userId ? new Types.ObjectId(input.data.userId) : undefined,
            badgeId: input.data.badgeId ? new Types.ObjectId(input.data.badgeId) : undefined,
            ranking: input.data.ranking,
            link: input.data.link,
          }
        : undefined,
      emailSent: false,
    });

    await notification.save();

    if (input.sendEmail && user.email && shouldEmailNotification(user.notificationPreferences, input.type)) {
      const wasSent = await sendNotificationEmail(user.email, user.name, input);
      notification.emailSent = wasSent;
      notification.emailError = wasSent ? undefined : 'Email provider unavailable or not configured';
      await notification.save();
    }

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
};

/**
 * Send email notification with template
 */
export const sendNotificationEmail = async (
  to: string,
  userName: string,
  input: NotificationInput
): Promise<boolean> => {
  try {
    let html = '';

    switch (input.type) {
      case 'comment':
        html = `
          <h2>New Comment on Your Video</h2>
          <p>Hi ${userName},</p>
          <p>Someone commented on your video!</p>
          <p><strong>${input.message}</strong></p>
          ${input.data?.link ? `<p><a href="${input.data.link}">View Comment</a></p>` : ''}
        `;
        break;

      case 'ranking_change':
        html = `
          <h2>Your Ranking Changed!</h2>
          <p>Hi ${userName},</p>
          <p>${input.message}</p>
          ${
            input.data?.ranking
              ? `<p>Your new rank: <strong>#${input.data.ranking}</strong></p>`
              : ''
          }
        `;
        break;

      case 'badge_earned':
        html = `
          <h2>🏆 You Earned a Badge!</h2>
          <p>Hi ${userName},</p>
          <p>${input.message}</p>
          <p>Keep up the great work!</p>
        `;
        break;

      case 'follow':
        html = `
          <h2>New Follower</h2>
          <p>Hi ${userName},</p>
          <p>${input.message}</p>
        `;
        break;

      case 'like':
        html = `
          <h2>Your Content Got a Like!</h2>
          <p>Hi ${userName},</p>
          <p>${input.message}</p>
        `;
        break;

      default:
        html = `
          <h2>${input.title}</h2>
          <p>Hi ${userName},</p>
          <p>${input.message}</p>
        `;
    }

    // Add footer to all emails
    html += `
      <hr/>
      <p style="color: #666; font-size: 12px;">
        This is an automated notification from Sports AI.
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/settings">Manage preferences</a>
      </p>
    `;

    return sendEmail(to, input.title, html);
  } catch (error) {
    console.error('Send notification email error:', error);
    return false;
  }
};

/**
 * Get unread notifications for user
 */
export const getUnreadNotifications = async (userId: string, limit = 10): Promise<INotification[]> => {
  try {
    const notifications = await Notification.find({ userId, isRead: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('data.videoId', 'title')
      .populate('data.userId', 'name profilePicture')
      .populate('data.badgeId', 'name icon');

    return notifications;
  } catch (error) {
    console.error('Get unread notifications error:', error);
    return [];
  }
};

/**
 * Worker-friendly email drain for notifications created while email was unavailable
 */
export const sendPendingNotificationEmails = async (limit = 25): Promise<number> => {
  try {
    const pending = await Notification.find({
      emailSent: false,
      emailError: { $exists: true },
    })
      .sort({ createdAt: 1 })
      .limit(limit);

    let sentCount = 0;

    for (const notification of pending) {
      const user = await User.findById(notification.userId);
      if (!user?.email || !shouldEmailNotification(user.notificationPreferences, notification.type)) {
        continue;
      }

      const wasSent = await sendNotificationEmail(user.email, user.name, {
        userId: user._id.toString(),
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: {
          videoId: notification.data?.videoId?.toString(),
          userId: notification.data?.userId?.toString(),
          badgeId: notification.data?.badgeId?.toString(),
          ranking: notification.data?.ranking,
          link: notification.data?.link,
        },
      });

      if (wasSent) {
        notification.emailSent = true;
        notification.emailError = undefined;
        await notification.save();
        sentCount += 1;
      }
    }

    return sentCount;
  } catch (error) {
    console.error('Send pending notification emails error:', error);
    return 0;
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (notificationId: string): Promise<boolean> => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true },
      { new: true }
    );
    return !!notification;
  } catch (error) {
    console.error('Mark as read error:', error);
    return false;
  }
};

/**
 * Mark all notifications as read for user
 */
export const markAllAsRead = async (userId: string): Promise<number> => {
  try {
    const result = await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    return result.modifiedCount;
  } catch (error) {
    console.error('Mark all as read error:', error);
    return 0;
  }
};

/**
 * Delete old notifications (older than 30 days)
 */
export const cleanupOldNotifications = async (daysOld = 30): Promise<number> => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Notification.deleteMany({ createdAt: { $lt: cutoffDate } });
    console.log(`Deleted ${result.deletedCount} old notifications`);
    return result.deletedCount;
  } catch (error) {
    console.error('Cleanup notifications error:', error);
    return 0;
  }
};

/**
 * Notify on comment
 */
export const notifyOnComment = async (
  videoOwnerId: string,
  commenterName: string,
  videoTitle: string,
  videoId: string
): Promise<void> => {
  await createNotification({
    userId: videoOwnerId,
    type: 'comment',
    title: 'New Comment',
    message: `${commenterName} commented on your video "${videoTitle}"`,
    data: {
      videoId,
      link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/videos/${videoId}`,
    },
    sendEmail: true,
  });
};

/**
 * Notify on badge earned
 */
export const notifyOnBadge = async (
  userId: string,
  badgeName: string,
  badgeId: string
): Promise<void> => {
  await createNotification({
    userId,
    type: 'badge_earned',
    title: 'Badge Earned!',
    message: `Congratulations! You earned the "${badgeName}" badge!`,
    data: {
      badgeId,
    },
    sendEmail: true,
  });
};

/**
 * Notify on rank change
 */
export const notifyOnRankChange = async (
  userId: string,
  oldRank: number,
  newRank: number,
  sport: string
): Promise<void> => {
  const improved = newRank < oldRank;
  const message = improved
    ? `Great news! Your rank improved from #${oldRank} to #${newRank} in ${sport}!`
    : `Your rank changed from #${oldRank} to #${newRank} in ${sport}.`;

  await createNotification({
    userId,
    type: 'ranking_change',
    title: improved ? 'Rank Improved!' : 'Rank Changed',
    message,
    data: {
      ranking: newRank,
    },
    sendEmail: true,
  });
};

/**
 * Notify on follow
 */
export const notifyOnFollow = async (userId: string, followerName: string): Promise<void> => {
  await createNotification({
    userId,
    type: 'follow',
    title: 'New Follower',
    message: `${followerName} started following you!`,
    sendEmail: true,
  });
};
