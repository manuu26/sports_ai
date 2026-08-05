import { Response } from 'express';
import { unlink } from 'fs/promises';
import { FilterQuery, Types } from 'mongoose';
import Video, { IVideo } from '../models/Video.js';
import User from '../models/User.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import { AuthRequest } from '../middleware/auth.js';
import { checkAndAwardBadges } from '../badgeService.js';
import { checkRankChange, updateRankings, upsertRanking } from '../rankingService.js';
import { notifyOnRankChange } from '../notificationService.js';
import { analyzeVideoWithProvider } from '../utils/deepfakeService.js';
import { analyzeSportsPerformance } from '../utils/sportsAnalysisService.js';
import { validateUploadedVideoFile } from '../utils/videoFileValidation.js';
import { evaluateVideoModeration } from '../utils/videoModeration.js';

const removeUploadedFile = async (file?: Express.Multer.File) => {
  if (!file?.path) return;

  try {
    await unlink(file.path);
  } catch (error) {
    console.warn(`Unable to remove rejected upload ${file.path}:`, error);
  }
};

const serializeVideo = (video: IVideo, viewerId?: string) => {
  const videoObject = video.toObject();
  return {
    ...videoObject,
    commentCount: Array.isArray(videoObject.comments) ? videoObject.comments.length : 0,
    isLiked: Boolean(
      viewerId &&
        Array.isArray(videoObject.likedBy) &&
        videoObject.likedBy.some((id: Types.ObjectId | string) => id.toString() === viewerId)
    ),
  };
};

export const uploadVideo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, sport, level, tags } = req.body;
    const file = req.file;
    const trimmedTitle = typeof title === 'string' ? title.trim() : '';
    const trimmedDescription = typeof description === 'string' ? description.trim() : '';
    const trimmedSport = typeof sport === 'string' ? sport.trim() : '';
    const trimmedLevel = typeof level === 'string' ? level.trim() : '';
    const trimmedTags = typeof tags === 'string' ? tags.trim() : '';

    if (!file) {
      res.status(400).json({ success: false, message: 'No video file provided' });
      return;
    }

    if (trimmedTitle.length < 3 || trimmedTitle.length > 80 || !trimmedSport) {
      await removeUploadedFile(file);
      res.status(400).json({
        success: false,
        message: 'Title must be 3-80 characters and sport is required',
      });
      return;
    }

    if (trimmedDescription.length > 500 || trimmedTags.length > 120) {
      await removeUploadedFile(file);
      res.status(400).json({
        success: false,
        message: 'Description or tags exceed the allowed length',
      });
      return;
    }

    if (trimmedLevel && !['beginner', 'intermediate', 'advanced', 'professional'].includes(trimmedLevel)) {
      await removeUploadedFile(file);
      res.status(400).json({ success: false, message: 'Invalid skill level' });
      return;
    }

    if (!req.userId) {
      await removeUploadedFile(file);
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const fileValidation = await validateUploadedVideoFile(file);
    if (!fileValidation.allowed) {
      await removeUploadedFile(file);
      res.status(400).json({ success: false, message: fileValidation.reason });
      return;
    }

    const moderation = evaluateVideoModeration(req);
    if (!moderation.allowed) {
      await removeUploadedFile(file);
      res.status(400).json({ success: false, message: moderation.reason });
      return;
    }

    const deepfakeRisk = await analyzeVideoWithProvider(
      file.path,
      process.env.DEEPFAKE_PROVIDER_URL,
      process.env.DEEPFAKE_PROVIDER_API_KEY
    );

    const uploader = await User.findById(req.userId);
    const videoUrl = `/uploads/${file.filename}`;
    const thumbnail = videoUrl;
    const isBlocked = !deepfakeRisk.allowed;
    const sportsAnalysis = isBlocked ? null : await analyzeSportsPerformance(file.path, trimmedSport);

    const video = new Video({
      userId: req.userId,
      userName: uploader?.name || 'Athlete',
      profilePicture: uploader?.profilePicture,
      title: trimmedTitle,
      description: trimmedDescription,
      videoUrl,
      thumbnail,
      sport: trimmedSport,
      level: trimmedLevel,
      tags: trimmedTags ? trimmedTags.split(',').map((tag: string) => tag.trim()).filter(Boolean) : [],
      isPublic: !isBlocked,
      analysisStatus: sportsAnalysis ? 'completed' : 'failed',
      ...(sportsAnalysis && {
        aiAnalysis: {
          score: sportsAnalysis.score,
          feedback: sportsAnalysis.feedback,
          techniqueFeedback: sportsAnalysis.techniqueFeedback,
          recommendations: sportsAnalysis.recommendations,
          poseAnalysis: sportsAnalysis.poseAnalysis,
          analyzedAt: new Date(),
        },
      }),
      moderation: {
        decision: deepfakeRisk.allowed ? 'approved' : 'rejected',
        provider: deepfakeRisk.provider ?? 'local-skip',
        score: deepfakeRisk.score ?? 0,
        modelScore: deepfakeRisk.modelScore ?? deepfakeRisk.score ?? 0,
        modelVersion: deepfakeRisk.modelVersion ?? 'ffpp_c23.pth',
        framesAnalyzed: deepfakeRisk.framesAnalyzed ?? 0,
        facesAnalyzed: deepfakeRisk.facesAnalyzed ?? 0,
        prediction: deepfakeRisk.prediction ?? 'genuine',
        confidenceScore: deepfakeRisk.confidenceScore ?? 0,
        status: deepfakeRisk.allowed ? 'passed' : 'blocked',
        reason: deepfakeRisk.reason,
        checkedAt: new Date(),
      },
    });

    await video.save();

    const moderationResponse = {
      decision: deepfakeRisk.allowed ? 'approved' : 'rejected',
      classification: (deepfakeRisk.prediction ?? 'genuine') === 'fake' ? 'AI-generated' : 'Real',
      deepfakeRisk: deepfakeRisk.score ?? 0,
      provider: deepfakeRisk.provider ?? 'local-skip',
      status: deepfakeRisk.allowed ? 'passed' : 'blocked',
      reason: deepfakeRisk.reason ?? 'Moderation completed',
      modelScore: deepfakeRisk.modelScore ?? deepfakeRisk.score ?? 0,
      modelVersion: deepfakeRisk.modelVersion ?? 'ffpp_c23.pth',
      framesAnalyzed: deepfakeRisk.framesAnalyzed ?? 0,
      facesAnalyzed: deepfakeRisk.facesAnalyzed ?? 0,
      prediction: deepfakeRisk.prediction ?? 'genuine',
      confidenceScore: deepfakeRisk.confidenceScore ?? 0,
    };

    if (isBlocked) {
      res.status(400).json({
        success: false,
        message: deepfakeRisk.reason || 'This upload was blocked by the authenticity scan.',
        video,
        moderation: moderationResponse,
      });
      return;
    }

    // Update user's video count
    await User.findByIdAndUpdate(req.userId, { $inc: { totalVideosUploaded: 1 } });

    // Log activity
    await Activity.create({
      userId: req.userId,
      actionType: 'video_upload',
      actionData: {
        videoId: video._id,
        description: `Uploaded video: ${trimmedTitle}`,
      },
    });

    // Check and award badges
    await checkAndAwardBadges(req.userId);
    await upsertRanking({ userId: req.userId, sport: trimmedSport, level: trimmedLevel });
    await updateRankings(trimmedSport, trimmedLevel);

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      video,
      moderation: moderationResponse,
      analysis: sportsAnalysis,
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
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await Video.countDocuments(query);

    res.status(200).json({
      success: true,
      videos: videos.map((video) => serializeVideo(video, req.userId)),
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

export const getCommunityFeed = async (req: AuthRequest, res: Response): Promise<void> => {
  await getVideos(req, res);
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

    res.status(200).json({ success: true, video: serializeVideo(video, req.userId) });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch video' });
  }
};

export const getModerationReview = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const videos = await Video.find({ 'moderation.decision': { $ne: 'approved' } })
      .populate('userId', '-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      videos,
    });
  } catch (error) {
    console.error('Get moderation review error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch moderation review' });
  }
};

export const updateModerationDecision = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;
    const { decision, reason } = req.body as {
      decision?: 'approved' | 'rejected' | 'manual-review';
      reason?: string;
    };

    if (!decision || !['approved', 'rejected', 'manual-review'].includes(decision)) {
      res.status(400).json({ success: false, message: 'Invalid moderation decision' });
      return;
    }

    const statusByDecision = {
      approved: 'admin-approved',
      rejected: 'admin-rejected',
      'manual-review': 'manual-review',
    };

    const video = await Video.findById(videoId);
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    video.isPublic = decision === 'approved';
    video.moderation = {
      decision,
      provider: video.moderation?.provider ?? 'admin-review',
      score: video.moderation?.score ?? 0,
      modelScore: video.moderation?.modelScore ?? video.moderation?.score ?? 0,
      modelVersion: video.moderation?.modelVersion,
      framesAnalyzed: video.moderation?.framesAnalyzed ?? 0,
      facesAnalyzed: video.moderation?.facesAnalyzed ?? 0,
      prediction: video.moderation?.prediction,
      confidenceScore: video.moderation?.confidenceScore ?? 0,
      status: statusByDecision[decision],
      reason: reason?.trim() || video.moderation?.reason || `Marked ${decision} by admin`,
      checkedAt: new Date(),
    };

    await video.save();

    res.status(200).json({
      success: true,
      message: `Video ${decision}`,
      video,
    });
  } catch (error) {
    console.error('Update moderation decision error:', error);
    res.status(500).json({ success: false, message: 'Failed to update moderation decision' });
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

    // Log activity
    await Activity.create({
      userId: req.userId,
      actionType: 'like',
      actionData: {
        videoId: video._id,
        description: 'Liked a video',
      },
    });

    // Check for ranking changes based on engagement
    const rankChange = await checkRankChange(video.userId.toString(), video.sport);
    if (rankChange?.changed && rankChange.oldRank && rankChange.newRank) {
      await notifyOnRankChange(video.userId.toString(), rankChange.oldRank, rankChange.newRank, video.sport);
    }

    res.status(200).json({ success: true, message: 'Video liked', likes: video.likes, isLiked: true });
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

    res.status(200).json({ success: true, message: 'Like removed', likes: video.likes, isLiked: false });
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

export const addComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { videoId } = req.params;
    const { content } = req.body as { content?: string };
    const trimmedContent = typeof content === 'string' ? content.trim() : '';

    if (!req.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    if (!trimmedContent) {
      res.status(400).json({ success: false, message: 'Comment content is required' });
      return;
    }

    const video = await Video.findById(videoId);
    if (!video) {
      res.status(404).json({ success: false, message: 'Video not found' });
      return;
    }

    const uploader = await User.findById(req.userId);
    const comment = await Comment.create({
      userId: req.userId,
      userName: uploader?.name || 'Athlete',
      userProfilePicture: uploader?.profilePicture,
      content: trimmedContent,
      videoId: video._id,
    });

    video.comments.push(comment._id);
    await video.save();

    res.status(201).json({
      success: true,
      message: 'Comment added',
      comment,
      commentCount: video.comments.length,
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ success: false, message: 'Failed to add comment' });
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
      videos: videos.map((video) => serializeVideo(video, req.userId)),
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
