import { motion } from 'framer-motion';
import { MdEdit, MdDelete, MdPause, MdPlayArrow, MdPsychology } from 'react-icons/md';
import { useSocket } from '../context/SocketContext';

const statusDot = { healthy: 'bg-green-400', warning: 'bg-yellow-400', critical: 'bg-red-400', unknown: 'bg-gray-400' };

export default function ApiCard({ api, onEdit, onDelete, onToggle, onAnalyze }) {
  const { liveMetrics } = useSocket();
  const live = liveMetrics[api._id];
  const latency = live?.latency ?? null;
  const status = live?.healthStatus || api.lastStatus || 'unknown';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 hover:border-blue-500/30 transition-all duration-300"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${statusDot[status]} ${status !== 'unknown' ? 'animate-pulse' : ''}`} />
          <h3 className="text-white font-semibold text-sm">{api.name}</h3>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full capitalize status-${status}`}>{status}</span>
      </div>

      <p className="text-gray-500 text-xs truncate mb-3 font-mono">{api.url}</p>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="text-center">
          <p className="text-white font-bold text-sm">{latency !== null ? `${latency}ms` : '--'}</p>
          <p className="text-gray-500 text-xs">Latency</p>
        </div>
        <div className="text-center">
          <p className="text-white font-bold text-sm">{api.uptimePercentage?.toFixed(1) ?? '100'}%</p>
          <p className="text-gray-500 text-xs">Uptime</p>
        </div>
        <div className="text-center">
          <p className="text-white font-bold text-sm">{api.interval}s</p>
          <p className="text-gray-500 text-xs">Interval</p>
        </div>
      </div>

      <div className="flex items-center gap-1 mb-3">
        <span className={`text-xs px-2 py-0.5 rounded border ${
          api.environment === 'production' ? 'text-red-400 border-red-400/30 bg-red-400/10' :
          api.environment === 'staging' ? 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10' :
          'text-blue-400 border-blue-400/30 bg-blue-400/10'
        }`}>{api.environment}</span>
        {api.tags?.slice(0, 2).map(tag => (
          <span key={tag} className="text-xs px-2 py-0.5 rounded border text-gray-400 border-gray-600 bg-gray-400/5">{tag}</span>
        ))}
      </div>

      <div className="flex gap-1">
        <button onClick={() => onToggle(api)} title={api.active ? 'Pause' : 'Resume'}
          className={`p-1.5 rounded-lg transition-colors ${api.active ? 'text-yellow-400 hover:bg-yellow-400/10' : 'text-green-400 hover:bg-green-400/10'}`}>
          {api.active ? <MdPause /> : <MdPlayArrow />}
        </button>
        <button onClick={() => onAnalyze(api)} title="AI Analysis"
          className="p-1.5 rounded-lg text-purple-400 hover:bg-purple-400/10 transition-colors">
          <MdPsychology />
        </button>
        <button onClick={() => onEdit(api)} title="Edit"
          className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-400/10 transition-colors">
          <MdEdit />
        </button>
        <button onClick={() => onDelete(api._id)} title="Delete"
          className="p-1.5 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors ml-auto">
          <MdDelete />
        </button>
      </div>
    </motion.div>
  );
}
