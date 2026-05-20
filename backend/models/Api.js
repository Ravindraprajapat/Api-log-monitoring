import mongoose from 'mongoose';

const apiSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  url: { type: String, required: true, trim: true },
  interval: { type: Number, default: 30 },
  timeout: { type: Number, default: 5000 },
  active: { type: Boolean, default: true },
  environment: { type: String, enum: ['production', 'staging', 'development'], default: 'production' },
  tags: [{ type: String }],
  lastChecked: { type: Date },
  lastStatus: { type: String, enum: ['healthy', 'warning', 'critical', 'unknown'], default: 'unknown' },
  uptimePercentage: { type: Number, default: 100 },
}, { timestamps: true });

export default mongoose.model('Api', apiSchema);
