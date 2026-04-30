import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import * as userController from '../controllers/userController.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.get('/:userId', userController.getUserById);
router.post('/:userId/follow', userController.followUser);
router.post('/:userId/unfollow', userController.unfollowUser);

export default router;
