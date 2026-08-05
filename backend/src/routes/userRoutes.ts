import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import * as userController from '../controllers/userController.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.post('/avatar/upload', uploadMiddleware.single('avatar'), userController.uploadAvatar);
router.get('/feed/activity', userController.getFollowingActivityFeed);
router.get('/:userId', userController.getUserById);
router.get('/:userId/badges', userController.getUserBadges);
router.get('/:userId/activity', userController.getUserActivity);
router.post('/:userId/follow', userController.followUser);
router.post('/:userId/unfollow', userController.unfollowUser);

export default router;
