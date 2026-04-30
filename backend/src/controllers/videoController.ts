import { Response } from 'express';
import { FilterQuery, Types } from 'mongoose';
import Video, { IVideo } from '../models/Video.js';
import User from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';

export const uploadVideo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, sport, level, tags } = req.body;
    const file = req.file;

    if (!file) {
      res.status(400).json({ success: false, message: 'No video file provided' });
      return;
    }

    if (!title || !sport) {
      res.status(400).json({ success: false, message: 'Title and sport are required' });
      return;
    }

    const videoUrl = `/uploads/${file.filename}`;

    const video = new Video({
      userId: req.userId,
      title,
      description,
      videoUrl,
      sport,
      level,
      tags: tags ? tags.split(',') : [],
      isPublic: true,
    });

    await video.save();

    // Update user's video count
    await User.findByIdAndUpdate(req.userId, { $inc: { totalVideosUploaded: 1 } });

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      video,
    });
  } catch (error) {
    console.error('Upload video error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload video' });
  }
};

export const getVideos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sport, level, page = 1, limit = 10 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const query: FilterQuery<IVideo> = { isPublic: true };
    if (sport) query.sport = sport;
    if (level) query.level = level;

    const videos = await Video.find(query)
      .populate('userId', '-password')
      .populate('comments')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Video.countDocuments(query);

    res.status(200).json({
      success: true,
      videos,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch videos' });
  }
};

export const getVideoById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;

    const video = await Video.findByIdAndUpdate(
      videoId,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('userId', '-password')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: '-password' },
      });

    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    res.status(200).json({ success: true, video });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch video' });
  }
};

export const likeVideo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    if (video.likedBy.some((id) => id.toString() === req.userId)) {
      res.status(400).json({ success: false, message: 'Already liked this video' });
      return;
    }

    video.likedBy.push(new Types.ObjectId(req.userId));
    video.likes += 1;
    await video.save();

    res.status(200).json({ success: true, message: 'Video liked', likes: video.likes });
  } catch (error) {
    console.error('Like video error:', error);
    res.status(500).json({ success: false, message: 'Failed to like video' });
  }
};

export const unlikeVideo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    if (!video.likedBy.some((id) => id.toString() === req.userId)) {
      res.status(400).json({ success: false, message: 'You haven\'t liked this video' });
      return;
    }

    video.likedBy = video.likedBy.filter((id) => id.toString() !== req.userId);
    video.likes = Math.max(0, video.likes - 1);
    await video.save();

    res.status(200).json({ success: true, message: 'Like removed', likes: video.likes });
  } catch (error) {
    console.error('Unlike video error:', error);
    res.status(500).json({ success: false, message: 'Failed to unlike video' });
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

    if (video.userId.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized to delete this video' });
      return;
    }

    await Video.findByIdAndDelete(videoId);
    await User.findByIdAndUpdate(req.userId, { $inc: { totalVideosUploaded: -1 } });

    res.status(200).json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete video' });
  }
};

export const getUserVideos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const videos = await Video.find({ userId, isPublic: true })
      .populate('userId', '-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Video.countDocuments({ userId, isPublic: true });

    res.status(200).json({
      success: true,
      videos,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get user videos error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user videos' });
  }
};
