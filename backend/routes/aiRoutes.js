import express from 'express';
import { getAiAnalyses, triggerAnalysis } from '../controllers/aiController.js';

const router = express.Router();

router.get('/', getAiAnalyses);
router.post('/analyze', triggerAnalysis);

export default router;
