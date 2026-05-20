import Log from '../models/Log.js';

export const getLogs = async (req, res) => {
  try {
    const { apiId, status, limit = 100, page = 1 } = req.query;
    const filter = {};
    if (apiId) filter.apiId = apiId;
    if (status === 'success') filter.success = true;
    if (status === 'failure') filter.success = false;

    const logs = await Log.find(filter)
      .populate('apiId', 'name url')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Log.countDocuments(filter);
    res.json({ success: true, data: logs, total, page: parseInt(page) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getLogsByApi = async (req, res) => {
  try {
    const logs = await Log.find({ apiId: req.params.id })
      .sort({ timestamp: -1 })
      .limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
