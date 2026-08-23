import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Member from './models/Member';
import Deposit from './models/Deposit';
import Withdrawal from './models/Withdrawal';
import AuditLog from './models/AuditLog';

dotenv.config();

const clearData = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;
    await mongoose.connect(MONGODB_URI as string);
    console.log('MongoDB Connected. Clearing test data...');

    await Member.deleteMany({});
    await Deposit.deleteMany({});
    await Withdrawal.deleteMany({});
    await AuditLog.deleteMany({});

    console.log('Test Members, Deposits, Withdrawals, and Audit Logs cleared!');
    console.log('NOTE: Admin User and Config remain intact so you can still log in.');
    process.exit(0);
  } catch (error) {
    console.error('Error clearing data:', error);
    process.exit(1);
  }
};

clearData();
