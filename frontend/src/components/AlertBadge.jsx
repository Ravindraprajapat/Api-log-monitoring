import { motion } from 'framer-motion';

const severityStyles = {
  critical: 'text-red-400 bg-red-400/10 border-red-400/30',
  warning: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
  success: 'text-green-400 bg-green-400/10 border-green-400/30',
};

const typeIcons = { latency: '⚡', timeout: '⏱️', down: '🔴', error_spike: '💥' };

export default function AlertBadge({ alert }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex items-start gap-3 p-3 rounded-lg border ${severityStyles[alert.severity] || severityStyles.warning}`}
    >
      <span className="text-lg">{typeIcons[alert.type] || '⚠️'}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{alert.message}</p>
        <p className="text-xs opacity-60 mt-0.5">
          {alert.apiId?.name || alert.apiName} · {new Date(alert.timestamp).toLocaleTimeString()}
        </p>
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${severityStyles[alert.severity]}`}>
        {alert.severity}
      </span>
    </motion.div>
  );
}
