import { Router } from 'express';
import { body } from 'express-validator';
import { adminMiddleware, authMiddleware, optionalAuth } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import * as videoController from '../controllers/videoController.js';

const router = Router();

// Upload video - requires authentication
router.post(
  '/',
  authMiddleware,
  uploadMiddleware.single('video'),
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('sport').notEmpty().withMessage('Sport is required'),
  ],
  videoController.uploadVideo
);

// Get all videos - optional authentication
router.get('/', optionalAuth, videoController.getVideos);
router.get('/community', optionalAuth, videoController.getCommunityFeed);

// Get user videos
router.get('/user/:userId', optionalAuth, videoController.getUserVideos);

// Review moderation outcomes - requires admin authentication
router.get('/moderation/review', authMiddleware, adminMiddleware, videoController.getModerationReview);
router.patch(
  '/moderation/:videoId',
  authMiddleware,
  adminMiddleware,
  [
    body('decision')
      .isIn(['approved', 'rejected', 'manual-review'])
      .withMessage('Decision must be approved, rejected, or manual-review'),
  ],
  videoController.updateModerationDecision
);

// Get video by ID - optional authentication
router.get('/:videoId', optionalAuth, videoController.getVideoById);

// Like video - requires authentication
router.post('/:videoId/like', authMiddleware, videoController.likeVideo);

// Unlike video - requires authentication
router.post('/:videoId/unlike', authMiddleware, videoController.unlikeVideo);

// Add comment - requires authentication
router.post('/:videoId/comments', authMiddleware, videoController.addComment);

// Delete video - requires authentication
router.delete('/:videoId', authMiddleware, videoController.deleteVideo);

export default router;
