import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import AdminUser from './models/AdminUser';
import Config from './models/Config';
import Member from './models/Member';

// Load env vars
dotenv.config();

const seedData = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined');
    }
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB Connected for Seeding');

    // Clear existing Admins & Config
    await AdminUser.deleteMany();
    await Config.deleteMany();

    // Create Admin
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('admin123', salt);

    await AdminUser.create({
      username: 'admin',
      passwordHash,
    });

    console.log('Admin account created (username: admin, password: admin123)');

    // Create Default Config
    await Config.create({
      baseAnnualInterestRate: 6,
      slabs: [
        { minMonths: 9, maxMonths: 12, type: 'interest', percent: 3 },
        { minMonths: 12, maxMonths: null, type: 'interest', percent: 6 },
      ],
      sessionTimeoutMinutes: 15,
      adminLockoutAttempts: 5,
      calculationMethod: 'pro-rata',
      updatedBy: 'system_seeder'
    });

    console.log('Default Config created');

    // Create Test Member
    await Member.deleteMany();
    const memberPasswordHash = await bcrypt.hash('password123', salt);
    await Member.create({
      memberId: 'M001',
      name: 'Test Member',
      username: 'member1',
      passwordHash: memberPasswordHash,
      schemeStartDate: new Date('2025-01-01'),
      currentBalance: 5000,
      status: 'active',
      mustChangePassword: false
    });

    console.log('Test Member created (username: member1, password: password123)');

    console.log('Data Imported successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`Error with seeder:`, error);
    process.exit(1);
  }
};

seedData();
