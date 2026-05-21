import { useState, useEffect, useCallback, useRef } from 'react';
import ReactFlow, {
  Background, Controls,
  useNodesState, useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { mlService, apiService } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';

// ── Constants ────────────────────────────────────────────────────
const STAGES = ['dns', 'tcp', 'server', 'transfer'];

const STAGE_META = {
  dns:      { label: 'DNS Resolve',      icon: '🌐', desc: 'Domain name lookup' },
  tcp:      { label: 'TCP Connect',      icon: '🔌', desc: 'Establish connection' },
  server:   { label: 'Server Process',   icon: '⚙️',  desc: 'Backend processing' },
  transfer: { label: 'Data Transfer',    icon: '📦', desc: 'Response download' },
};

const statusColor = (status) => ({
  ok:      { bg: 'rgba(16,185,129,0.15)', border: '#10b981', text: '#10b981', dot: '#10b981' },
  slow:    { bg: 'rgba(245,158,11,0.15)', border: '#f59e0b', text: '#f59e0b', dot: '#f59e0b' },
  failed:  { bg: 'rgba(239,68,68,0.15)',  border: '#ef4444', text: '#ef4444', dot: '#ef4444' },
  skipped: { bg: 'rgba(107,114,128,0.1)', border: '#374151', text: '#6b7280', dot: '#374151' },
}[status] || { bg: 'rgba(59,130,246,0.1)', border: '#3b82f6', text: '#3b82f6', dot: '#3b82f6' });

// ── Build React Flow nodes ───────────────────────────────────────
const buildNodes = (stages, failurePoint, isLive) => {
  const positions = [
    { x: 20,  y: 120 },
    { x: 200, y: 20  },
    { x: 380, y: 120 },
    { x: 560, y: 20  },
    { x: 740, y: 120 },
    { x: 920, y: 20  },
  ];

  const allNodes = [
    { id: 'client', label: 'Client', icon: '💻', desc: 'Outgoing request', stage: null },
    ...STAGES.map(s => ({ id: s, label: STAGE_META[s].label, icon: STAGE_META[s].icon, desc: STAGE_META[s].desc, stage: s })),
    { id: 'response', label: 'Response', icon: '✅', desc: 'Final result', stage: null },
  ];

  return allNodes.map((n, i) => {
    const stageData = n.stage ? stages?.[n.stage] : null;
    const isFail = n.id === failurePoint;
    const isAfterFail = failurePoint && STAGES.indexOf(n.id) > STAGES.indexOf(failurePoint);
    const s = isFail ? 'failed' : isAfterFail ? 'skipped' : stageData ? stageData.status : 'ok';
    const c = statusColor(s);

    return {
      id: n.id,
      position: positions[i],
      data: {
        label: (
          <div style={{ textAlign: 'center', minWidth: 110 }}>
            <div style={{ fontSize: 20, marginBottom: 2 }}>{n.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 11, color: c.text }}>{n.label}</div>
            {stageData && (
              <div style={{ fontSize: 10, color: c.text, marginTop: 2, fontFamily: 'monospace' }}>
                {stageData.latency}ms
              </div>
            )}
            {isFail && isLive && (
              <div style={{ fontSize: 9, color: '#ef4444', marginTop: 2, fontWeight: 700 }}>
                ⚠ FAILURE
              </div>
            )}
            <div style={{ fontSize: 8, color: '#6b7280', marginTop: 1 }}>{n.desc}</div>
          </div>
        ),
      },
      style: {
        background: c.bg,
        border: `2px solid ${c.border}`,
        borderRadius: 12,
        padding: '8px 4px',
        boxShadow: isFail && isLive ? `0 0 16px ${c.border}` : 'none',
      },
    };
  });
};

const buildEdges = (stages, failurePoint) => {
  const pairs = [
    ['client', 'dns'],
    ['dns', 'tcp'],
    ['tcp', 'server'],
    ['server', 'transfer'],
    ['transfer', 'response'],
  ];

  return pairs.map(([src, tgt], i) => {
    const failIdx = STAGES.indexOf(failurePoint);
    const edgeIdx = i - 1; // offset since client is before dns
    const isFailed = failurePoint && edgeIdx >= failIdx;
    const stageKey = STAGES[i];
    const latency = stageKey && stages?.[stageKey]?.latency;

    return {
      id: `e-${src}-${tgt}`,
      source: src, target: tgt,
      animated: !isFailed,
      label: latency ? `${latency}ms` : '',
      labelStyle: { fill: '#9ca3af', fontSize: 9 },
      labelBgStyle: { fill: '#0a0e1a', fillOpacity: 0.8 },
      style: {
        stroke: isFailed ? '#374151' : '#3b82f6',
        strokeWidth: 2,
        strokeDasharray: isFailed ? '5 5' : '0',
      },
    };
  });
};

// ── Waterfall Bar ────────────────────────────────────────────────
const WaterfallChart = ({ stages }) => {
  if (!stages) return null;
  const data = STAGES.map(s => ({
    name: STAGE_META[s].label.replace(' ', '\n'),
    latency: stages[s]?.latency || 0,
    status: stages[s]?.status || 'skipped',
  }));

  const barColor = (status) =>
    status === 'ok' ? '#10b981' : status === 'slow' ? '#f59e0b' : status === 'failed' ? '#ef4444' : '#374151';

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 30 }}>
        <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 9 }} unit="ms" />
        <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 9 }} width={80} />
        <Tooltip
          contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4d', borderRadius: 8, fontSize: 11 }}
          formatter={(v) => [`${v}ms`, 'Latency']}
        />
        <Bar dataKey="latency" radius={[0, 4, 4, 0]}>
          {data.map((d, i) => <Cell key={i} fill={barColor(d.status)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

// ── Heatmap ──────────────────────────────────────────────────────
const HeatmapGrid = ({ history }) => {
  if (!history?.length) return <p className="text-gray-500 text-xs text-center py-4">Waiting for data...</p>;

  const getHeat = (latency, stage) => {
    const thresholds = { dns: [50, 200], tcp: [100, 300], server: [500, 2000], transfer: [100, 500] };
    const [warn, crit] = thresholds[stage] || [200, 1000];
    if (latency === 0) return '#1e2d4d';
    if (latency < warn) return '#10b981';
    if (latency < crit) return '#f59e0b';
    return '#ef4444';
  };

  const recent = history.slice(-20);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="text-gray-500 text-left px-2 py-1 w-20">Stage</th>
            {recent.map((_, i) => (
              <th key={i} className="text-gray-600 px-0.5 py-1 text-center" style={{ fontSize: 8 }}>
                {i === recent.length - 1 ? 'now' : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {STAGES.map(stage => (
            <tr key={stage}>
              <td className="text-gray-400 px-2 py-1 font-medium">{STAGE_META[stage].icon} {stage}</td>
              {recent.map((h, i) => {
                const latency = h.stages?.[stage]?.latency || 0;
                const color = getHeat(latency, stage);
                return (
                  <td key={i} className="px-0.5 py-1">
                    <div title={`${latency}ms`} style={{ background: color, width: 14, height: 20, borderRadius: 2, margin: '0 auto' }} />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center gap-3 mt-2 px-2">
        {[['#10b981', 'Fast'], ['#f59e0b', 'Slow'], ['#ef4444', 'Critical'], ['#1e2d4d', 'N/A']].map(([c, l]) => (
          <span key={l} className="flex items-center gap-1 text-xs text-gray-500">
            <span style={{ background: c, width: 10, height: 10, borderRadius: 2, display: 'inline-block' }} />{l}
          </span>
        ))}
      </div>
    </div>
  );
};

// ── Request Timeline ─────────────────────────────────────────────
const RequestTimeline = ({ history }) => {
  if (!history?.length) return <p className="text-gray-500 text-xs text-center py-4">No requests yet...</p>;

  return (
    <div className="space-y-1 max-h-64 overflow-y-auto">
      <AnimatePresence>
        {[...history].reverse().slice(0, 15).map((h, i) => (
          <motion.div key={h.timestamp} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 py-1.5 border-b border-dark-700 last:border-0">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${h.success ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-gray-500 text-xs w-16 flex-shrink-0 font-mono">
              {format(new Date(h.timestamp), 'HH:mm:ss')}
            </span>
            <div className="flex gap-1 flex-1">
              {STAGES.map(s => {
                const st = h.stages?.[s];
                const c = statusColor(st?.status || 'skipped');
                return (
                  <div key={s} title={`${STAGE_META[s].label}: ${st?.latency || 0}ms`}
                    style={{ background: c.border, opacity: st?.status === 'skipped' ? 0.2 : 1 }}
                    className="h-4 rounded text-center flex items-center justify-center"
                    css={{ flex: `${(st?.latency || 1)}` }}>
                    <span style={{ fontSize: 8, color: '#fff', padding: '0 2px' }}>{st?.latency || 0}</span>
                  </div>
                );
              })}
            </div>
            <span className={`text-xs font-mono flex-shrink-0 ${h.totalLatency > 1000 ? 'text-yellow-400' : 'text-gray-400'}`}>
              {h.totalLatency}ms
            </span>
            {h.failurePoint && (
              <span className="text-xs text-red-400 flex-shrink-0">✗ {h.failurePoint}</span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ── Stage Stats Cards ────────────────────────────────────────────
const StageStatsCards = ({ stats }) => {
  if (!stats) return null;
  return (
    <div className="grid grid-cols-4 gap-3">
      {STAGES.map(s => {
        const d = stats[s];
        const c = d?.failureRate > 20 ? 'text-red-400' : d?.failureRate > 5 ? 'text-yellow-400' : 'text-green-400';
        return (
          <div key={s} className="bg-dark-700 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <span>{STAGE_META[s].icon}</span>
              <span className="text-white text-xs font-semibold">{STAGE_META[s].label}</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Avg</span>
                <span className="text-white font-mono">{d?.avg ?? 0}ms</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Max</span>
                <span className="text-yellow-400 font-mono">{d?.max ?? 0}ms</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Failures</span>
                <span className={`font-mono font-bold ${c}`}>{d?.failureRate ?? 0}%</span>
              </div>
            </div>
            <div className="mt-2 bg-dark-900 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full ${d?.failureRate > 20 ? 'bg-red-500' : d?.failureRate > 5 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(d?.failureRate * 3 || 0, 100)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── Main Page ────────────────────────────────────────────────────
export default function LiveFlowPage() {
  const { liveFlows } = useSocket();
  const [apis, setApis] = useState([]);
  const [selectedApi, setSelectedApi] = useState('');
  const [stageStats, setStageStats] = useState(null);
  const [activeTab, setActiveTab] = useState('flow');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [lastFlow, setLastFlow] = useState(null);
  const [isLive, setIsLive] = useState(true);
  const prevFlowRef = useRef(null);

  useEffect(() => {
    apiService.getAll().then(r => setApis(r.data.data));
  }, []);

  // Load stage stats when API selected
  useEffect(() => {
    if (!selectedApi) return;
    mlService.getStageStats?.(selectedApi)
      .then(r => setStageStats(r.data.data))
      .catch(() => {});
  }, [selectedApi]);

  // React to live socket flow updates
  useEffect(() => {
    if (!selectedApi || !isLive) return;
    const flow = liveFlows[selectedApi];
    if (!flow || flow === prevFlowRef.current) return;
    prevFlowRef.current = flow;
    setLastFlow(flow);
    setNodes(buildNodes(flow.stages, flow.failurePoint, true));
    setEdges(buildEdges(flow.stages, flow.failurePoint));
  }, [liveFlows, selectedApi, isLive]);

  const handleApiChange = async (id) => {
    setSelectedApi(id);
    setLastFlow(null);
    setNodes([]);
    setEdges([]);
    if (!id) return;
    try {
      const [fh, ss] = await Promise.all([
        mlService.getFlowHistory(id),
        mlService.getStageStats(id),
      ]);
      setStageStats(ss.data.data);
      const history = fh.data.data;
      if (history?.length) {
        const latest = history[history.length - 1];
        const flow = { stages: latest.stages, failurePoint: latest.failurePoint, totalLatency: latest.responseTime, success: latest.success };
        setLastFlow({ ...flow, history });
        setNodes(buildNodes(flow.stages, flow.failurePoint, false));
        setEdges(buildEdges(flow.stages, flow.failurePoint));
      }
    } catch (err) { console.error(err); }
  };

  const liveHistory = selectedApi ? liveFlows[selectedApi]?.history : [];
  const displayHistory = liveHistory?.length ? liveHistory : lastFlow?.history || [];

  const tabs = [
    { id: 'flow',      label: '🔀 Live Flow' },
    { id: 'waterfall', label: '📊 Waterfall' },
    { id: 'heatmap',   label: '🌡️ Heatmap' },
    { id: 'timeline',  label: '📋 Timeline' },
    { id: 'stats',     label: '📈 Stage Stats' },
  ];

  return (
    <div className="p-6 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-lg">🔀 Live Request Flow</h2>
          <p className="text-gray-500 text-xs mt-0.5">Real-time per-stage latency tracking — DNS · TCP · Server · Transfer</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsLive(p => !p)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${isLive ? 'bg-green-400/10 text-green-400 border-green-400/30' : 'bg-dark-600 text-gray-400 border-dark-500'}`}>
            <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
            {isLive ? 'LIVE' : 'PAUSED'}
          </button>
          <select className="input-field w-56" value={selectedApi} onChange={e => handleApiChange(e.target.value)}>
            <option value="">Select API...</option>
            {apis.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
          </select>
        </div>
      </div>

      {/* Live status bar */}
      {lastFlow && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className={`flex items-center gap-4 px-4 py-2.5 rounded-xl border text-sm ${lastFlow.success ? 'bg-green-400/10 border-green-400/20' : 'bg-red-400/10 border-red-400/20'}`}>
          <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${lastFlow.success ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className={lastFlow.success ? 'text-green-400' : 'text-red-400'}>
            {lastFlow.success ? '✓ Request Successful' : `✗ Failed at ${lastFlow.failurePoint?.toUpperCase() || 'UNKNOWN'}`}
          </span>
          <span className="text-gray-400">Total: <span className="text-white font-mono font-bold">{lastFlow.totalLatency}ms</span></span>
          {STAGES.map(s => lastFlow.stages?.[s]?.latency > 0 && (
            <span key={s} className="text-gray-500 text-xs">
              {STAGE_META[s].icon} <span className={`font-mono ${statusColor(lastFlow.stages[s].status).text}`}>{lastFlow.stages[s].latency}ms</span>
            </span>
          ))}
          {lastFlow.statusCode && <span className={`ml-auto text-xs font-mono px-2 py-0.5 rounded ${lastFlow.statusCode >= 400 ? 'text-red-400 bg-red-400/10' : 'text-green-400 bg-green-400/10'}`}>{lastFlow.statusCode}</span>}
        </motion.div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-800 p-1 rounded-xl border border-dark-600 w-fit">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === t.id ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="glass-card p-5">

        {/* Live Flow Graph */}
        {activeTab === 'flow' && (
          <div>
            <div className="flex items-center gap-4 mb-3 text-xs">
              {[['#10b981', 'Fast (<100ms)'], ['#f59e0b', 'Slow (>100ms)'], ['#ef4444', 'Failed'], ['#374151', 'Skipped']].map(([c, l]) => (
                <span key={l} className="flex items-center gap-1 text-gray-400">
                  <span style={{ background: c, width: 10, height: 10, borderRadius: 3, display: 'inline-block' }} />{l}
                </span>
              ))}
            </div>
            {!selectedApi ? (
              <div className="text-center py-20">
                <p className="text-4xl mb-3">🔀</p>
                <p className="text-gray-400">Select an API to see live request flow</p>
                <p className="text-gray-600 text-xs mt-1">Updates automatically on every monitoring check</p>
              </div>
            ) : (
              <div style={{ height: 340, background: '#0a0e1a', borderRadius: 12, border: '1px solid #1e2d4d' }}>
                <ReactFlow
                  nodes={nodes} edges={edges}
                  onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
                  fitView fitViewOptions={{ padding: 0.25 }}
                  nodesDraggable={false} nodesConnectable={false}
                  proOptions={{ hideAttribution: true }}
                >
                  <Background color="#1e2d4d" gap={24} size={1} />
                  <Controls style={{ background: '#0f1629', border: '1px solid #1e2d4d' }} />
                </ReactFlow>
              </div>
            )}
          </div>
        )}

        {/* Waterfall */}
        {activeTab === 'waterfall' && (
          <div>
            <h3 className="text-white font-semibold mb-1 text-sm">📊 Request Waterfall (Latest Check)</h3>
            <p className="text-gray-500 text-xs mb-4">Like Chrome DevTools Network tab — shows time spent at each stage</p>
            {lastFlow?.stages ? (
              <>
                <WaterfallChart stages={lastFlow.stages} />
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {STAGES.map(s => {
                    const d = lastFlow.stages[s];
                    const c = statusColor(d?.status);
                    return (
                      <div key={s} style={{ borderColor: c.border }} className="bg-dark-700 rounded-lg p-3 border">
                        <p className="text-xs text-gray-400 mb-1">{STAGE_META[s].icon} {STAGE_META[s].label}</p>
                        <p style={{ color: c.text }} className="text-xl font-bold font-mono">{d?.latency ?? 0}ms</p>
                        <p style={{ color: c.text }} className="text-xs capitalize">{d?.status || 'skipped'}</p>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-gray-500">Select an API to see waterfall</div>
            )}
          </div>
        )}

        {/* Heatmap */}
        {activeTab === 'heatmap' && (
          <div>
            <h3 className="text-white font-semibold mb-1 text-sm">🌡️ Stage Latency Heatmap</h3>
            <p className="text-gray-500 text-xs mb-4">Each column = one request · Each row = one stage · Color = latency severity</p>
            <HeatmapGrid history={displayHistory} />
          </div>
        )}

        {/* Timeline */}
        {activeTab === 'timeline' && (
          <div>
            <h3 className="text-white font-semibold mb-1 text-sm">📋 Request Timeline</h3>
            <p className="text-gray-500 text-xs mb-4">Last 15 requests — colored segments show time per stage</p>
            <RequestTimeline history={displayHistory} />
          </div>
        )}

        {/* Stage Stats */}
        {activeTab === 'stats' && (
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm">📈 Per-Stage Statistics (Last 100 checks)</h3>
            {stageStats ? <StageStatsCards stats={stageStats} /> : (
              <div className="text-center py-12 text-gray-500">Select an API to see stage statistics</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
