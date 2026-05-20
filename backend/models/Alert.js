import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
  apiId: { type: mongoose.Schema.Types.ObjectId, ref: 'Api', required: true },
  type: { type: String, enum: ['latency', 'timeout', 'down', 'error_spike'], required: true },
  message: { type: String, required: true },
  severity: { type: String, enum: ['success', 'warning', 'critical'], required: true },
  resolved: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
});

alertSchema.index({ apiId: 1, timestamp: -1 });

export default mongoose.model('Alert', alertSchema);
