import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminUser extends Document {
  username: string;
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil?: Date;
  createdAt: Date;
}

const AdminUserSchema: Schema = new Schema({
  username: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  failedLoginAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

export default mongoose.model<IAdminUser>('AdminUser', AdminUserSchema);
