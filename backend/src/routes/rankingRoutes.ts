import { Router } from 'express';
import * as rankingController from '../controllers/rankingController.js';

const router = Router();

router.get('/', rankingController.getRankings);
router.get('/user/:userId', rankingController.getUserRanking);
router.get('/leaderboard', rankingController.getLeaderboard);

export default router;
