const mongoose = require('mongoose');

const fraudAlertSchema = new mongoose.Schema({
  transactionId: { type: Number, required: true, index: true },
  accountId: { type: Number, required: true },
  amount: { type: Number, required: true },
  riskScore: { type: Number, required: true, min: 0, max: 100 },
  riskLevel: { type: String, enum: ['MEDIUM', 'HIGH'], required: true },
  reasons: [{ type: String }],
  status: {
    type: String,
    enum: ['OPEN', 'REVIEWED', 'CONFIRMED_SUSPICIOUS', 'FALSE_ALARM'],
    default: 'OPEN'
  }
}, { timestamps: true });

module.exports = mongoose.model('FraudAlert', fraudAlertSchema);
