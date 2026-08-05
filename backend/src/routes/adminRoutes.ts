import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { adminMiddleware, authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware, adminMiddleware);

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.put('/users/:userId/disable', adminController.updateUserStatus);
router.put('/users/:userId/enable', adminController.updateUserStatus);
router.delete('/users/:userId', adminController.deleteUser);
router.get('/videos', adminController.getVideos);
router.delete('/videos/:videoId', adminController.deleteVideo);
router.get('/analytics', adminController.getAnalytics);
router.get('/reports', adminController.getReports);
router.get('/activity', adminController.getActivityLogs);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

export default router;
