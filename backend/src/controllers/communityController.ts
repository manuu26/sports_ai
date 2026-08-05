import { Response } from 'express';
import { FilterQuery, Types } from 'mongoose';
import CommunityPost, { ICommunityPost } from '../models/CommunityPost.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { AuthRequest } from '../middleware/auth.js';
import { createNotification } from '../notificationService.js';

export const createPost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { content, sport, image } = req.body;
    const trimmedContent = typeof content === 'string' ? content.trim() : '';

    if (trimmedContent.length < 3 || trimmedContent.length > 500) {
      res.status(400).json({
        success: false,
        message: 'Post content must be 3-500 characters',
      });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const post = new CommunityPost({
      userId: req.userId,
      userName: user.name,
      userProfilePicture: user.profilePicture,
      content: trimmedContent,
      sport,
      image,
    });

    await post.save();

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post,
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ success: false, message: 'Failed to create post' });
  }
};

export const getPosts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sport, page = 1, limit = 10 } = req.query;
    const skip = ((parseInt(page as string) || 1) - 1) * parseInt(limit as string);

    const query: FilterQuery<ICommunityPost> = {};
    if (sport) query.sport = sport;

    const posts = await CommunityPost.find(query)
      .populate('userId', '-password')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: '-password' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));

    const total = await CommunityPost.countDocuments(query);

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
      },
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch posts' });
  }
};

export const likePost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { postId } = req.params;

    const post = await CommunityPost.findById(postId);
    if (!post) {
      res.status(404).json({ success: false, message: 'Post not found' });
      return;
    }

    if (post.likedBy.some((id) => id.toString() === req.userId)) {
      res.status(400).json({ success: false, message: 'Already liked this post' });
      return;
    }

    post.likedBy.push(new Types.ObjectId(req.userId));
    post.likes += 1;
    await post.save();

    res.status(200).json({ success: true, message: 'Post liked', likes: post.likes });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ success: false, message: 'Failed to like post' });
  }
};

export const unlikePost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { postId } = req.params;

    const post = await CommunityPost.findById(postId);
    if (!post) {
      res.status(404).json({ success: false, message: 'Post not found' });
      return;
    }

    if (!post.likedBy.some((id) => id.toString() === req.userId)) {
      res.status(400).json({ success: false, message: 'You haven\'t liked this post' });
      return;
    }

    post.likedBy = post.likedBy.filter((id) => id.toString() !== req.userId);
    post.likes = Math.max(0, post.likes - 1);
    await post.save();

    res.status(200).json({ success: true, message: 'Like removed', likes: post.likes });
  } catch (error) {
    console.error('Unlike post error:', error);
    res.status(500).json({ success: false, message: 'Failed to unlike post' });
  }
};

export const deletePost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { postId } = req.params;

    const post = await CommunityPost.findById(postId);
    if (!post) {
      res.status(404).json({ success: false, message: 'Post not found' });
      return;
    }

    if (post.userId.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
      return;
    }

    await CommunityPost.findByIdAndDelete(postId);

    res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
};

export const addComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const trimmedContent = typeof content === 'string' ? content.trim() : '';

    if (trimmedContent.length < 1 || trimmedContent.length > 500) {
      res.status(400).json({
        success: false,
        message: 'Comment content must be 1-500 characters',
      });
      return;
    }

    const post = await CommunityPost.findById(postId);
    if (!post) {
      res.status(404).json({ success: false, message: 'Post not found' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const comment = new Comment({
      userId: req.userId,
      userName: user.name,
      userProfilePicture: user.profilePicture,
      content: trimmedContent,
      postId,
    });

    await comment.save();
    post.comments.push(comment._id);
    await post.save();

    // Log activity
    await Activity.create({
      userId: req.userId,
      actionType: 'comment',
      actionData: {
        commentId: comment._id,
        description: 'Commented on a post',
      },
    });

    if (post.userId.toString() !== req.userId) {
      await createNotification({
        userId: post.userId.toString(),
        type: 'comment',
        title: 'New Comment',
        message: `${user.name} commented on your community post`,
        data: {
          userId: req.userId,
          link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/community`,
        },
        sendEmail: true,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment,
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ success: false, message: 'Failed to add comment' });
  }
};
