import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdAdd, MdPlayArrow, MdPause } from 'react-icons/md';
import ApiCard from '../components/ApiCard';
import ApiModal from '../components/ApiModal';
import { apiService, aiService } from '../services/api';
import toast from 'react-hot-toast';

export default function ApisPage() {
  const [apis, setApis] = useState([]);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiService.getAll();
      setApis(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this API and all its logs?')) return;
    await apiService.delete(id);
    setApis(p => p.filter(a => a._id !== id));
    toast.success('API deleted');
  };

  const handleToggle = async (api) => {
    const res = await apiService.toggle(api._id);
    setApis(p => p.map(a => a._id === api._id ? res.data.data : a));
    toast.success(res.data.data.active ? 'Monitoring resumed' : 'Monitoring paused');
  };

  const handleSave = (saved) => {
    setApis(p => {
      const exists = p.find(a => a._id === saved._id);
      return exists ? p.map(a => a._id === saved._id ? saved : a) : [saved, ...p];
    });
    setModal(null);
  };

  const handleAnalyze = async (api) => {
    toast.loading('Running AI analysis...', { id: 'ai' });
    try {
      await aiService.analyze(api._id);
      toast.success('AI analysis complete! Check AI Insights.', { id: 'ai' });
    } catch {
      toast.error('AI analysis failed', { id: 'ai' });
    }
  };

  const simulateEndpoints = [
    { label: '🐌 Simulate Slow', url: `${window.location.origin}/simulate/slow` },
    { label: '💥 Simulate Error', url: `${window.location.origin}/simulate/error` },
    { label: '⏱️ Simulate Timeout', url: `${window.location.origin}/simulate/timeout` },
  ];

  const addSimulate = async (endpoint) => {
    const res = await apiService.create({
      name: endpoint.label.replace(/[^\w\s]/g, '').trim(),
      url: endpoint.url,
      interval: 15,
      timeout: 5000,
      environment: 'development',
      tags: ['simulation'],
    });
    setApis(p => [res.data.data, ...p]);
    toast.success('Simulation API added!');
  };

  if (loading) return <div className="p-6 text-gray-400">Loading APIs...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm">{apis.length} APIs · {apis.filter(a => a.active).length} active</p>
        </div>
        <button onClick={() => setModal('new')} className="btn-primary">
          <MdAdd /> Add API
        </button>
      </div>

      <div className="glass-card p-4">
        <p className="text-gray-400 text-xs mb-3 font-semibold uppercase tracking-wider">Simulation Endpoints</p>
        <div className="flex flex-wrap gap-2">
          {simulateEndpoints.map(ep => (
            <button key={ep.label} onClick={() => addSimulate(ep)}
              className="text-xs px-3 py-1.5 bg-dark-600 hover:bg-dark-500 text-gray-300 rounded-lg border border-dark-500 transition-colors">
              {ep.label}
            </button>
          ))}
        </div>
      </div>

      {apis.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 text-lg mb-2">No APIs monitored yet</p>
          <p className="text-gray-600 text-sm mb-6">Add your first API to start monitoring</p>
          <button onClick={() => setModal('new')} className="btn-primary mx-auto">
            <MdAdd /> Add Your First API
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {apis.map(api => (
            <ApiCard key={api._id} api={api}
              onEdit={(a) => setModal(a)}
              onDelete={handleDelete}
              onToggle={handleToggle}
              onAnalyze={handleAnalyze}
            />
          ))}
        </div>
      )}

      {modal && (
        <ApiModal
          api={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
