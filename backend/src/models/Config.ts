import mongoose, { Schema, Document } from 'mongoose';

interface Slab {
  minMonths: number;
  maxMonths: number | null;
  type: 'penalty' | 'interest' | 'none';
  percent: number;
}

export interface IConfig extends Document {
  baseAnnualInterestRate: number;
  slabs: Slab[];
  sessionTimeoutMinutes: number;
  adminLockoutAttempts: number;
  calculationMethod: 'flat' | 'pro-rata';
  updatedBy?: string;
  updatedAt: Date;
}

const ConfigSchema: Schema = new Schema({
  baseAnnualInterestRate: { type: Number, default: 6 },
  slabs: [{
    minMonths: { type: Number, required: true },
    maxMonths: { type: Number, default: null }, // null means infinity/over
    type: { type: String, enum: ['penalty', 'interest', 'none'], required: true },
    percent: { type: Number, required: true }
  }],
  sessionTimeoutMinutes: { type: Number, default: 15 },
  adminLockoutAttempts: { type: Number, default: 5 },
  calculationMethod: { type: String, enum: ['flat', 'pro-rata'], default: 'pro-rata' },
  updatedBy: { type: String }
}, {
  timestamps: { createdAt: false, updatedAt: true }
});

export default mongoose.model<IConfig>('Config', ConfigSchema);
