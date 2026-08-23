import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditLog extends Document {
  timestamp: Date;
  actor: string;
  action: string;
  targetMemberId?: string;
  before?: any;
  after?: any;
  details?: string;
}

const AuditLogSchema: Schema = new Schema({
  timestamp: { type: Date, default: Date.now },
  actor: { type: String, required: true },
  action: { type: String, required: true },
  targetMemberId: { type: String },
  before: { type: Schema.Types.Mixed },
  after: { type: Schema.Types.Mixed },
  details: { type: String }
});

export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
