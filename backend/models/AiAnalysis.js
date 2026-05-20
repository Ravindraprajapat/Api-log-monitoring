import mongoose from 'mongoose';

const aiAnalysisSchema = new mongoose.Schema({
  apiId: { type: mongoose.Schema.Types.ObjectId, ref: 'Api', required: true },
  riskLevel: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], required: true },
  riskScore: { type: Number, default: 0 },
  rootCause: { type: String, required: true },
  suggestion: { type: String, required: true },
  severity: { type: String },
  rawAnalysis: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('AiAnalysis', aiAnalysisSchema);
