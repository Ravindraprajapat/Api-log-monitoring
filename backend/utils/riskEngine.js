export const calculateRiskScore = (logs) => {
  if (!logs || logs.length === 0) return 0;

  const recent = logs.slice(0, 20);
  const total = recent.length;

  const failureRate = recent.filter(l => !l.success).length / total;
  const avgLatency = recent.reduce((s, l) => s + l.responseTime, 0) / total;
  const timeoutRate = recent.filter(l => l.error && l.error.toLowerCase().includes('timeout')).length / total;

  const latencyWeight = 0.3;
  const errorWeight = 0.5;
  const timeoutWeight = 0.2;

  const latencyScore = Math.min((avgLatency / 3000) * 100, 100);
  const errorScore = failureRate * 100;
  const timeoutScore = timeoutRate * 100;

  const score = (latencyWeight * latencyScore) + (errorWeight * errorScore) + (timeoutWeight * timeoutScore);
  return Math.round(Math.min(score, 100));
};

export const getRiskLevel = (score) => {
  if (score <= 30) return 'LOW';
  if (score <= 70) return 'MEDIUM';
  return 'HIGH';
};

export const getHealthStatus = (logs) => {
  if (!logs || logs.length === 0) return 'unknown';
  const recent = logs.slice(0, 5);
  const avgLatency = recent.reduce((s, l) => s + l.responseTime, 0) / recent.length;
  const hasFailures = recent.some(l => !l.success);
  const allFailed = recent.every(l => !l.success);

  if (allFailed) return 'critical';
  if (hasFailures || avgLatency > 1000) return 'warning';
  if (avgLatency < 500) return 'healthy';
  return 'warning';
};

export const calculateUptime = (logs) => {
  if (!logs || logs.length === 0) return 100;
  const success = logs.filter(l => l.success).length;
  return parseFloat(((success / logs.length) * 100).toFixed(2));
};
