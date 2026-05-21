import express from 'express';
import {
  getAnomalies, getForecast, getHealthScore, getAllHealthScores,
  getErrorClusters, getApiFlow, getPrediction,
  nlSearch, getFixCode, getWeeklyReport,
  getFlowHistory, getStageStats,
} from '../controllers/mlController.js';

const router = express.Router();

router.get('/health-scores', getAllHealthScores);
router.get('/anomalies/:apiId', getAnomalies);
router.get('/forecast/:apiId', getForecast);
router.get('/health-score/:apiId', getHealthScore);
router.get('/clusters/:apiId', getErrorClusters);
router.get('/flow/:apiId', getApiFlow);
router.get('/flow-history/:apiId', getFlowHistory);
router.get('/stage-stats/:apiId', getStageStats);
router.get('/predict/:apiId', getPrediction);
router.post('/nl-search', nlSearch);
router.post('/fix-code', getFixCode);
router.get('/weekly-report', getWeeklyReport);

export default router;
