import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdSearch, MdFilterList, MdDownload } from 'react-icons/md';
import { logService, apiService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [apis, setApis] = useState([]);
  const [filter, setFilter] = useState({ status: '', apiId: '', search: '' });
  const [loading, setLoading] = useState(true);
  const { recentLogs } = useSocket();

  const load = useCallback(async () => {
    try {
      const [l, a] = await Promise.all([logService.getAll({ limit: 300 }), apiService.getAll()]);
      setLogs(l.data.data);
      setApis(a.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const allLogs = [...recentLogs, ...logs].slice(0, 300);

  const filtered = allLogs.filter(l => {
    if (filter.status === 'success' && !l.success) return false;
    if (filter.status === 'failure' && l.success) return false;
    if (filter.apiId && l.apiId?._id !== filter.apiId && l.apiId !== filter.apiId) return false;
    if (filter.search) {
      const s = filter.search.toLowerCase();
      return (l.apiId?.name || '').toLowerCase().includes(s) || (l.error || '').toLowerCase().includes(s);
    }
    return true;
  });

  const exportCSV = () => {
    const csv = ['Timestamp,API,Status,Latency,StatusCode,Error',
      ...filtered.map(l => `${l.timestamp},${l.apiId?.name || ''},${l.success ? 'success' : 'failure'},${l.responseTime},${l.statusCode || ''},${l.error || ''}`)
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'logs.csv'; a.click();
  };

  if (loading) return <div className="p-6 text-gray-400">Loading logs...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input className="input-field pl-9" placeholder="Search logs..."
            value={filter.search} onChange={e => setFilter(p => ({ ...p, search: e.target.value }))} />
        </div>
        <select className="input-field w-40" value={filter.status}
          onChange={e => setFilter(p => ({ ...p, status: e.target.value }))}>
          <option value="">All Status</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
        </select>
        <select className="input-field w-48" value={filter.apiId}
          onChange={e => setFilter(p => ({ ...p, apiId: e.target.value }))}>
          <option value="">All APIs</option>
          {apis.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
        <button onClick={exportCSV} className="btn-ghost flex items-center gap-2">
          <MdDownload /> Export
        </button>
        <span className="text-gray-500 text-sm">{filtered.length} logs</span>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-600">
                {['Status', 'API', 'Latency', 'Code', 'Error', 'Time'].map(h => (
                  <th key={h} className="text-left text-gray-500 text-xs font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map((log, i) => (
                <motion.tr key={log._id || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="border-b border-dark-700 hover:bg-dark-700/50 transition-colors">
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${log.success ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${log.success ? 'bg-green-400' : 'bg-red-400'}`} />
                      {log.success ? 'OK' : 'FAIL'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-300 font-medium">{log.apiId?.name || log.apiName || '—'}</td>
                  <td className={`px-4 py-2.5 font-mono text-xs ${log.responseTime > 1000 ? 'text-yellow-400' : log.responseTime > 2000 ? 'text-red-400' : 'text-gray-400'}`}>
                    {log.responseTime}ms
                  </td>
                  <td className={`px-4 py-2.5 font-mono text-xs ${!log.statusCode ? 'text-gray-600' : log.statusCode >= 500 ? 'text-red-400' : log.statusCode >= 400 ? 'text-yellow-400' : 'text-green-400'}`}>
                    {log.statusCode || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-red-400 text-xs max-w-xs truncate">{log.error || '—'}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs font-mono">
                    {format(new Date(log.timestamp), 'MM/dd HH:mm:ss')}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-gray-500 py-12">No logs found</p>
          )}
        </div>
      </div>
    </div>
  );
}
