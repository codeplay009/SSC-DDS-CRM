import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import bcrypt from 'bcryptjs';
import Member from '../models/Member';
import Config from '../models/Config';
import AuditLog from '../models/AuditLog';
import Deposit from '../models/Deposit';
import Withdrawal from '../models/Withdrawal';

// @desc    Get all members
// @route   GET /api/admin/members
// @access  Private (Admin)
export const getMembers = asyncHandler(async (req: any, res: Response) => {
  const members = await Member.find({}).select('-passwordHash');
  res.json(members);
});

// @desc    Get member ledger history
// @route   GET /api/admin/members/:id/history
// @access  Private (Admin)
export const getMemberHistory = asyncHandler(async (req: any, res: Response) => {
  const memberId = req.params.id;
  const [deposits, withdrawals] = await Promise.all([
    Deposit.find({ memberId }).sort({ depositDate: -1 }),
    Withdrawal.find({ memberId }).sort({ requestedAt: -1 })
  ]);
  res.json({ deposits, withdrawals });
});

// @desc    Create a new member
// @route   POST /api/admin/members
// @access  Private (Admin)
export const createMember = asyncHandler(async (req: any, res: Response) => {
  const { memberId, name, email, phone, username, password, schemeStartDate } = req.body;

  const memberExists = await Member.findOne({ $or: [{ username }, { memberId }] });
  if (memberExists) {
    res.status(400);
    throw new Error('Member already exists with that username or ID');
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const member = await Member.create({
    memberId,
    name,
    email,
    phone,
    username,
    passwordHash,
    schemeStartDate: schemeStartDate || new Date(),
    currentBalance: 0,
    mustChangePassword: true,
  });

  await AuditLog.create({
    actor: req.user.username,
    action: 'credential.create',
    targetMemberId: member.memberId,
    details: 'Created new member account'
  });

  res.status(201).json({
    _id: member._id,
    memberId: member.memberId,
    name: member.name,
    username: member.username,
  });
});

// @desc    Update a member
// @route   PUT /api/admin/members/:id
// @access  Private (Admin)
export const updateMember = asyncHandler(async (req: any, res: Response) => {
  const member = await Member.findById(req.params.id);

  if (member) {
    const originalBalance = member.currentBalance;

    member.name = req.body.name || member.name;
    member.email = req.body.email || member.email;
    member.phone = req.body.phone || member.phone;
    member.status = req.body.status || member.status;
    
    if (req.body.username) {
      member.username = req.body.username;
    }
    
    if (req.body.currentBalance !== undefined && req.body.currentBalance !== member.currentBalance) {
      member.currentBalance = req.body.currentBalance;
    }

    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      member.passwordHash = await bcrypt.hash(req.body.password, salt);
    }

    const updatedMember = await member.save();

    await AuditLog.create({
      actor: req.user.username,
      action: 'member.edit',
      targetMemberId: member.memberId,
      before: { balance: originalBalance },
      after: { balance: updatedMember.currentBalance },
      details: 'Admin updated member details/balance'
    });

    res.json(updatedMember);
  } else {
    res.status(404);
    throw new Error('Member not found');
  }
});

// @desc    Get system config
// @route   GET /api/admin/config
// @access  Private (Admin)
export const getConfig = asyncHandler(async (req: any, res: Response) => {
  const config = await Config.findOne();
  res.json(config || {});
});

// @desc    Update system config
// @route   PUT /api/admin/config
// @access  Private (Admin)
export const updateConfig = asyncHandler(async (req: any, res: Response) => {
  let config = await Config.findOne();
  
  if (!config) {
    config = new Config(req.body);
  } else {
    config.baseAnnualInterestRate = req.body.baseAnnualInterestRate ?? config.baseAnnualInterestRate;
    config.slabs = req.body.slabs ?? config.slabs;
    config.sessionTimeoutMinutes = req.body.sessionTimeoutMinutes ?? config.sessionTimeoutMinutes;
    config.adminLockoutAttempts = req.body.adminLockoutAttempts ?? config.adminLockoutAttempts;
    config.calculationMethod = req.body.calculationMethod ?? config.calculationMethod;
  }
  
  config.updatedBy = req.user.username;
  const updatedConfig = await config.save();
  
  await AuditLog.create({
    actor: req.user.username,
    action: 'config.edit',
    details: 'System configuration updated'
  });

  res.json(updatedConfig);
});

// @desc    Get all audit logs
// @route   GET /api/admin/audit
// @access  Private (Admin)
export const getAuditLogs = asyncHandler(async (req: any, res: Response) => {
  const logs = await AuditLog.find().sort({ timestamp: -1 });
  res.json(logs);
});
