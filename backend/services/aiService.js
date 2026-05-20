import { GoogleGenerativeAI } from '@google/generative-ai';
import AiAnalysis from '../models/AiAnalysis.js';
import dotenv from 'dotenv'
dotenv.config();
export const analyzeWithAI = async (api, logs, riskScore) => {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'your_gemini_api_key_here') throw new Error('GEMINI_API_KEY is not set in .env');
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const recentLogs = logs.slice(0, 20);
    const failureCount = recentLogs.filter(l => !l.success).length;
    const avgLatency = recentLogs.reduce((s, l) => s + l.responseTime, 0) / (recentLogs.length || 1);
    const timeouts = recentLogs.filter(l => l.error && l.error.includes('timeout')).length;

    const prompt = `You are an expert API reliability engineer. Analyze these API monitoring logs and provide a structured analysis.

API Name: ${api.name}
API URL: ${api.url}
Environment: ${api.environment}
Risk Score: ${riskScore}/100

Recent Metrics (last ${recentLogs.length} checks):
- Total Failures: ${failureCount}
- Average Latency: ${Math.round(avgLatency)}ms
- Timeout Count: ${timeouts}
- Success Rate: ${(((recentLogs.length - failureCount) / recentLogs.length) * 100).toFixed(1)}%

Recent Logs:
${recentLogs.map(l => `[${new Date(l.timestamp).toISOString()}] Status: ${l.statusCode || 'N/A'} | Latency: ${l.responseTime}ms | Success: ${l.success} | Error: ${l.error || 'none'}`).join('\n')}

Respond in this exact JSON format:
{
  "riskLevel": "LOW|MEDIUM|HIGH",
  "rootCause": "Brief explanation of the root cause",
  "suggestion": "Specific actionable fix",
  "severity": "info|warning|critical",
  "summary": "One sentence summary"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid AI response format');

    const parsed = JSON.parse(jsonMatch[0]);

    const analysis = await AiAnalysis.create({
      apiId: api._id,
      riskLevel: parsed.riskLevel || 'MEDIUM',
      riskScore,
      rootCause: parsed.rootCause || 'Unable to determine root cause',
      suggestion: parsed.suggestion || 'Monitor the API closely',
      severity: parsed.severity || 'warning',
      rawAnalysis: parsed.summary || text,
    });

    return analysis;
  } catch (error) {
    console.error('AI Analysis error:', error.message);
    return await AiAnalysis.create({
      apiId: api._id,
      riskLevel: riskScore > 70 ? 'HIGH' : riskScore > 30 ? 'MEDIUM' : 'LOW',
      riskScore,
      rootCause: 'AI analysis unavailable. Manual review required.',
      suggestion: 'Check server logs, database connections, and network stability.',
      severity: 'warning',
      rawAnalysis: 'AI service error: ' + error.message,
    });
  }
};
