import mongoose from 'mongoose';

const logSchema = new mongoose.Schema({
  apiId: { type: mongoose.Schema.Types.ObjectId, ref: 'Api', required: true },
  responseTime: { type: Number, default: 0 },
  statusCode: { type: Number },
  success: { type: Boolean, required: true },
  error: { type: String },
  timestamp: { type: Date, default: Date.now },
});

logSchema.index({ apiId: 1, timestamp: -1 });

export default mongoose.model('Log', logSchema);
