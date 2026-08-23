import mongoose, { Schema, Document } from 'mongoose';

export interface IMember extends Document {
  memberId: string;
  name: string;
  email: string;
  phone: string;
  username: string;
  passwordHash: string;
  mustChangePassword: boolean;
  schemeStartDate: Date;
  currentBalance: number;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

const MemberSchema: Schema = new Schema({
  memberId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  mustChangePassword: { type: Boolean, default: true },
  schemeStartDate: { type: Date, required: true },
  currentBalance: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, {
  timestamps: true
});

export default mongoose.model<IMember>('Member', MemberSchema);
