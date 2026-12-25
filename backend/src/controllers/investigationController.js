const Investigation = require('../models/Investigation');
const FraudAlert = require('../models/FraudAlert');

// Get all investigations
async function listInvestigations(req, res, next) {
  try {
    const investigations = await Investigation.find()
      .populate('alertId')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json(investigations);
  } catch (error) {
    next(error);
  }
}

// Create a new investigation
async function createInvestigation(req, res, next) {
  try {
    const transactionId = Number(req.body.transactionId);
    const note = String(req.body.note || '').trim();
    const outcome = req.body.outcome || 'IN_REVIEW';

    if (!Number.isInteger(transactionId) || transactionId <= 0 || !note) {
      return res.status(400).json({
        message: 'A valid transaction ID and note are required.'
      });
    }

    if (!['IN_REVIEW', 'CONFIRMED_SUSPICIOUS', 'FALSE_ALARM'].includes(outcome)) {
      return res.status(400).json({ message: 'Invalid investigation outcome.' });
    }

    const alert = await FraudAlert.findOne({ transactionId });

    const investigation = await Investigation.create({
      transactionId,
      alertId: alert ? alert._id : null,
      note,
      outcome
    });

    // Keep the linked alert status in sync
    if (alert && outcome !== 'IN_REVIEW') {
      alert.status = outcome;
      await alert.save();
    }

    res.status(201).json(investigation);
  } catch (error) {
    next(error);
  }
}

// Update an investigation
async function updateInvestigation(req, res, next) {
  try {
    const { outcome, note } = req.body;

    const allowedOutcomes = [
      'IN_REVIEW',
      'CONFIRMED_SUSPICIOUS',
      'FALSE_ALARM'
    ];

    if (outcome && !allowedOutcomes.includes(outcome)) {
      return res.status(400).json({ message: 'Invalid investigation outcome.' });
    }

    const investigation = await Investigation.findById(req.params.id);

    if (!investigation) {
      return res.status(404).json({ message: 'Investigation not found.' });
    }

    if (note !== undefined) {
      const updatedNote = String(note).trim();

      if (!updatedNote) {
        return res.status(400).json({ message: 'Investigation note cannot be empty.' });
      }

      investigation.note = updatedNote;
    }

    if (outcome) {
      investigation.outcome = outcome;

      if (investigation.alertId) {
        await FraudAlert.findByIdAndUpdate(
          investigation.alertId,
          { status: outcome === 'IN_REVIEW' ? 'OPEN' : outcome },
          { runValidators: true }
        );
      }
    }

    await investigation.save();

    res.json(investigation);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listInvestigations,
  createInvestigation,
  updateInvestigation
};