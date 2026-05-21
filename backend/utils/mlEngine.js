import Log from '../models/Log.js';

// Z-score based anomaly detection
export const detectAnomalies = async (apiId, currentLog) => {
  const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(100);
  if (logs.length < 10) return null;

  const latencies = logs.map(l => l.responseTime);
  const mean = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const std = Math.sqrt(latencies.reduce((s, l) => s + Math.pow(l - mean, 2), 0) / latencies.length);

  const zScore = std > 0 ? Math.abs((currentLog.responseTime - mean) / std) : 0;
  const isAnomaly = zScore > 2.5;

  // IQR method for error rate
  const errorRate = logs.filter(l => !l.success).length / logs.length;
  const recentErrorRate = logs.slice(0, 10).filter(l => !l.success).length / 10;
  const errorSpike = recentErrorRate > errorRate * 2.5 && recentErrorRate > 0.3;

  return {
    isAnomaly: isAnomaly || errorSpike,
    zScore: parseFloat(zScore.toFixed(2)),
    mean: Math.round(mean),
    std: Math.round(std),
    currentLatency: currentLog.responseTime,
    baseline: Math.round(mean),
    deviation: Math.round(currentLog.responseTime - mean),
    errorSpike,
    errorRate: parseFloat((errorRate * 100).toFixed(1)),
    recentErrorRate: parseFloat((recentErrorRate * 100).toFixed(1)),
    type: isAnomaly ? 'latency_anomaly' : errorSpike ? 'error_spike_anomaly' : null,
  };
};

// Latency forecasting using exponential smoothing
export const forecastLatency = async (apiId) => {
  const logs = await Log.find({ apiId }).sort({ timestamp: -1 }).limit(50);
  if (logs.length < 5) return [];

  const latencies = logs.reverse().map(l => l.responseTime);
  const alpha = 0.3; // smoothing factor
  let smoothed = latencies[0];
  const forecast = [];

  for (const val of latencies) {
    smoothed = alpha * val + (1 - alpha) * smoothed;
    forecast.push(Math.round(smoothed));
  }

  // predict next 5 points
  for (let i = 0; i < 5; i++) {
    smoothed = alpha * smoothed + (1 - alpha) * smoothed;
    forecast.push(Math.round(smoothed));
  }

  return forecast.slice(-15); // last 10 actual + 5 predicted
};

// Health scoring model A/B/C/D/F
export const calculateHealthScore = (logs) => {
  if (!logs || logs.length === 0) return { score: 100, grade: 'A', breakdown: {} };

  const recent = logs.slice(0, 50);
  const uptime = recent.filter(l => l.success).length / recent.length;
  const avgLatency = recent.reduce((s, l) => s + l.responseTime, 0) / recent.length;
  const timeouts = recent.filter(l => l.error?.includes('timeout')).length / recent.length;

  // trend: is latency getting worse?
  const firstHalf = recent.slice(recent.length / 2).reduce((s, l) => s + l.responseTime, 0) / (recent.length / 2);
  const secondHalf = recent.slice(0, recent.length / 2).reduce((s, l) => s + l.responseTime, 0) / (recent.length / 2);
  const trendScore = firstHalf <= secondHalf ? 1 : Math.max(0, 1 - (secondHalf - firstHalf) / firstHalf);

  const uptimeScore = uptime * 100;
  const latencyScore = Math.max(0, 100 - (avgLatency / 30));
  const timeoutScore = Math.max(0, 100 - timeouts * 200);

  const weighted =
    uptimeScore * 0.4 +
    latencyScore * 0.3 +
    timeoutScore * 0.2 +
    trendScore * 10 * 0.1;

  const score = Math.round(Math.min(100, Math.max(0, weighted)));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

  return {
    score,
    grade,
    breakdown: {
      uptime: parseFloat((uptime * 100).toFixed(1)),
      avgLatency: Math.round(avgLatency),
      timeoutRate: parseFloat((timeouts * 100).toFixed(1)),
      trend: trendScore > 0.8 ? 'improving' : trendScore > 0.5 ? 'stable' : 'degrading',
    },
  };
};

// Error pattern clustering
export const clusterErrors = (logs) => {
  const errors = logs.filter(l => !l.success && l.error);
  const clusters = {};

  errors.forEach(l => {
    let key = 'unknown';
    if (l.error?.includes('timeout')) key = 'timeout';
    else if (l.statusCode >= 500) key = 'server_error_5xx';
    else if (l.statusCode >= 400) key = 'client_error_4xx';
    else if (l.error?.includes('ECONNREFUSED')) key = 'connection_refused';
    else if (l.error?.includes('ENOTFOUND')) key = 'dns_failure';
    else if (l.error?.includes('certificate') || l.error?.includes('SSL')) key = 'ssl_error';

    if (!clusters[key]) clusters[key] = { type: key, count: 0, examples: [], lastSeen: null };
    clusters[key].count++;
    if (clusters[key].examples.length < 3) clusters[key].examples.push(l.error);
    if (!clusters[key].lastSeen || new Date(l.timestamp) > new Date(clusters[key].lastSeen)) {
      clusters[key].lastSeen = l.timestamp;
    }
  });

  return Object.values(clusters).sort((a, b) => b.count - a.count);
};

// API flow steps builder
export const buildApiFlow = (logs) => {
  const recent = logs.slice(0, 20);
  const steps = [
    { id: 'client', label: 'Client Request', type: 'source' },
    { id: 'dns', label: 'DNS Resolution', type: 'process' },
    { id: 'tcp', label: 'TCP Connection', type: 'process' },
    { id: 'server', label: 'Server Processing', type: 'process' },
    { id: 'response', label: 'Response', type: 'sink' },
  ];

  const failurePoint = (() => {
    const hasDns = recent.some(l => l.error?.includes('ENOTFOUND'));
    const hasConn = recent.some(l => l.error?.includes('ECONNREFUSED'));
    const hasTimeout = recent.some(l => l.error?.includes('timeout'));
    const has5xx = recent.some(l => l.statusCode >= 500);
    if (hasDns) return 'dns';
    if (hasConn) return 'tcp';
    if (hasTimeout) return 'server';
    if (has5xx) return 'server';
    return null;
  })();

  return { steps, failurePoint, successRate: recent.filter(l => l.success).length / recent.length };
};
