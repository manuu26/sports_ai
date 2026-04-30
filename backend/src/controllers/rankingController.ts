import { Response } from 'express';
import { FilterQuery } from 'mongoose';
import Ranking, { IRanking } from '../models/Ranking.js';
import { AuthRequest } from '../middleware/auth.js';

export const getRankings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sport, level, zone, page = 1, limit = 20 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const query: FilterQuery<IRanking> = {};
    if (sport) query.sport = sport;
    if (level) query.level = level;
    if (zone) query.zone = zone;

    const rankings = await Ranking.find(query)
      .populate('userId', '-password')
      .sort({ rank: 1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Ranking.countDocuments(query);

    res.status(200).json({
      success: true,
      rankings,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get rankings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch rankings' });
  }
};

export const getUserRanking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    const ranking = await Ranking.findOne({ userId }).populate('userId', '-password');

    if (!ranking) {
      res.status(404).json({ success: false, message: 'Ranking not found' });
      return;
    }

    res.status(200).json({ success: true, ranking });
  } catch (error) {
    console.error('Get user ranking error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user ranking' });
  }
};

export const getLeaderboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sport, level, zone = 'National', limit = 50 } = req.query;

    const query: FilterQuery<IRanking> = { zone };
    if (sport) query.sport = sport;
    if (level) query.level = level;

    const leaderboard = await Ranking.find(query)
      .populate('userId', '-password')
      .sort({ overallScore: -1 })
      .limit(parseInt(limit as string));

    res.status(200).json({ success: true, leaderboard });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch leaderboard' });
  }
};
