import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdApi, MdCheckCircle, MdError, MdSpeed, MdTrendingUp } from 'react-icons/md';
import MetricCard from '../components/MetricCard';
import AlertBadge from '../components/AlertBadge';
import LatencyChart from '../charts/LatencyChart';
import FailureChart from '../charts/FailureChart';
import UptimeChart from '../charts/UptimeChart';
import StatusCodeChart from '../charts/StatusCodeChart';
import { apiService, logService, alertService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';

export default function Dashboard() {
  const [apis, setApis] = useState([]);
  const [logs, setLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const { recentLogs, recentAlerts, liveMetrics } = useSocket();

  const load = useCallback(async () => {
    const [a, l, al] = await Promise.all([
      apiService.getAll(), logService.getAll({ limit: 200 }), alertService.getAll({ limit: 20 })
    ]);
    setApis(a.data.data);
    setLogs(l.data.data);
    setAlerts(al.data.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const allLogs = [...recentLogs, ...logs].slice(0, 200);
  const allAlerts = [...recentAlerts, ...alerts].slice(0, 20);

  const healthy = apis.filter(a => a.lastStatus === 'healthy').length;
  const critical = apis.filter(a => a.lastStatus === 'critical').length;
  const avgLatency = allLogs.length
    ? Math.round(allLogs.slice(0, 50).reduce((s, l) => s + l.responseTime, 0) / Math.min(allLogs.length, 50))
    : 0;
  const uptime = allLogs.length
    ? ((allLogs.filter(l => l.success).length / allLogs.length) * 100).toFixed(1)
    : 100;

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard title="Total APIs" value={apis.length} icon={MdApi} color="blue" subtitle="Monitored endpoints" />
        <MetricCard title="Healthy" value={healthy} icon={MdCheckCircle} color="green" subtitle="All systems go" />
        <MetricCard title="Critical" value={critical} icon={MdError} color="red" subtitle="Needs attention" />
        <MetricCard title="Avg Latency" value={`${avgLatency}ms`} icon={MdSpeed} color="cyan" subtitle="Last 50 checks" />
        <MetricCard title="Uptime" value={`${uptime}%`} icon={MdTrendingUp} color="purple" subtitle="Overall uptime" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Latency Trend</h3>
          <LatencyChart logs={allLogs} />
        </div>
        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Failure Timeline</h3>
          <FailureChart logs={allLogs} />
        </div>
        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Uptime by Hour</h3>
          <UptimeChart logs={allLogs} />
        </div>
        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Status Code Distribution</h3>
          <StatusCodeChart logs={allLogs} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Recent Alerts</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {allAlerts.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-8">No alerts — all systems healthy ✅</p>
            ) : allAlerts.slice(0, 8).map((a, i) => <AlertBadge key={a._id || i} alert={a} />)}
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-white font-semibold mb-4 text-sm">Latest Logs</h3>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {allLogs.slice(0, 15).map((log, i) => (
              <motion.div key={log._id || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex items-center gap-3 py-1.5 border-b border-dark-600 last:border-0">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${log.success ? 'bg-green-400' : 'bg-red-400'}`} />
                <span className="text-gray-400 text-xs font-mono flex-1 truncate">
                  {log.apiId?.name || log.apiName || 'Unknown'}
                </span>
                <span className={`text-xs font-mono ${log.responseTime > 1000 ? 'text-yellow-400' : 'text-gray-400'}`}>
                  {log.responseTime}ms
                </span>
                <span className={`text-xs ${log.statusCode >= 400 ? 'text-red-400' : 'text-green-400'}`}>
                  {log.statusCode || 'ERR'}
                </span>
                <span className="text-gray-600 text-xs">{format(new Date(log.timestamp), 'HH:mm:ss')}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
