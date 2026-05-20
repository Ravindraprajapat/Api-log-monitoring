import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MdPsychology, MdRefresh } from 'react-icons/md';
import { aiService, apiService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const riskColors = { LOW: 'text-green-400 bg-green-400/10 border-green-400/30', MEDIUM: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30', HIGH: 'text-red-400 bg-red-400/10 border-red-400/30' };
const severityColors = { info: 'text-blue-400', warning: 'text-yellow-400', critical: 'text-red-400' };

export default function AiInsightsPage() {
  const [analyses, setAnalyses] = useState([]);
  const [apis, setApis] = useState([]);
  const [selectedApi, setSelectedApi] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const { aiInsights } = useSocket();

  const load = useCallback(async () => {
    try {
      const [a, ap] = await Promise.all([aiService.getAll(), apiService.getAll()]);
      setAnalyses(a.data.data);
      setApis(ap.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const allAnalyses = [...aiInsights, ...analyses].reduce((acc, a) => {
    if (!acc.find(x => x._id === a._id)) acc.push(a);
    return acc;
  }, []);

  const handleAnalyze = async () => {
    if (!selectedApi) return toast.error('Select an API first');
    setAnalyzing(true);
    try {
      const res = await aiService.analyze(selectedApi);
      setAnalyses(p => [res.data.data, ...p]);
      toast.success('AI analysis complete!');
    } catch {
      toast.error('Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="p-6 text-gray-400">Loading AI insights...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 mb-4">
          <MdPsychology className="text-purple-400 text-2xl" />
          <h3 className="text-white font-semibold">Trigger AI Analysis</h3>
        </div>
        <div className="flex gap-3">
          <select className="input-field flex-1" value={selectedApi}
            onChange={e => setSelectedApi(e.target.value)}>
            <option value="">Select API to analyze...</option>
            {apis.map(a => <option key={a._id} value={a._id}>{a.name} ({a.environment})</option>)}
          </select>
          <button onClick={handleAnalyze} disabled={analyzing || !selectedApi} className="btn-primary">
            {analyzing ? <><MdRefresh className="animate-spin" /> Analyzing...</> : <><MdPsychology /> Analyze</>}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {allAnalyses.length === 0 ? (
          <div className="text-center py-16">
            <MdPsychology className="text-6xl text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No AI analyses yet</p>
            <p className="text-gray-600 text-sm mt-1">Analyses are auto-triggered when risk score exceeds 50</p>
          </div>
        ) : allAnalyses.map((analysis, i) => (
          <motion.div key={analysis._id || i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h4 className="text-white font-semibold">{analysis.apiId?.name || 'Unknown API'}</h4>
                <p className="text-gray-500 text-xs mt-0.5">
                  {analysis.apiId?.environment} · {format(new Date(analysis.createdAt), 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-3 py-1 rounded-full border font-semibold ${riskColors[analysis.riskLevel]}`}>
                  {analysis.riskLevel} RISK
                </span>
                <span className="text-xs text-gray-500">Score: {analysis.riskScore}/100</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-dark-700 rounded-lg p-4">
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">🔍 Root Cause</p>
                <p className="text-gray-200 text-sm leading-relaxed">{analysis.rootCause}</p>
              </div>
              <div className="bg-dark-700 rounded-lg p-4">
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">🔧 Suggested Fix</p>
                <p className="text-gray-200 text-sm leading-relaxed">{analysis.suggestion}</p>
              </div>
            </div>

            {analysis.rawAnalysis && (
              <div className="mt-3 bg-dark-700 rounded-lg p-3">
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-1">📋 Summary</p>
                <p className={`text-sm ${severityColors[analysis.severity] || 'text-gray-300'}`}>{analysis.rawAnalysis}</p>
              </div>
            )}

            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 bg-dark-700 rounded-full h-2">
                <div className={`h-2 rounded-full transition-all ${analysis.riskScore > 70 ? 'bg-red-500' : analysis.riskScore > 30 ? 'bg-yellow-500' : 'bg-green-500'}`}
                  style={{ width: `${analysis.riskScore}%` }} />
              </div>
              <span className="text-xs text-gray-500">{analysis.riskScore}%</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
