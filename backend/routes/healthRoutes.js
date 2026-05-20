import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = express.Router();

router.get('/', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

router.get('/test-ai', async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'your_gemini_api_key_here') {
    return res.status(400).json({ success: false, message: 'GEMINI_API_KEY is not set in .env' });
  }
  try {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent('Reply with just: OK');
    const text = result.response.text();
    res.json({ success: true, model: 'gemini-2.5-flash', response: text.trim(), keyPrefix: key.slice(0, 8) + '...' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/simulate/slow', async (req, res) => {
  await new Promise(r => setTimeout(r, 5000));
  res.json({ message: 'Slow response simulated', delay: '5000ms' });
});

router.get('/simulate/error', (req, res) => {
  res.status(500).json({ error: 'Simulated Internal Server Error' });
});

router.get('/simulate/timeout', async (req, res) => {
  await new Promise(r => setTimeout(r, 35000));
  res.json({ message: 'This should have timed out' });
});

router.get('/simulate/notfound', (req, res) => {
  res.status(404).json({ error: 'Simulated 404 Not Found' });
});

export default router;
