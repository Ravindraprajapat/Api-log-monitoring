import express from 'express';
import { getLogs, getLogsByApi } from '../controllers/logController.js';

const router = express.Router();

router.get('/', getLogs);
router.get('/:id', getLogsByApi);

export default router;
