import { Router } from 'express';
import { body } from 'express-validator';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
import * as communityController from '../controllers/communityController.js';

const router = Router();

// Create post - requires authentication
router.post(
  '/',
  authMiddleware,
  [body('content').notEmpty().withMessage('Content is required')],
  communityController.createPost
);

// Get posts - optional authentication
router.get('/', optionalAuth, communityController.getPosts);

// Like post - requires authentication
router.post('/:postId/like', authMiddleware, communityController.likePost);

// Unlike post - requires authentication
router.post('/:postId/unlike', authMiddleware, communityController.unlikePost);

// Delete post - requires authentication
router.delete('/:postId', authMiddleware, communityController.deletePost);

// Add comment - requires authentication
router.post(
  '/:postId/comment',
  authMiddleware,
  [body('content').notEmpty().withMessage('Comment content is required')],
  communityController.addComment
);

export default router;
