import express from 'express';
import { getMemberProfile, getMemberHistory } from '../controllers/memberController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

// Both routes require the user to be logged in
router.use(protect);

router.get('/me', getMemberProfile);
router.get('/me/history', getMemberHistory);

export default router;
