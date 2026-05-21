import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [liveMetrics, setLiveMetrics] = useState({});
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [aiInsights, setAiInsights] = useState([]);
  const [liveFlows, setLiveFlows] = useState({});  // keyed by apiId

  useEffect(() => {
    socketRef.current = io('http://localhost:5000', { transports: ['websocket'] });
    const s = socketRef.current;

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('metricsUpdated', (data) => {
      setLiveMetrics(prev => ({ ...prev, [data.apiId]: data }));
    });

    s.on('newLog', (log) => {
      setRecentLogs(prev => [log, ...prev].slice(0, 100));
    });

    s.on('alertCreated', (alert) => {
      setRecentAlerts(prev => [alert, ...prev].slice(0, 50));
      const icon = alert.severity === 'critical' ? '🚨' : '⚠️';
      toast[alert.severity === 'critical' ? 'error' : 'custom'](
        `${icon} ${alert.message}`,
        { duration: 5000, style: { background: '#0f1629', color: '#e2e8f0', border: '1px solid #1e2d4d' } }
      );
    });

    s.on('aiInsight', (insight) => {
      setAiInsights(prev => [insight, ...prev].slice(0, 20));
      toast('🤖 AI Analysis ready for ' + insight.apiName, {
        duration: 4000,
        style: { background: '#0f1629', color: '#8b5cf6', border: '1px solid #8b5cf6' },
      });
    });

    s.on('requestFlow', (flow) => {
      setLiveFlows(prev => ({
        ...prev,
        [flow.apiId]: {
          ...flow,
          history: [...(prev[flow.apiId]?.history || []), flow].slice(-50),
        },
      }));
    });

    return () => s.disconnect();
  }, []);

  return (
    <SocketContext.Provider value={{ connected, liveMetrics, recentAlerts, recentLogs, aiInsights, liveFlows, socket: socketRef.current }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
