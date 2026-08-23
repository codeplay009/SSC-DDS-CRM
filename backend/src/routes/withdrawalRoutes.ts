import express from 'express';
import { requestWithdrawal, approveWithdrawal, getPendingWithdrawals, markWithdrawalPaid } from '../controllers/withdrawalController';
import { protect, adminOnly } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/pending', adminOnly, getPendingWithdrawals);
router.post('/', requestWithdrawal);
router.put('/:id/approve', adminOnly, approveWithdrawal);
router.put('/:id/paid', adminOnly, markWithdrawalPaid);

export default router;
