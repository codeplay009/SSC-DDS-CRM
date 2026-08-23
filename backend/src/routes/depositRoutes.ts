import express from 'express';
import { reportDeposit, confirmDeposit, getPendingDeposits } from '../controllers/depositController';
import { protect, adminOnly } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/pending', adminOnly, getPendingDeposits);
router.post('/', reportDeposit); // Members and admins can report
router.put('/:id/confirm', adminOnly, confirmDeposit); // Only admins can confirm

export default router;
