import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import Deposit from '../models/Deposit';
import Member from '../models/Member';
import AuditLog from '../models/AuditLog';
import { sendReceiptEmail } from '../utils/emailService';

// @desc    Get pending deposits
// @route   GET /api/deposits/pending
// @access  Private (Admin)
export const getPendingDeposits = asyncHandler(async (req: any, res: Response) => {
  const deposits = await Deposit.find({ confirmedBy: { $exists: false } })
    .populate('memberId', 'name username memberId')
    .sort({ depositDate: -1 });
  res.json(deposits);
});

// @desc    Report a new deposit
// @route   POST /api/deposits
// @access  Private
export const reportDeposit = asyncHandler(async (req: any, res: Response) => {
  const { memberId, amount, utr, depositDate } = req.body;
  
  // If a member is reporting, ensure they can only report for themselves
  const targetMemberId = req.user.role === 'member' ? req.user._id : memberId;

  const deposit = new Deposit({
    memberId: targetMemberId,
    amount,
    utr,
    depositDate: depositDate || Date.now(),
  });

  const createdDeposit = await deposit.save();
  res.status(201).json(createdDeposit);
});

// @desc    Confirm a deposit
// @route   PUT /api/deposits/:id/confirm
// @access  Private (Admin)
export const confirmDeposit = asyncHandler(async (req: any, res: Response) => {
  const deposit = await Deposit.findById(req.params.id).populate('memberId');

  if (!deposit) {
    res.status(404);
    throw new Error('Deposit not found');
  }

  if (deposit.confirmedBy) {
    res.status(400);
    throw new Error('Deposit is already confirmed');
  }

  const member: any = deposit.memberId; // Populated member document

  // Update Deposit
  deposit.confirmedBy = req.user.username;
  deposit.confirmedAt = new Date();
  
  // Send Receipt
  let receiptSent = false;
  let receiptChannel = 'none';

  if (member.email) {
    receiptSent = await sendReceiptEmail(member.email, member.name, deposit.amount, deposit.utr, 'Deposit');
    receiptChannel = receiptSent ? 'email' : 'none';
  } else if (member.phone) {
    receiptChannel = 'whatsapp'; // Flagged for manual sending
  }

  deposit.receiptSent = receiptSent;
  deposit.receiptChannel = receiptChannel as 'email' | 'whatsapp' | 'none';
  await deposit.save();

  // Update Member Balance
  const oldBalance = member.currentBalance;
  member.currentBalance += deposit.amount;
  await member.save();

  // Audit Log
  await AuditLog.create({
    actor: req.user.username,
    action: 'deposit.confirm',
    targetMemberId: member.memberId,
    before: { balance: oldBalance, depositId: deposit._id },
    after: { balance: member.currentBalance, confirmed: true },
    details: `Confirmed deposit of ₹${deposit.amount} with UTR ${deposit.utr}`
  });

  res.json({ deposit, balance: member.currentBalance });
});
