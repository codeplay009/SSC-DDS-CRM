import mongoose, { Schema, Document } from 'mongoose';

export interface IDeposit extends Document {
  memberId: mongoose.Types.ObjectId;
  amount: number;
  utr: string;
  depositDate: Date;
  confirmedBy?: string;
  confirmedAt?: Date;
  receiptSent: boolean;
  receiptChannel: 'email' | 'whatsapp' | 'none';
  createdAt: Date;
}

const DepositSchema: Schema = new Schema({
  memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
  amount: { type: Number, required: true },
  utr: { type: String, required: true, unique: true },
  depositDate: { type: Date, required: true },
  confirmedBy: { type: String },
  confirmedAt: { type: Date },
  receiptSent: { type: Boolean, default: false },
  receiptChannel: { type: String, enum: ['email', 'whatsapp', 'none'], default: 'none' }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

export default mongoose.model<IDeposit>('Deposit', DepositSchema);
