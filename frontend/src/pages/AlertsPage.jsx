import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdCheckCircle } from 'react-icons/md';
import { alertService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const severityColors = {
  critical: 'text-red-400 bg-red-400/10 border-red-400/30',
  warning: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
  success: 'text-green-400 bg-green-400/10 border-green-400/30',
};

const typeIcons = { latency: '⚡', timeout: '⏱️', down: '🔴', error_spike: '💥' };

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState({ severity: '', resolved: '' });
  const [loading, setLoading] = useState(true);
  const { recentAlerts } = useSocket();

  const load = useCallback(async () => {
    try {
      const res = await alertService.getAll({ limit: 200 });
      setAlerts(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const allAlerts = [...recentAlerts, ...alerts].reduce((acc, a) => {
    if (!acc.find(x => x._id === a._id)) acc.push(a);
    return acc;
  }, []);

  const filtered = allAlerts.filter(a => {
    if (filter.severity && a.severity !== filter.severity) return false;
    if (filter.resolved === 'true' && !a.resolved) return false;
    if (filter.resolved === 'false' && a.resolved) return false;
    return true;
  });

  const handleResolve = async (id) => {
    await alertService.resolve(id);
    setAlerts(p => p.map(a => a._id === id ? { ...a, resolved: true } : a));
    toast.success('Alert resolved');
  };

  const counts = {
    total: allAlerts.length,
    critical: allAlerts.filter(a => a.severity === 'critical').length,
    unresolved: allAlerts.filter(a => !a.resolved).length,
  };

  if (loading) return <div className="p-6 text-gray-400">Loading alerts...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Alerts', value: counts.total, color: 'text-blue-400' },
          { label: 'Critical', value: counts.critical, color: 'text-red-400' },
          { label: 'Unresolved', value: counts.unresolved, color: 'text-yellow-400' },
        ].map(s => (
          <div key={s.label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-gray-500 text-xs mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <select className="input-field w-40" value={filter.severity}
          onChange={e => setFilter(p => ({ ...p, severity: e.target.value }))}>
          <option value="">All Severity</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="success">Success</option>
        </select>
        <select className="input-field w-40" value={filter.resolved}
          onChange={e => setFilter(p => ({ ...p, resolved: e.target.value }))}>
          <option value="">All Status</option>
          <option value="false">Unresolved</option>
          <option value="true">Resolved</option>
        </select>
        <span className="text-gray-500 text-sm self-center">{filtered.length} alerts</span>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">✅</p>
            <p className="text-gray-400">No alerts found</p>
          </div>
        ) : filtered.map((alert, i) => (
          <motion.div key={alert._id || i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className={`glass-card p-4 flex items-start gap-4 border ${severityColors[alert.severity]} ${alert.resolved ? 'opacity-50' : ''}`}>
            <span className="text-xl">{typeIcons[alert.type] || '⚠️'}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{alert.message}</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs opacity-60">{alert.apiId?.name || 'Unknown API'}</span>
                <span className="text-xs opacity-60">{format(new Date(alert.timestamp), 'MMM dd, HH:mm:ss')}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${severityColors[alert.severity]}`}>
                  {alert.severity}
                </span>
                {alert.resolved && <span className="text-xs text-green-400">✓ Resolved</span>}
              </div>
            </div>
            {!alert.resolved && (
              <button onClick={() => handleResolve(alert._id)}
                className="text-green-400 hover:bg-green-400/10 p-1.5 rounded-lg transition-colors flex-shrink-0">
                <MdCheckCircle className="text-lg" />
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
