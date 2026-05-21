import { GoogleGenerativeAI } from '@google/generative-ai';
import AiAnalysis from '../models/AiAnalysis.js';
import Log from '../models/Log.js';
import Api from '../models/Api.js';
import { calculateRiskScore } from './riskEngine.js';
import { clusterErrors } from './mlEngine.js';
import nodemailer from 'nodemailer';

const getModel = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'your_gemini_api_key_here') throw new Error('GEMINI_API_KEY not set');
  return new GoogleGenerativeAI(key).getGenerativeModel({ model: 'gemini-2.5-flash' });
};

// Predictive failure detection
export const predictFailure = async (api, logs) => {
  if (logs.length < 10) return null;
  const model = getModel();

  const latencies = logs.slice(0, 30).map(l => l.responseTime);
  const errorRates = [];
  for (let i = 0; i < Math.min(logs.length, 30); i += 5) {
    const chunk = logs.slice(i, i + 5);
    errorRates.push((chunk.filter(l => !l.success).length / chunk.length * 100).toFixed(1));
  }

  const prompt = `You are an API reliability expert. Analyze this trend data and predict if this API will fail.

API: ${api.name} (${api.environment})
Recent latencies (newest first): ${latencies.join(', ')}ms
Error rates per 5 checks: ${errorRates.join('%, ')}%

Respond ONLY in this JSON format:
{
  "willFail": true/false,
  "probability": 0-100,
  "timeframe": "e.g. within 30 minutes / within 2 hours / stable",
  "reason": "one sentence reason",
  "trend": "improving/stable/degrading"
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const match = text.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  } catch { return null; }
};

// Natural language log search
export const naturalLanguageSearch = async (query, apiId = null) => {
  const model = getModel();

  const prompt = `Convert this natural language query into a MongoDB filter object for API logs.

Available fields: apiId (ObjectId), responseTime (number ms), statusCode (number), success (boolean), error (string), timestamp (Date)

Query: "${query}"
${apiId ? `Context: filtering for apiId = "${apiId}"` : ''}

Rules:
- For "last 24 hours" use: {"timestamp": {"$gte": "LAST_24H"}}
- For "last week" use: {"timestamp": {"$gte": "LAST_7D"}}  
- For "timeouts" use: {"error": {"$regex": "timeout", "$options": "i"}}
- For "failures" use: {"success": false}
- For "slow" (>1000ms) use: {"responseTime": {"$gt": 1000}}
- For "5xx errors" use: {"statusCode": {"$gte": 500}}

Respond ONLY with valid JSON filter object, nothing else.`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return {};
    let filter = JSON.parse(match[0]);

    // Replace time placeholders
    const now = new Date();
    if (JSON.stringify(filter).includes('LAST_24H')) {
      const d = new Date(now - 24 * 60 * 60 * 1000);
      filter = JSON.parse(JSON.stringify(filter).replace('"LAST_24H"', `"${d.toISOString()}"`));
    }
    if (JSON.stringify(filter).includes('LAST_7D')) {
      const d = new Date(now - 7 * 24 * 60 * 60 * 1000);
      filter = JSON.parse(JSON.stringify(filter).replace('"LAST_7D"', `"${d.toISOString()}"`));
    }
    if (filter.timestamp?.$gte && typeof filter.timestamp.$gte === 'string') {
      filter.timestamp.$gte = new Date(filter.timestamp.$gte);
    }
    if (apiId) filter.apiId = apiId;
    return filter;
  } catch { return {}; }
};

// AI fix code generator
export const generateFixCode = async (api, errorCluster) => {
  const model = getModel();

  const prompt = `You are a senior backend engineer. Generate a specific code fix for this API error.

API URL: ${api.url}
Error Type: ${errorCluster.type}
Error Examples: ${errorCluster.examples.join(', ')}
Occurrences: ${errorCluster.count}

Provide a practical code fix. Respond in this JSON format:
{
  "language": "javascript/bash/nginx/etc",
  "title": "Fix title",
  "explanation": "Why this error occurs",
  "code": "actual code fix here",
  "additionalSteps": ["step 1", "step 2"]
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const match = text.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  } catch { return null; }
};

// Weekly AI intelligence report
export const generateWeeklyReport = async () => {
  const model = getModel();
  const apis = await Api.find();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const apiSummaries = await Promise.all(apis.map(async (api) => {
    const logs = await Log.find({ apiId: api._id, timestamp: { $gte: weekAgo } });
    if (!logs.length) return null;
    const uptime = (logs.filter(l => l.success).length / logs.length * 100).toFixed(1);
    const avgLatency = Math.round(logs.reduce((s, l) => s + l.responseTime, 0) / logs.length);
    const riskScore = calculateRiskScore(logs);
    const clusters = clusterErrors(logs);
    return { name: api.name, url: api.url, uptime, avgLatency, riskScore, topError: clusters[0]?.type || 'none', errorCount: logs.filter(l => !l.success).length };
  }));

  const valid = apiSummaries.filter(Boolean);
  if (!valid.length) return null;

  const prompt = `Generate a weekly API monitoring intelligence report.

Week: ${new Date(weekAgo).toDateString()} - ${new Date().toDateString()}

API Performance Summary:
${valid.map(a => `- ${a.name}: ${a.uptime}% uptime, ${a.avgLatency}ms avg latency, risk score ${a.riskScore}/100, ${a.errorCount} errors, top error: ${a.topError}`).join('\n')}

Provide a professional report in this JSON format:
{
  "headline": "one line summary of the week",
  "overallHealth": "good/degraded/critical",
  "topIssues": ["issue 1", "issue 2", "issue 3"],
  "improvements": ["what improved"],
  "predictions": ["what to watch next week"],
  "recommendations": ["action 1", "action 2"],
  "apiHighlights": [{"name": "api name", "status": "improved/degraded/stable", "note": "brief note"}]
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const report = JSON.parse(match[0]);
    report.generatedAt = new Date();
    report.apiCount = valid.length;
    report.period = { from: weekAgo, to: new Date() };

    // Send email if configured
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await sendReportEmail(report);
    }
    return report;
  } catch (err) {
    console.error('Weekly report error:', err.message);
    return null;
  }
};

const sendReportEmail = async (report) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER,
      subject: `📊 Weekly API Report — ${report.overallHealth?.toUpperCase()} | ${new Date().toDateString()}`,
      html: `
        <h2>Weekly API Intelligence Report</h2>
        <p><strong>${report.headline}</strong></p>
        <p>Overall Health: <strong>${report.overallHealth}</strong></p>
        <h3>Top Issues</h3>
        <ul>${report.topIssues?.map(i => `<li>${i}</li>`).join('')}</ul>
        <h3>Recommendations</h3>
        <ul>${report.recommendations?.map(r => `<li>${r}</li>`).join('')}</ul>
        <h3>Next Week Predictions</h3>
        <ul>${report.predictions?.map(p => `<li>${p}</li>`).join('')}</ul>
        <p><small>Generated by AI API Failure Predictor</small></p>
      `,
    });
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};
