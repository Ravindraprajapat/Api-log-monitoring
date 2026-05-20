import express from 'express';
import { getApis, createApi, updateApi, deleteApi, toggleApi } from '../controllers/apiController.js';

const router = express.Router();

router.get('/', getApis);
router.post('/', createApi);
router.put('/:id', updateApi);
router.delete('/:id', deleteApi);
router.patch('/:id/toggle', toggleApi);

export default router;
