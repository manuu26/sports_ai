import Ranking, { IRanking } from './models/Ranking.js';
import User from './models/User.js';
import Video, { IVideo } from './models/Video.js';
import { notifyOnRankChange } from './notificationService.js';

export interface RankingInput {
  userId: string;
  sport: string;
  level?: string;
}

/**
 * Calculate overall score based on:
 * - Video analysis scores (40%)
 * - Video count (20%)
 * - Followers count (20%)
 * - Engagement (likes + comments) (20%)
 */
export const calculateScore = async (userId: string): Promise<number> => {
  try {
    const user = await User.findById(userId);
    if (!user) return 0;

    const videos = await Video.find({ userId, analysisStatus: 'completed' });

    let avgAnalysisScore = 0;
    if (videos.length > 0) {
      const totalScore = videos.reduce((sum: number, video: IVideo) => {
        return sum + (video.aiAnalysis?.score || 0);
      }, 0);
      avgAnalysisScore = totalScore / videos.length;
    }
    const analysisWeight = (avgAnalysisScore / 100) * 40;

    const videoCountScore = Math.min((videos.length / 50) * 100, 100);
    const videoWeight = (videoCountScore / 100) * 20;

    const followersScore = Math.min((user.followers.length / 1000) * 100, 100);
    const followersWeight = (followersScore / 100) * 20;

    const totalLikes = videos.reduce((sum: number, video: IVideo) => sum + (video.likes || 0), 0);
    const totalComments = videos.reduce(
      (sum: number, video: IVideo) => sum + (video.comments?.length || 0),
      0
    );
    const engagementScore = Math.min(((totalLikes + totalComments) / 1000) * 100, 100);
    const engagementWeight = (engagementScore / 100) * 20;

    return Math.round(analysisWeight + videoWeight + followersWeight + engagementWeight);
  } catch (error) {
    console.error('Score calculation error:', error);
    return 0;
  }
};

/**
 * Update rankings for all users in a sport/level and notify when rank changes.
 */
export const updateRankings = async (sport?: string, level?: string): Promise<void> => {
  try {
    const query: Partial<Pick<IRanking, 'sport' | 'level'>> = {};
    if (sport) query.sport = sport;
    if (level) query.level = level;

    const rankings = await Ranking.find(query).sort({ overallScore: -1 });

    for (let i = 0; i < rankings.length; i++) {
      const ranking = rankings[i];
      const newRank = i + 1;
      const previousRank = ranking.rank;

      ranking.previousRank = previousRank;
      ranking.rank = newRank;
      ranking.lastUpdated = new Date();
      await ranking.save();

      if (previousRank && previousRank !== newRank) {
        await notifyOnRankChange(
          ranking.userId.toString(),
          previousRank,
          newRank,
          ranking.sport
        );
        console.log(`User ${ranking.userId} rank changed: ${previousRank} -> ${newRank}`);
      }
    }

    console.log(`Updated ${rankings.length} rankings for ${sport || 'all sports'}`);
  } catch (error) {
    console.error('Ranking update error:', error);
  }
};

/**
 * Create or update user ranking.
 */
export const upsertRanking = async (input: RankingInput): Promise<IRanking | null> => {
  try {
    const user = await User.findById(input.userId);
    if (!user) return null;

    const score = await calculateScore(input.userId);

    let ranking = await Ranking.findOne({
      userId: input.userId,
      sport: input.sport,
    });

    if (!ranking) {
      ranking = new Ranking({
        userId: input.userId,
        userName: user.name,
        sport: input.sport,
        level: input.level || 'beginner',
        overallScore: score,
        videosAnalyzed: 0,
        averageFeedbackScore: 0,
        zone: 'Local',
        rank: 0,
        badges: user.badges.length,
        followers: user.followers.length,
        lastUpdated: new Date(),
      });
    } else {
      ranking.overallScore = score;
      ranking.badges = user.badges.length;
      ranking.followers = user.followers.length;
      ranking.lastUpdated = new Date();
    }

    await ranking.save();
    return ranking;
  } catch (error) {
    console.error('Upsert ranking error:', error);
    return null;
  }
};

/**
 * Get user's current rank in a sport.
 */
export const getUserRank = async (userId: string, sport: string): Promise<number | null> => {
  try {
    const ranking = await Ranking.findOne({ userId, sport });
    return ranking?.rank || null;
  } catch (error) {
    console.error('Get rank error:', error);
    return null;
  }
};

/**
 * Check for rank changes and return notification data.
 */
export const checkRankChange = async (
  userId: string,
  sport: string
): Promise<{ changed: boolean; oldRank?: number; newRank?: number } | null> => {
  try {
    const ranking = await Ranking.findOne({ userId, sport });
    if (!ranking) return { changed: false };

    const newScore = await calculateScore(userId);
    const scoreChanged = newScore !== ranking.overallScore;

    if (scoreChanged) {
      const oldRank = ranking.rank;
      ranking.overallScore = newScore;
      await ranking.save();

      const sameZone = await Ranking.countDocuments({
        sport: ranking.sport,
        level: ranking.level,
        zone: ranking.zone,
        overallScore: { $gt: newScore },
      });

      const newRank = sameZone + 1;

      return {
        changed: oldRank !== newRank,
        oldRank,
        newRank,
      };
    }

    return { changed: false };
  } catch (error) {
    console.error('Rank change check error:', error);
    return null;
  }
};
