import { Router } from 'express';
import { body } from 'express-validator';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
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

// Get user videos
router.get('/user/:userId', optionalAuth, videoController.getUserVideos);

// Get video by ID - optional authentication
router.get('/:videoId', optionalAuth, videoController.getVideoById);

// Like video - requires authentication
router.post('/:videoId/like', authMiddleware, videoController.likeVideo);

// Unlike video - requires authentication
router.post('/:videoId/unlike', authMiddleware, videoController.unlikeVideo);

// Delete video - requires authentication
router.delete('/:videoId', authMiddleware, videoController.deleteVideo);

export default router;
