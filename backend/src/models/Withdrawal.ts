import mongoose, { Schema, Document } from 'mongoose';

export interface IWithdrawal extends Document {
  memberId: mongoose.Types.ObjectId;
  requestedAmount: number;
  requestedAt: Date;
  status: 'requested' | 'approved' | 'rejected' | 'paid';
  tenureMonths?: number;
  ruleApplied?: 'penalty' | 'interest' | 'none';
  adjustmentPercent?: number;
  adjustmentAmount?: number;
  netPayout?: number;
  approvedBy?: string;
  approvedAt?: Date;
  paidAt?: Date;
  expectedPaymentDate?: Date;
  receiptSent: boolean;
  notes?: string;
}

const WithdrawalSchema: Schema = new Schema({
  memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
  requestedAmount: { type: Number, required: true },
  requestedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['requested', 'approved', 'rejected', 'paid'], default: 'requested' },
  tenureMonths: { type: Number },
  ruleApplied: { type: String, enum: ['penalty', 'interest', 'none'] },
  adjustmentPercent: { type: Number },
  adjustmentAmount: { type: Number },
  netPayout: { type: Number },
  approvedBy: { type: String },
  approvedAt: { type: Date },
  paidAt: { type: Date },
  expectedPaymentDate: { type: Date },
  receiptSent: { type: Boolean, default: false },
  notes: { type: String }
});

export default mongoose.model<IWithdrawal>('Withdrawal', WithdrawalSchema);
