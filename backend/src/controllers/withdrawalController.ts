import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import Withdrawal from '../models/Withdrawal';
import Member from '../models/Member';
import Config from '../models/Config';
import AuditLog from '../models/AuditLog';
import { sendReceiptEmail, sendWithdrawalApprovalEmail } from '../utils/emailService';

// @desc    Get pending withdrawals
// @route   GET /api/withdrawals/pending
// @access  Private (Admin)
export const getPendingWithdrawals = asyncHandler(async (req: any, res: Response) => {
  const withdrawals = await Withdrawal.find({ status: { $in: ['requested', 'approved'] } })
    .populate('memberId', 'name username memberId currentBalance')
    .sort({ requestedAt: -1 });
  res.json(withdrawals);
});
// @desc    Request a withdrawal
// @route   POST /api/withdrawals
// @access  Private (Member or Admin on behalf)
export const requestWithdrawal = asyncHandler(async (req: any, res: Response) => {
  const { memberId, requestedAmount } = req.body;
  const targetMemberId = req.user.role === 'member' ? req.user._id : memberId;

  const member = await Member.findById(targetMemberId);
  if (!member) {
    res.status(404);
    throw new Error('Member not found');
  }

  if (member.currentBalance < requestedAmount) {
    res.status(400);
    throw new Error('Insufficient balance');
  }

  const withdrawal = new Withdrawal({
    memberId: targetMemberId,
    requestedAmount,
  });

  const createdWithdrawal = await withdrawal.save();
  res.status(201).json(createdWithdrawal);
});

// @desc    Approve and process a withdrawal
// @route   PUT /api/withdrawals/:id/approve
// @access  Private (Admin)
export const approveWithdrawal = asyncHandler(async (req: any, res: Response) => {
  const withdrawal = await Withdrawal.findById(req.params.id).populate('memberId');
  if (!withdrawal) {
    res.status(404);
    throw new Error('Withdrawal not found');
  }

  if (withdrawal.status !== 'requested') {
    res.status(400);
    throw new Error(`Withdrawal is already ${withdrawal.status}`);
  }

  const { expectedPaymentDate } = req.body;
  if (!expectedPaymentDate) {
    res.status(400);
    throw new Error('Expected Payment Date is required to approve withdrawal');
  }

  const member: any = withdrawal.memberId;
  const config = await Config.findOne(); // Assumes single config doc exists

  if (!config) {
    res.status(500);
    throw new Error('System configuration not found');
  }

  // Calculate Tenure
  const startDate = new Date(member.schemeStartDate).getTime();
  const now = Date.now();
  const diffTime = Math.abs(now - startDate);
  const tenureMonths = diffTime / (1000 * 60 * 60 * 24 * 30.44); // Approx months
  withdrawal.tenureMonths = tenureMonths;

  // Find Slab
  const slab = config.slabs.find(s => 
    tenureMonths >= s.minMonths && (s.maxMonths === null || tenureMonths < s.maxMonths)
  );

  let ruleApplied: 'penalty' | 'interest' | 'none' = 'none';
  let adjustmentPercent = 0;
  let adjustmentAmount = 0;

  if (slab) {
    ruleApplied = slab.type;
    adjustmentPercent = slab.percent;
    const actualPercent = config.calculationMethod === 'pro-rata' 
      ? (slab.percent / 12) * tenureMonths 
      : slab.percent;
      
    if (ruleApplied === 'penalty') {
      adjustmentAmount = -1 * (withdrawal.requestedAmount * (actualPercent / 100));
    } else if (ruleApplied === 'interest') {
      adjustmentAmount = withdrawal.requestedAmount * (actualPercent / 100);
    }
  }

  withdrawal.ruleApplied = ruleApplied;
  withdrawal.adjustmentPercent = adjustmentPercent;
  withdrawal.adjustmentAmount = adjustmentAmount;
  withdrawal.netPayout = withdrawal.requestedAmount + adjustmentAmount;

  // Check balance again (just to be safe)
  if (member.currentBalance < withdrawal.requestedAmount) {
    res.status(400);
    throw new Error('Insufficient balance to approve this withdrawal');
  }

  // Update status to approved (Do NOT deduct balance yet)
  withdrawal.status = 'approved';
  withdrawal.approvedBy = req.user.username;
  withdrawal.approvedAt = new Date();
  withdrawal.expectedPaymentDate = new Date(expectedPaymentDate);

  // Send Receipt
  let receiptSent = false;
  if (member.email) {
    const details = `Penalty/Interest applied: ₹${adjustmentAmount.toFixed(2)} (Net Payout: ₹${withdrawal.netPayout})`;
    receiptSent = await sendWithdrawalApprovalEmail(member.email, member.name, withdrawal.netPayout, expectedPaymentDate, details);
  }
  withdrawal.receiptSent = receiptSent;
  await withdrawal.save();

  // Audit Log
  await AuditLog.create({
    actor: req.user.username,
    action: 'withdrawal.approve',
    targetMemberId: member.memberId,
    before: { status: 'requested' },
    after: { status: 'approved', netPayout: withdrawal.netPayout, expectedPaymentDate },
    details: `Approved withdrawal application. Net payout: ₹${withdrawal.netPayout}. Expected on ${expectedPaymentDate}`
  });

  res.json({ withdrawal, message: 'Withdrawal approved. Pending manual payment.' });
});

// @desc    Mark a withdrawal as paid and deduct balance
// @route   PUT /api/withdrawals/:id/paid
// @access  Private (Admin)
export const markWithdrawalPaid = asyncHandler(async (req: any, res: Response) => {
  const withdrawal = await Withdrawal.findById(req.params.id).populate('memberId');
  if (!withdrawal) {
    res.status(404);
    throw new Error('Withdrawal not found');
  }

  if (withdrawal.status !== 'approved') {
    res.status(400);
    throw new Error(`Withdrawal cannot be marked as paid. Current status: ${withdrawal.status}`);
  }

  const member: any = withdrawal.memberId;

  // Deduct from balance
  const oldBalance = member.currentBalance;
  if (member.currentBalance < withdrawal.requestedAmount) {
    res.status(400);
    throw new Error('Insufficient balance to pay this withdrawal');
  }

  member.currentBalance -= withdrawal.requestedAmount;
  await member.save();

  withdrawal.status = 'paid';
  withdrawal.paidAt = new Date();
  await withdrawal.save();

  await AuditLog.create({
    actor: req.user.username,
    action: 'withdrawal.paid',
    targetMemberId: member.memberId,
    before: { balance: oldBalance, status: 'approved' },
    after: { balance: member.currentBalance, status: 'paid' },
    details: `Marked withdrawal as paid and deducted ₹${withdrawal.requestedAmount} from balance.`
  });

  res.json({ withdrawal, balance: member.currentBalance });
});
