import AiAnalysis from '../models/AiAnalysis.js';
import Api from '../models/Api.js';
import Log from '../models/Log.js';
import { analyzeWithAI } from '../services/aiService.js';
import { calculateRiskScore } from '../utils/riskEngine.js';

export const getAiAnalyses = async (req, res) => {
  try {
    const { apiId } = req.query;
    const filter = apiId ? { apiId } : {};
    const analyses = await AiAnalysis.find(filter)
      .populate('apiId', 'name url environment')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: analyses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const triggerAnalysis = async (req, res) => {
  try {
    const { apiId } = req.body;
    const api = await Api.findById(apiId);
    if (!api) return res.status(404).json({ success: false, message: 'API not found' });

    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(50);
    const riskScore = calculateRiskScore(logs);
    const analysis = await analyzeWithAI(api, logs, riskScore);

    res.json({ success: true, data: analysis });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
