import Log from '../models/Log.js';
import Api from '../models/Api.js';
import { detectAnomalies, forecastLatency, calculateHealthScore, clusterErrors, buildApiFlow } from '../utils/mlEngine.js';
import { predictFailure, naturalLanguageSearch, generateFixCode, generateWeeklyReport } from '../utils/advancedAI.js';
import { calculateRiskScore } from '../utils/riskEngine.js';

export const getFlowHistory = async (req, res) => {
  try {
    const { apiId } = req.params;
    const limit = parseInt(req.query.limit) || 30;
    const logs = await Log.find({ apiId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .select('stages failurePoint responseTime statusCode success error timestamp');
    res.json({ success: true, data: logs.reverse() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getStageStats = async (req, res) => {
  try {
    const { apiId } = req.params;
    const logs = await Log.find({ apiId })
      .sort({ timestamp: -1 })
      .limit(100)
      .select('stages failurePoint success');

    const stageNames = ['dns', 'tcp', 'server', 'transfer'];
    const stats = {};

    stageNames.forEach(stage => {
      const values = logs.map(l => l.stages?.[stage]?.latency || 0).filter(v => v > 0);
      const failures = logs.filter(l => l.failurePoint === stage).length;
      stats[stage] = {
        avg: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0,
        max: values.length ? Math.max(...values) : 0,
        min: values.length ? Math.min(...values) : 0,
        failures,
        failureRate: logs.length ? parseFloat((failures / logs.length * 100).toFixed(1)) : 0,
      };
    });

    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAnomalies = async (req, res) => {
  try {
    const { apiId } = req.params;
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(100);
    if (!logs.length) return res.json({ success: true, data: null });
    const anomaly = await detectAnomalies(apiId, logs[0]);
    res.json({ success: true, data: anomaly });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getForecast = async (req, res) => {
  try {
    const { apiId } = req.params;
    const forecast = await forecastLatency(apiId);
    res.json({ success: true, data: forecast });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getHealthScore = async (req, res) => {
  try {
    const { apiId } = req.params;
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(50);
    const score = calculateHealthScore(logs);
    res.json({ success: true, data: score });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAllHealthScores = async (req, res) => {
  try {
    const apis = await Api.find();
    const scores = await Promise.all(apis.map(async (api) => {
      const logs = await Log.find({ apiId: api._id }).sort({ timestamp: -1 }).limit(50);
      const score = calculateHealthScore(logs);
      const riskScore = calculateRiskScore(logs);
      return { api: { _id: api._id, name: api.name, url: api.url, environment: api.environment }, ...score, riskScore };
    }));
    res.json({ success: true, data: scores });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getErrorClusters = async (req, res) => {
  try {
    const { apiId } = req.params;
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(200);
    const clusters = clusterErrors(logs);
    res.json({ success: true, data: clusters });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getApiFlow = async (req, res) => {
  try {
    const { apiId } = req.params;
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(50);
    const api = await Api.findById(apiId);
    const flow = buildApiFlow(logs);
    const riskScore = calculateRiskScore(logs);
    res.json({ success: true, data: { ...flow, api, riskScore, totalChecks: logs.length } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getPrediction = async (req, res) => {
  try {
    const { apiId } = req.params;
    const api = await Api.findById(apiId);
    if (!api) return res.status(404).json({ success: false, message: 'API not found' });
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(50);
    const prediction = await predictFailure(api, logs);
    res.json({ success: true, data: prediction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const nlSearch = async (req, res) => {
  try {
    const { query, apiId } = req.body;
    if (!query) return res.status(400).json({ success: false, message: 'Query required' });
    const filter = await naturalLanguageSearch(query, apiId);
    const logs = await Log.find(filter).populate('apiId', 'name url').sort({ timestamp: -1 }).limit(100);
    res.json({ success: true, data: logs, filter, count: logs.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getFixCode = async (req, res) => {
  try {
    const { apiId, clusterType } = req.body;
    const api = await Api.findById(apiId);
    const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(200);
    const clusters = clusterErrors(logs);
    const cluster = clusters.find(c => c.type === clusterType) || clusters[0];
    if (!cluster) return res.status(404).json({ success: false, message: 'No errors found' });
    const fix = await generateFixCode(api, cluster);
    res.json({ success: true, data: fix });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getWeeklyReport = async (req, res) => {
  try {
    const report = await generateWeeklyReport();
    if (!report) return res.status(500).json({ success: false, message: 'Could not generate report' });
    res.json({ success: true, data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
