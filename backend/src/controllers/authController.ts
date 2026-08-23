import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import bcrypt from 'bcryptjs';
import Member from '../models/Member';
import AdminUser from '../models/AdminUser';
import generateToken from '../utils/generateToken';

// @desc    Auth user & get token (Member or Admin)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const { username, password } = req.body;

  // Check Admin first
  const admin = await AdminUser.findOne({ username });
  if (admin) {
    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      res.status(401);
      throw new Error('Account locked due to too many failed attempts. Try again later.');
    }

    if (await bcrypt.compare(password, admin.passwordHash)) {
      admin.failedLoginAttempts = 0;
      admin.lockedUntil = undefined;
      await admin.save();

      res.json({
        _id: admin._id,
        username: admin.username,
        role: 'admin',
        token: generateToken(admin._id.toString(), 'admin'),
      });
      return;
    } else {
      admin.failedLoginAttempts += 1;
      if (admin.failedLoginAttempts >= 5) {
        admin.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      }
      await admin.save();
    }
  }

  // Check Member
  const member = await Member.findOne({ username });
  if (member && (await bcrypt.compare(password, member.passwordHash))) {
    if (member.status === 'inactive') {
      res.status(401);
      throw new Error('Account is inactive');
    }

    res.json({
      _id: member._id,
      memberId: member.memberId,
      name: member.name,
      role: 'member',
      mustChangePassword: member.mustChangePassword,
      token: generateToken(member._id.toString(), 'member'),
    });
    return;
  }

  res.status(401);
  throw new Error('Invalid username or password');
});

// @desc    Force password change for member
// @route   POST /api/auth/change-password
// @access  Private (Member)
export const changePassword = asyncHandler(async (req: any, res: Response) => {
  const { newPassword } = req.body;
  
  if (req.user.role !== 'member') {
    res.status(403);
    throw new Error('Only members can use this route');
  }

  const member = await Member.findById(req.user._id);
  if (member) {
    const salt = await bcrypt.genSalt(10);
    member.passwordHash = await bcrypt.hash(newPassword, salt);
    member.mustChangePassword = false;
    await member.save();

    res.json({ message: 'Password updated successfully' });
  } else {
    res.status(404);
    throw new Error('Member not found');
  }
});
