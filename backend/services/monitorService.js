import Api from '../models/Api.js';
import Log from '../models/Log.js';
import Alert from '../models/Alert.js';
import { calculateRiskScore, getHealthStatus, calculateUptime } from '../utils/riskEngine.js';
import { analyzeWithAI } from './aiService.js';
import { measureStages } from './stageTiming.js';

let io;
export const setSocketIO = (socketIO) => { io = socketIO; };
const emit = (event, data) => { if (io) io.emit(event, data); };

export const monitorApi = async (api) => {
  // Measure real per-stage latency
  const result = await measureStages(api.url, api.timeout);

  const logData = {
    apiId:        api._id,
    responseTime: result.responseTime,
    statusCode:   result.statusCode,
    success:      result.success,
    error:        result.error || null,
    timestamp:    new Date(),
    stages:       result.stages,
    failurePoint: result.failurePoint,
  };

  const log = await Log.create(logData);

  // Emit new log
  emit('newLog', { ...logData, apiName: api.name });

  // Emit live request flow with stage data
  emit('requestFlow', {
    apiId:        api._id.toString(),
    apiName:      api.name,
    stages:       result.stages,
    failurePoint: result.failurePoint,
    totalLatency: result.responseTime,
    statusCode:   result.statusCode,
    success:      result.success,
    error:        result.error,
    timestamp:    logData.timestamp,
  });

  // Compute metrics
  const recentLogs = await Log.find({ apiId: api._id }).sort({ timestamp: -1 }).limit(50);
  const riskScore   = calculateRiskScore(recentLogs);
  const healthStatus = getHealthStatus(recentLogs);
  const uptime      = calculateUptime(recentLogs);

  await Api.findByIdAndUpdate(api._id, {
    lastChecked: new Date(),
    lastStatus: healthStatus,
    uptimePercentage: uptime,
  });

  emit('metricsUpdated', {
    apiId: api._id, riskScore, healthStatus, uptime,
    latency: result.responseTime,
  });

  await checkAndCreateAlerts(api, logData, recentLogs, riskScore);

  if (riskScore > 50) {
    const analysis = await analyzeWithAI(api, recentLogs, riskScore);
    if (analysis) emit('aiInsight', { apiId: api._id, apiName: api.name, ...analysis.toObject() });
  }

  return log;
};

const checkAndCreateAlerts = async (api, logData, recentLogs, riskScore) => {
  const alerts = [];

  if (!logData.success && logData.error?.includes('timeout')) {
    alerts.push({ apiId: api._id, type: 'timeout', message: `${api.name} timed out after ${api.timeout}ms`, severity: 'critical' });
  }
  if (!logData.success && logData.statusCode >= 500) {
    const recent500 = recentLogs.slice(0, 5).filter(l => l.statusCode >= 500).length;
    if (recent500 >= 3) {
      alerts.push({ apiId: api._id, type: 'error_spike', message: `${api.name} has ${recent500} server errors in last 5 checks`, severity: 'critical' });
    }
  }
  if (logData.responseTime > 2000) {
    alerts.push({ apiId: api._id, type: 'latency', message: `${api.name} latency is ${logData.responseTime}ms (threshold: 2000ms)`, severity: logData.responseTime > 4000 ? 'critical' : 'warning' });
  }
  const recentFailures = recentLogs.slice(0, 5).filter(l => !l.success).length;
  if (recentFailures >= 4) {
    alerts.push({ apiId: api._id, type: 'down', message: `${api.name} appears to be down (${recentFailures}/5 recent checks failed)`, severity: 'critical' });
  }

  for (const alertData of alerts) {
    const created = await Alert.create(alertData);
    emit('alertCreated', { ...created.toObject(), apiName: api.name });
  }
};
