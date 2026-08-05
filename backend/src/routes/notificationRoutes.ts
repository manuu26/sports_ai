import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

router.get('/', notificationController.getNotifications);
router.get('/unread/count', notificationController.getUnreadCount);
router.put('/read-all', notificationController.markAllNotificationsAsRead);
router.put('/:notificationId/read', notificationController.markNotificationAsRead);
router.delete('/:notificationId', notificationController.deleteNotification);
router.delete('/', notificationController.deleteAllNotifications);

export default router;
