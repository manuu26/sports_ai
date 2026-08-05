import User from './models/User.js';
import Badge from './models/Badge.js';
import Activity from './models/Activity.js';
import Ranking from './models/Ranking.js';
import { notifyOnBadge } from './notificationService.js';
import { Types } from 'mongoose';

interface BadgeCriteria {
  name: string;
  condition: (stats: UserStats) => boolean;
}

interface UserStats {
  totalVideos: number;
  followers: number;
  rank?: number;
  badges: number;
}

// Define badges and their earning criteria
const BADGE_CRITERIA: BadgeCriteria[] = [
  {
    name: 'First Video',
    condition: (stats) => stats.totalVideos === 1,
  },
  {
    name: '5 Videos',
    condition: (stats) => stats.totalVideos === 5,
  },
  {
    name: '10 Videos',
    condition: (stats) => stats.totalVideos === 10,
  },
  {
    name: '50 Videos',
    condition: (stats) => stats.totalVideos === 50,
  },
  {
    name: 'Popular Creator',
    condition: (stats) => stats.followers >= 100,
  },
  {
    name: 'Super Popular',
    condition: (stats) => stats.followers >= 500,
  },
  {
    name: 'Top 10 Rank',
    condition: (stats) => stats.rank !== undefined && stats.rank <= 10,
  },
];

export const checkAndAwardBadges = async (userId: string): Promise<Types.ObjectId[]> => {
  try {
    const user = await User.findById(userId);
    if (!user) return [];

    // Get user stats
    const stats: UserStats = {
      totalVideos: user.totalVideosUploaded || 0,
      followers: user.followers.length || 0,
      badges: user.badges.length,
    };

    // Get ranking info
    const ranking = await Ranking.findOne({ userId });
    if (ranking) {
      stats.rank = ranking.rank;
    }

    // Find which badges user should have
    const badgesToAward: Types.ObjectId[] = [];

    for (const criteria of BADGE_CRITERIA) {
      if (criteria.condition(stats)) {
        // Find or create badge
        let badge = await Badge.findOne({ name: criteria.name });

        if (!badge) {
          badge = new Badge({
            name: criteria.name,
            description: `Earned for ${criteria.name.toLowerCase()}`,
            type: 'achievement',
            criteria: criteria.name,
          });
          await badge.save();
        }

        // Check if user already has this badge
        if (!user.badges.find((badgeId) => badgeId.equals(badge._id))) {
          badgesToAward.push(badge._id);

          // Create activity log
          await Activity.create({
            userId,
            actionType: 'badge_earned',
            actionData: {
              badgeId: badge._id,
              description: `Earned ${criteria.name} badge`,
            },
          });
        }
      }
    }

    // Update user with new badges
    if (badgesToAward.length > 0) {
      user.badges.push(...badgesToAward);
      await user.save();

      const awardedBadges = await Badge.find({ _id: { $in: badgesToAward } });
      await Promise.all(
        awardedBadges.map((badge) =>
          notifyOnBadge(userId, badge.name, badge._id.toString())
        )
      );
    }

    return badgesToAward;
  } catch (error) {
    console.error('Badge award error:', error);
    return [];
  }
};

export const awardBadgeManually = async (userId: string, badgeName: string): Promise<boolean> => {
  try {
    const user = await User.findById(userId);
    if (!user) return false;

    const badge = await Badge.findOne({ name: badgeName });
    if (!badge) return false;

    // Check if user already has badge
    if (user.badges.find((b) => b.equals(badge._id))) {
      return false;
    }

    user.badges.push(badge._id);
    await user.save();

    // Create activity log
    await Activity.create({
      userId,
      actionType: 'badge_earned',
      actionData: {
        badgeId: badge._id,
        description: `Awarded ${badgeName} badge`,
      },
    });

    await notifyOnBadge(userId, badge.name, badge._id.toString());

    return true;
  } catch (error) {
    console.error('Manual badge award error:', error);
    return false;
  }
};
