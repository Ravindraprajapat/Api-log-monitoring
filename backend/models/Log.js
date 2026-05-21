import mongoose from 'mongoose';

const stageSchema = new mongoose.Schema({
  latency: { type: Number, default: 0 },
  status: { type: String, enum: ['ok', 'slow', 'failed', 'skipped'], default: 'ok' },
}, { _id: false });

const logSchema = new mongoose.Schema({
  apiId: { type: mongoose.Schema.Types.ObjectId, ref: 'Api', required: true },
  responseTime: { type: Number, default: 0 },
  statusCode: { type: Number },
  success: { type: Boolean, required: true },
  error: { type: String },
  timestamp: { type: Date, default: Date.now },
  stages: {
    dns:      { type: stageSchema, default: () => ({}) },
    tcp:      { type: stageSchema, default: () => ({}) },
    server:   { type: stageSchema, default: () => ({}) },
    transfer: { type: stageSchema, default: () => ({}) },
  },
  failurePoint: { type: String, enum: ['dns', 'tcp', 'server', 'transfer', null], default: null },
});

logSchema.index({ apiId: 1, timestamp: -1 });

export default mongoose.model('Log', logSchema);
