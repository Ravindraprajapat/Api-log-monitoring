import { useLocation } from 'react-router-dom';
import { MdRefresh } from 'react-icons/md';
import { useSocket } from '../context/SocketContext';

const titles = {
  '/': 'Dashboard',
  '/apis': 'API Management',
  '/logs': 'Logs',
  '/alerts': 'Alerts',
  '/ai-insights': 'AI Insights',
};

export default function Navbar({ onRefresh }) {
  const location = useLocation();
  const { recentAlerts } = useSocket();
  const unresolved = recentAlerts.filter(a => !a.resolved).length;

  return (
    <header className="h-16 bg-dark-800 border-b border-dark-600 flex items-center justify-between px-6">
      <h2 className="text-white font-semibold text-lg">{titles[location.pathname] || 'AI API Failure Predictor'}</h2>
      <div className="flex items-center gap-4">
        {unresolved > 0 && (
          <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30">
            {unresolved} alerts
          </span>
        )}
        <button onClick={onRefresh} className="p-2 text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg transition-colors">
          <MdRefresh className="text-xl" />
        </button>
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">U</div>
      </div>
    </header>
  );
}
