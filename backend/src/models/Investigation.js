const mongoose = require('mongoose');

const investigationSchema = new mongoose.Schema({
  transactionId: {
    type: Number,
    required: true,
    index: true
  },

  alertId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FraudAlert',
    default: null
  },

  note: {
    type: String,
    required: true,
    maxlength: 1000
  },

  outcome: {
    type: String,
    enum: ['IN_REVIEW', 'CONFIRMED_SUSPICIOUS', 'FALSE_ALARM'],
    default: 'IN_REVIEW'
  },

  investigator: {
    type: String,
    default: 'Admin'
  }
}, { timestamps: true });

module.exports = mongoose.model('Investigation', investigationSchema);