import { useCallback, useEffect, useState } from 'react';
import ReactFlow, { Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { mlService } from '../services/api';
import { motion } from 'framer-motion';
import { MdRefresh } from 'react-icons/md';

const nodeStyle = (status) => ({
  padding: '10px 16px',
  borderRadius: 10,
  border: `2px solid ${status === 'fail' ? '#ef4444' : status === 'warn' ? '#f59e0b' : '#10b981'}`,
  background: status === 'fail' ? 'rgba(239,68,68,0.15)' : status === 'warn' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
  color: '#e2e8f0',
  fontSize: 12,
  fontWeight: 600,
  minWidth: 140,
  textAlign: 'center',
});

const buildNodes = (flow) => {
  if (!flow) return [];
  const { steps, failurePoint, successRate } = flow;
  const positions = [
    { x: 50, y: 200 },
    { x: 250, y: 100 },
    { x: 450, y: 200 },
    { x: 650, y: 100 },
    { x: 850, y: 200 },
  ];

  return steps.map((step, i) => {
    const isFail = step.id === failurePoint;
    const isAfterFail = failurePoint && steps.findIndex(s => s.id === failurePoint) < i;
    const status = isFail ? 'fail' : isAfterFail ? 'warn' : 'ok';

    return {
      id: step.id,
      position: positions[i] || { x: i * 200, y: 200 },
      data: {
        label: (
          <div>
            <div>{step.label}</div>
            {isFail && <div style={{ color: '#ef4444', fontSize: 10, marginTop: 4 }}>⚠ Failure Point</div>}
            {step.id === 'client' && <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>{(successRate * 100).toFixed(0)}% success</div>}
          </div>
        ),
      },
      style: nodeStyle(status),
    };
  });
};

const buildEdges = (flow) => {
  if (!flow) return [];
  const { steps, failurePoint } = flow;
  const failIdx = steps.findIndex(s => s.id === failurePoint);

  return steps.slice(0, -1).map((step, i) => ({
    id: `e${i}`,
    source: step.id,
    target: steps[i + 1].id,
    animated: i < failIdx || failIdx === -1,
    style: {
      stroke: failIdx !== -1 && i >= failIdx ? '#ef4444' : '#3b82f6',
      strokeWidth: 2,
    },
    label: failIdx !== -1 && i === failIdx - 1 ? '✗ blocked' : '',
    labelStyle: { fill: '#ef4444', fontSize: 10 },
  }));
};

export default function ApiFlowChart({ apiId, apiName }) {
  const [flow, setFlow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const load = useCallback(async () => {
    if (!apiId) return;
    setLoading(true);
    try {
      const res = await mlService.getFlow(apiId);
      const data = res.data.data;
      setFlow(data);
      setNodes(buildNodes(data));
      setEdges(buildEdges(data));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [apiId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Loading flow...</div>;
  if (!flow) return <div className="flex items-center justify-center h-64 text-gray-500">No data available</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-400 inline-block" /> Healthy</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-400 inline-block" /> Failure Point</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-400 inline-block" /> Blocked</span>
          {flow.failurePoint && (
            <span className="text-red-400 font-semibold">⚠ Failure at: {flow.failurePoint?.replace('_', ' ').toUpperCase()}</span>
          )}
          {!flow.failurePoint && <span className="text-green-400 font-semibold">✓ All steps healthy</span>}
        </div>
        <button onClick={load} className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg">
          <MdRefresh />
        </button>
      </div>

      <div style={{ height: 320, background: '#0a0e1a', borderRadius: 12, border: '1px solid #1e2d4d' }}>
        <ReactFlow
          nodes={nodes} edges={edges}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
          fitView fitViewOptions={{ padding: 0.3 }}
          nodesDraggable={false} nodesConnectable={false}
        >
          <Background color="#1e2d4d" gap={20} />
          <Controls style={{ background: '#0f1629', border: '1px solid #1e2d4d' }} />
        </ReactFlow>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-dark-700 rounded-lg p-3">
          <p className="text-white font-bold">{(flow.successRate * 100).toFixed(1)}%</p>
          <p className="text-gray-500 text-xs">Success Rate</p>
        </div>
        <div className="bg-dark-700 rounded-lg p-3">
          <p className={`font-bold ${flow.failurePoint ? 'text-red-400' : 'text-green-400'}`}>
            {flow.failurePoint ? flow.failurePoint.replace('_', ' ').toUpperCase() : 'None'}
          </p>
          <p className="text-gray-500 text-xs">Failure Point</p>
        </div>
        <div className="bg-dark-700 rounded-lg p-3">
          <p className="text-white font-bold">{flow.totalChecks}</p>
          <p className="text-gray-500 text-xs">Total Checks</p>
        </div>
      </div>
    </div>
  );
}
