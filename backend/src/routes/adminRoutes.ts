import express from 'express';
import { getMembers, createMember, updateMember, getConfig, updateConfig, getAuditLogs, getMemberHistory } from '../controllers/adminController';
import { protect, adminOnly } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect, adminOnly);

router.route('/members')
  .get(getMembers)
  .post(createMember);

router.route('/members/:id')
  .put(updateMember);

router.route('/members/:id/history')
  .get(getMemberHistory);

router.route('/config')
  .get(getConfig)
  .put(updateConfig);

router.route('/audit')
  .get(getAuditLogs);

export default router;
