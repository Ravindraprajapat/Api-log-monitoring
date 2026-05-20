import Api from '../models/Api.js';
import Log from '../models/Log.js';
import { startMonitoringJob, stopMonitoringJob } from '../cron/monitorCron.js';

export const getApis = async (req, res) => {
  try {
    const apis = await Api.find().sort({ createdAt: -1 });
    res.json({ success: true, data: apis });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createApi = async (req, res) => {
  try {
    const api = await Api.create(req.body);
    startMonitoringJob(api);
    res.status(201).json({ success: true, data: api });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateApi = async (req, res) => {
  try {
    const api = await Api.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!api) return res.status(404).json({ success: false, message: 'API not found' });
    if (api.active) startMonitoringJob(api);
    else stopMonitoringJob(api._id);
    res.json({ success: true, data: api });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteApi = async (req, res) => {
  try {
    const api = await Api.findByIdAndDelete(req.params.id);
    if (!api) return res.status(404).json({ success: false, message: 'API not found' });
    stopMonitoringJob(req.params.id);
    await Log.deleteMany({ apiId: req.params.id });
    res.json({ success: true, message: 'API deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const toggleApi = async (req, res) => {
  try {
    const api = await Api.findById(req.params.id);
    if (!api) return res.status(404).json({ success: false, message: 'API not found' });
    api.active = !api.active;
    await api.save();
    if (api.active) startMonitoringJob(api);
    else stopMonitoringJob(api._id);
    res.json({ success: true, data: api });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
