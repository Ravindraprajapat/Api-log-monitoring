import { NavLink } from 'react-router-dom';
import { MdDashboard, MdApi, MdList, MdNotifications, MdPsychology, MdRadioButtonChecked, MdBubbleChart, MdAccountTree } from 'react-icons/md';
import { useSocket } from '../context/SocketContext';

const navItems = [
  { to: '/', icon: MdDashboard, label: 'Dashboard' },
  { to: '/apis', icon: MdApi, label: 'APIs' },
  { to: '/logs', icon: MdList, label: 'Logs' },
  { to: '/alerts', icon: MdNotifications, label: 'Alerts' },
  { to: '/ai-insights', icon: MdPsychology, label: 'AI Insights' },
  { to: '/ml-insights', icon: MdBubbleChart, label: 'ML & Flow' },
  { to: '/live-flow', icon: MdAccountTree, label: 'Live Flow' },
];

export default function Sidebar() {
  const { connected } = useSocket();

  return (
    <aside className="w-64 min-h-screen bg-dark-800 border-r border-dark-600 flex flex-col">
      <div className="p-6 border-b border-dark-600">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">AI</div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">API Failure</h1>
            <p className="text-blue-400 text-xs">Predictor</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-gray-400 hover:text-gray-200 hover:bg-dark-600'
              }`
            }>
            {({ isActive }) => (
              <>
                <Icon className={`text-lg ${isActive ? 'text-blue-400' : ''}`} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-dark-600">
        <div className="flex items-center gap-2 text-xs">
          <MdRadioButtonChecked className={connected ? 'text-green-400' : 'text-red-400'} />
          <span className={connected ? 'text-green-400' : 'text-red-400'}>
            {connected ? 'Live Connected' : 'Disconnected'}
          </span>
        </div>
      </div>
    </aside>
  );
}
