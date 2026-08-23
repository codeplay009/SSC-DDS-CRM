import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import Member from '../models/Member';
import Deposit from '../models/Deposit';
import Withdrawal from '../models/Withdrawal';

// @desc    Get member profile
// @route   GET /api/members/me
// @access  Private (Member)
export const getMemberProfile = asyncHandler(async (req: any, res: Response) => {
  const member = await Member.findById(req.user._id).select('-passwordHash');
  if (member) {
    res.json(member);
  } else {
    res.status(404);
    throw new Error('Member not found');
  }
});

// @desc    Get member transaction history
// @route   GET /api/members/me/history
// @access  Private (Member)
export const getMemberHistory = asyncHandler(async (req: any, res: Response) => {
  const deposits = await Deposit.find({ memberId: req.user._id }).sort({ depositDate: -1 });
  const withdrawals = await Withdrawal.find({ memberId: req.user._id }).sort({ requestedAt: -1 });

  res.json({
    deposits,
    withdrawals,
  });
});
