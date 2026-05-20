import Alert from '../models/Alert.js';

export const getAlerts = async (req, res) => {
  try {
    const { severity, resolved, apiId } = req.query;
    const filter = {};
    if (severity) filter.severity = severity;
    if (resolved !== undefined) filter.resolved = resolved === 'true';
    if (apiId) filter.apiId = apiId;

    const alerts = await Alert.find(filter)
      .populate('apiId', 'name url')
      .sort({ timestamp: -1 })
      .limit(200);

    res.json({ success: true, data: alerts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const resolveAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, { resolved: true }, { new: true });
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, data: alert });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
