import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { mlService, apiService } from '../services/api';
import ApiFlowChart from '../components/ApiFlowChart';
import ForecastChart from '../charts/ForecastChart';
import toast from 'react-hot-toast';
import { MdSearch, MdAutoFixHigh, MdBubbleChart, MdShowChart, MdDownload } from 'react-icons/md';
import { downloadWeeklyReportPDF } from '../utils/pdfExport';

const clusterIcons = { timeout: '⏱️', server_error_5xx: '💥', client_error_4xx: '⚠️', connection_refused: '🔌', dns_failure: '🌐', ssl_error: '🔒', unknown: '❓' };
const gradeColors = { A: 'text-green-400 border-green-400', B: 'text-blue-400 border-blue-400', C: 'text-yellow-400 border-yellow-400', D: 'text-orange-400 border-orange-400', F: 'text-red-400 border-red-400' };

export default function MLInsightsPage() {
  const [apis, setApis] = useState([]);
  const [selectedApi, setSelectedApi] = useState('');
  const [activeTab, setActiveTab] = useState('flow');
  const [forecast, setForecast] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [anomaly, setAnomaly] = useState(null);
  const [nlQuery, setNlQuery] = useState('');
  const [nlResults, setNlResults] = useState(null);
  const [fixCode, setFixCode] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [allScores, setAllScores] = useState([]);
  const [loading, setLoading] = useState({});

  useEffect(() => {
    apiService.getAll().then(r => setApis(r.data.data));
    mlService.getAllHealthScores().then(r => setAllScores(r.data.data));
  }, []);

  const setLoad = (key, val) => setLoading(p => ({ ...p, [key]: val }));

  const loadApiData = useCallback(async (apiId) => {
    if (!apiId) return;
    setLoad('forecast', true); setLoad('clusters', true); setLoad('prediction', true); setLoad('health', true); setLoad('anomaly', true);
    try {
      const [f, c, p, h, a] = await Promise.all([
        mlService.getForecast(apiId),
        mlService.getClusters(apiId),
        mlService.getPrediction(apiId),
        mlService.getHealthScore(apiId),
        mlService.getAnomalies(apiId),
      ]);
      setForecast(f.data.data || []);
      setClusters(c.data.data || []);
      setPrediction(p.data.data);
      setHealthScore(h.data.data);
      setAnomaly(a.data.data);
    } catch (err) {
      toast.error('Failed to load ML data');
    } finally {
      setLoad('forecast', false); setLoad('clusters', false); setLoad('prediction', false); setLoad('health', false); setLoad('anomaly', false);
    }
  }, []);

  const handleApiChange = (id) => { setSelectedApi(id); loadApiData(id); };

  const handleNlSearch = async () => {
    if (!nlQuery.trim()) return;
    setLoad('nl', true);
    try {
      const res = await mlService.nlSearch(nlQuery, selectedApi || undefined);
      setNlResults(res.data);
    } catch { toast.error('Search failed'); }
    finally { setLoad('nl', false); }
  };

  const handleGetFix = async (clusterType) => {
    if (!selectedApi) return toast.error('Select an API first');
    setLoad('fix', true);
    try {
      const res = await mlService.getFixCode(selectedApi, clusterType);
      setFixCode(res.data.data);
    } catch { toast.error('Fix generation failed'); }
    finally { setLoad('fix', false); }
  };

  const handleWeeklyReport = async () => {
    setLoad('report', true);
    toast.loading('Generating AI weekly report...', { id: 'report' });
    try {
      const res = await mlService.getWeeklyReport();
      setWeeklyReport(res.data.data);
      toast.success('Weekly report ready!', { id: 'report' });
    } catch { toast.error('Report failed', { id: 'report' }); }
    finally { setLoad('report', false); }
  };

  const tabs = [
    { id: 'flow', label: '🔀 API Flow', icon: MdBubbleChart },
    { id: 'forecast', label: '📈 Forecast', icon: MdShowChart },
    { id: 'clusters', label: '🧬 Error Clusters', icon: MdAutoFixHigh },
    { id: 'search', label: '🔍 NL Search', icon: MdSearch },
    { id: 'report', label: '📊 Weekly Report', icon: MdShowChart },
  ];

  return (
    <div className="p-6 space-y-6">

      {/* Health Score Overview */}
      <div className="glass-card p-5">
        <h3 className="text-white font-semibold mb-4 text-sm">🏆 API Health Scores</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {allScores.map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-dark-700 rounded-xl p-3 text-center cursor-pointer hover:bg-dark-600 transition-colors"
              onClick={() => handleApiChange(s.api._id)}>
              <div className={`text-3xl font-bold border-2 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-2 ${gradeColors[s.grade] || 'text-gray-400 border-gray-400'}`}>
                {s.grade}
              </div>
              <p className="text-white text-xs font-medium truncate">{s.api.name}</p>
              <p className="text-gray-500 text-xs">{s.score}/100</p>
              <p className={`text-xs mt-1 ${s.breakdown?.trend === 'improving' ? 'text-green-400' : s.breakdown?.trend === 'degrading' ? 'text-red-400' : 'text-gray-400'}`}>
                {s.breakdown?.trend || 'stable'}
              </p>
            </motion.div>
          ))}
          {allScores.length === 0 && <p className="text-gray-500 text-sm col-span-6">No APIs monitored yet</p>}
        </div>
      </div>

      {/* API Selector */}
      <div className="flex gap-3 items-center">
        <select className="input-field flex-1 max-w-xs" value={selectedApi} onChange={e => handleApiChange(e.target.value)}>
          <option value="">Select API for detailed analysis...</option>
          {apis.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
        {selectedApi && prediction && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-semibold ${
              prediction.willFail ? 'text-red-400 bg-red-400/10 border-red-400/30' : 'text-green-400 bg-green-400/10 border-green-400/30'
            }`}>
            {prediction.willFail ? '🔮 Failure predicted' : '✅ Stable'}
            <span className="text-xs opacity-70">{prediction.probability}% · {prediction.timeframe}</span>
          </motion.div>
        )}
        {selectedApi && anomaly?.isAnomaly && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-semibold text-yellow-400 bg-yellow-400/10 border-yellow-400/30">
            ⚡ Anomaly detected (Z={anomaly.zScore})
          </motion.div>
        )}
      </div>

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

        {/* API Flow */}
        {activeTab === 'flow' && (
          <div>
            <h3 className="text-white font-semibold mb-4">🔀 API Request Flow Visualization</h3>
            {selectedApi ? (
              <ApiFlowChart apiId={selectedApi} apiName={apis.find(a => a._id === selectedApi)?.name} />
            ) : (
              <div className="text-center py-16">
                <p className="text-4xl mb-3">🔀</p>
                <p className="text-gray-400">Select an API above to visualize its request flow</p>
                <p className="text-gray-600 text-sm mt-1">Shows Client → DNS → TCP → Server → Response with failure points highlighted</p>
              </div>
            )}
          </div>
        )}

        {/* Forecast */}
        {activeTab === 'forecast' && (
          <div>
            <h3 className="text-white font-semibold mb-1">📈 Latency Forecast (Exponential Smoothing)</h3>
            <p className="text-gray-500 text-xs mb-4">Blue = actual · Purple dashed = predicted next 5 checks</p>
            {loading.forecast ? <div className="text-gray-400 text-center py-8">Calculating forecast...</div> :
              selectedApi ? <ForecastChart forecast={forecast} /> :
              <div className="text-center py-16 text-gray-500">Select an API to see forecast</div>
            }
            {healthScore && (
              <div className="grid grid-cols-4 gap-3 mt-4">
                {[
                  { label: 'Uptime', value: `${healthScore.breakdown?.uptime}%` },
                  { label: 'Avg Latency', value: `${healthScore.breakdown?.avgLatency}ms` },
                  { label: 'Timeout Rate', value: `${healthScore.breakdown?.timeoutRate}%` },
                  { label: 'Trend', value: healthScore.breakdown?.trend },
                ].map(s => (
                  <div key={s.label} className="bg-dark-700 rounded-lg p-3 text-center">
                    <p className="text-white font-bold text-sm">{s.value}</p>
                    <p className="text-gray-500 text-xs">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Error Clusters */}
        {activeTab === 'clusters' && (
          <div>
            <h3 className="text-white font-semibold mb-4">🧬 Error Pattern Clusters</h3>
            {loading.clusters ? <div className="text-gray-400 text-center py-8">Analyzing patterns...</div> :
              !selectedApi ? <div className="text-center py-16 text-gray-500">Select an API to see error clusters</div> :
              clusters.length === 0 ? <div className="text-center py-16"><p className="text-4xl mb-2">✅</p><p className="text-gray-400">No error clusters — API is healthy</p></div> : (
                <div className="space-y-3">
                  {clusters.map((c, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      className="bg-dark-700 rounded-xl p-4 flex items-start gap-4">
                      <span className="text-2xl">{clusterIcons[c.type] || '❓'}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <p className="text-white font-semibold capitalize">{c.type.replace(/_/g, ' ')}</p>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-400/10 text-red-400 border border-red-400/20">{c.count} occurrences</span>
                        </div>
                        <p className="text-gray-500 text-xs mb-2">Examples: {c.examples.slice(0, 2).join(' · ')}</p>
                        <p className="text-gray-600 text-xs">Last seen: {new Date(c.lastSeen).toLocaleString()}</p>
                      </div>
                      <button onClick={() => handleGetFix(c.type)} disabled={loading.fix}
                        className="btn-primary text-xs py-1.5 px-3 flex-shrink-0">
                        {loading.fix ? '...' : '🔧 Get Fix'}
                      </button>
                    </motion.div>
                  ))}
                </div>
              )
            }
            {fixCode && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 bg-dark-700 rounded-xl p-5">
                <h4 className="text-white font-semibold mb-1">🔧 AI Generated Fix: {fixCode.title}</h4>
                <p className="text-gray-400 text-sm mb-3">{fixCode.explanation}</p>
                <pre className="bg-dark-900 rounded-lg p-4 text-green-400 text-xs overflow-x-auto font-mono border border-dark-600">
                  {fixCode.code}
                </pre>
                {fixCode.additionalSteps?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-gray-400 text-xs font-semibold mb-1">Additional Steps:</p>
                    <ul className="space-y-1">
                      {fixCode.additionalSteps.map((s, i) => <li key={i} className="text-gray-400 text-xs">• {s}</li>)}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        )}

        {/* NL Search */}
        {activeTab === 'search' && (
          <div>
            <h3 className="text-white font-semibold mb-1">🔍 Natural Language Log Search</h3>
            <p className="text-gray-500 text-xs mb-4">Ask in plain English — AI converts it to a database query</p>
            <div className="flex gap-3 mb-4">
              <input className="input-field flex-1" placeholder='e.g. "show all timeouts in last 24 hours" or "which requests failed yesterday"'
                value={nlQuery} onChange={e => setNlQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleNlSearch()} />
              <button onClick={handleNlSearch} disabled={loading.nl} className="btn-primary">
                {loading.nl ? 'Searching...' : '🔍 Search'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {['show all failures today', 'slow requests over 2 seconds', 'all 500 errors this week', 'recent timeouts'].map(q => (
                <button key={q} onClick={() => { setNlQuery(q); }}
                  className="text-xs px-3 py-1.5 bg-dark-600 hover:bg-dark-500 text-gray-400 rounded-lg border border-dark-500 transition-colors">
                  {q}
                </button>
              ))}
            </div>
            {nlResults && (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <p className="text-gray-400 text-sm">{nlResults.count} results found</p>
                  <code className="text-xs text-purple-400 bg-dark-700 px-2 py-1 rounded">
                    {JSON.stringify(nlResults.filter)}
                  </code>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-dark-600">
                      {['Status', 'API', 'Latency', 'Code', 'Error', 'Time'].map(h => (
                        <th key={h} className="text-left text-gray-500 px-3 py-2 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {nlResults.data.slice(0, 20).map((log, i) => (
                        <tr key={i} className="border-b border-dark-700 hover:bg-dark-700/50">
                          <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full ${log.success ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>{log.success ? 'OK' : 'FAIL'}</span></td>
                          <td className="px-3 py-2 text-gray-300">{log.apiId?.name || '—'}</td>
                          <td className={`px-3 py-2 font-mono ${log.responseTime > 1000 ? 'text-yellow-400' : 'text-gray-400'}`}>{log.responseTime}ms</td>
                          <td className={`px-3 py-2 font-mono ${log.statusCode >= 500 ? 'text-red-400' : 'text-green-400'}`}>{log.statusCode || '—'}</td>
                          <td className="px-3 py-2 text-red-400 max-w-xs truncate">{log.error || '—'}</td>
                          <td className="px-3 py-2 text-gray-500">{new Date(log.timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Weekly Report */}
        {activeTab === 'report' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-semibold">📊 AI Weekly Intelligence Report</h3>
                <p className="text-gray-500 text-xs mt-0.5">Gemini analyzes all APIs and generates a full weekly summary</p>
              </div>
              <button onClick={handleWeeklyReport} disabled={loading.report} className="btn-primary">
                {loading.report ? '⏳ Generating...' : '🤖 Generate Report'}
              </button>
              {weeklyReport && (
                <button onClick={() => downloadWeeklyReportPDF(weeklyReport, allScores)}
                  className="btn-ghost flex items-center gap-2">
                  <MdDownload /> Download PDF
                </button>
              )}
            </div>
            {weeklyReport ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <div className={`p-4 rounded-xl border ${weeklyReport.overallHealth === 'good' ? 'bg-green-400/10 border-green-400/30' : weeklyReport.overallHealth === 'critical' ? 'bg-red-400/10 border-red-400/30' : 'bg-yellow-400/10 border-yellow-400/30'}`}>
                  <p className="text-white font-bold text-lg">{weeklyReport.headline}</p>
                  <p className={`text-sm mt-1 capitalize font-semibold ${weeklyReport.overallHealth === 'good' ? 'text-green-400' : weeklyReport.overallHealth === 'critical' ? 'text-red-400' : 'text-yellow-400'}`}>
                    Overall: {weeklyReport.overallHealth} · {weeklyReport.apiCount} APIs analyzed
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { title: '🚨 Top Issues', items: weeklyReport.topIssues, color: 'text-red-400' },
                    { title: '✅ Improvements', items: weeklyReport.improvements, color: 'text-green-400' },
                    { title: '🔮 Predictions', items: weeklyReport.predictions, color: 'text-purple-400' },
                    { title: '🔧 Recommendations', items: weeklyReport.recommendations, color: 'text-blue-400' },
                  ].map(section => (
                    <div key={section.title} className="bg-dark-700 rounded-xl p-4">
                      <p className="text-white font-semibold text-sm mb-2">{section.title}</p>
                      <ul className="space-y-1">
                        {section.items?.map((item, i) => (
                          <li key={i} className={`text-xs ${section.color}`}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {weeklyReport.apiHighlights?.length > 0 && (
                  <div className="bg-dark-700 rounded-xl p-4">
                    <p className="text-white font-semibold text-sm mb-3">API Highlights</p>
                    <div className="space-y-2">
                      {weeklyReport.apiHighlights.map((h, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${h.status === 'improved' ? 'text-green-400 border-green-400/30 bg-green-400/10' : h.status === 'degraded' ? 'text-red-400 border-red-400/30 bg-red-400/10' : 'text-gray-400 border-gray-400/30 bg-gray-400/10'}`}>{h.status}</span>
                          <span className="text-white text-xs font-medium">{h.name}</span>
                          <span className="text-gray-500 text-xs">{h.note}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-gray-600 text-xs">Generated: {new Date(weeklyReport.generatedAt).toLocaleString()}</p>
              </motion.div>
            ) : (
              <div className="text-center py-16">
                <p className="text-4xl mb-3">📊</p>
                <p className="text-gray-400">Click "Generate Report" to get your AI weekly intelligence report</p>
                <p className="text-gray-600 text-sm mt-1">Analyzes all APIs, trends, failures, and predictions for the week</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
