const FraudAlert = require('../models/FraudAlert');

async function listAlerts(req, res, next) {
  try {
    const alerts = await FraudAlert.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json(alerts);
  } catch (error) { next(error); }
}

async function updateAlertStatus(req, res, next) {
  try {
    const allowed = ['REVIEWED', 'CONFIRMED_SUSPICIOUS', 'FALSE_ALARM'];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid alert status' });
    }
    const alert = await FraudAlert.findByIdAndUpdate(
      req.params.id, { status: req.body.status }, { new: true, runValidators: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json(alert);
  } catch (error) { next(error); }
}

module.exports = { listAlerts, updateAlertStatus };
