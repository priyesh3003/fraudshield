const pool = require('../config/mysql');
const FraudAlert = require('../models/FraudAlert');
const { analyseTransaction } = require('../services/riskService');

async function listTransactions(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT transaction_id, account_id, amount, transaction_type, location,
              device_id, risk_score, risk_level, transaction_status, created_at
       FROM transactions ORDER BY created_at DESC LIMIT 100`
    );
    res.json(rows);
  } catch (error) { next(error); }
}

async function getTransaction(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM transactions WHERE transaction_id = ?', [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Transaction not found' });
    res.json(rows[0]);
  } catch (error) { next(error); }
}

async function createTransaction(req, res, next) {
  try {
    const accountId = Number(req.body.accountId);
    const amount = Number(req.body.amount);
    const location = String(req.body.location || '').trim();
    const deviceId = String(req.body.deviceId || '').trim();
    const transactionType = String(req.body.transactionType || 'UPI').trim();

    if (!Number.isInteger(accountId) || accountId <= 0 ||
        !Number.isFinite(amount) || amount <= 0 ||
        !location || !deviceId || !transactionType) {
      return res.status(400).json({ message: 'Provide a valid account, positive amount, location and device ID.' });
    }

    const [accounts] = await pool.execute(
      'SELECT account_id FROM accounts WHERE account_id = ? AND account_status = ?',
      [accountId, 'ACTIVE']
    );
    if (!accounts.length) return res.status(404).json({ message: 'Active account not found' });

    const [recent] = await pool.execute(
      `SELECT COUNT(*) AS recentCount FROM transactions
       WHERE account_id = ? AND created_at >= NOW() - INTERVAL 10 MINUTE`,
      [accountId]
    );
    const [previous] = await pool.execute(
      `SELECT device_id, location FROM transactions
       WHERE account_id = ? ORDER BY created_at DESC LIMIT 1`,
      [accountId]
    );
    const isNewDevice = !previous.some(row => row.device_id === deviceId);
    const locationChanged = previous.length > 0 && previous[0].location.toLowerCase() !== location.toLowerCase();

    const [insert] = await pool.execute(
      `INSERT INTO transactions
       (account_id, amount, transaction_type, location, device_id, transaction_status)
       VALUES (?, ?, ?, ?, ?, 'ANALYSIS_FAILED')`,
      [accountId, amount, transactionType, location, deviceId]
    );
    const transactionId = insert.insertId;

    try {
      const analysis = await analyseTransaction({
        amount,
        previousTransactionsIn10Min: Number(recent[0].recentCount),
        isNewDevice,
        locationChanged
      });

      await pool.execute(
        `UPDATE transactions SET risk_score = ?, risk_level = ?, transaction_status = 'ANALYSED'
         WHERE transaction_id = ?`,
        [analysis.riskScore, analysis.riskLevel, transactionId]
      );

      if (analysis.riskLevel !== 'LOW') {
        await FraudAlert.create({
          transactionId, accountId, amount,
          riskScore: analysis.riskScore,
          riskLevel: analysis.riskLevel,
          reasons: analysis.reasons
        });
      }

      return res.status(201).json({
        transactionId, accountId, amount,
        riskScore: analysis.riskScore,
        riskLevel: analysis.riskLevel,
        reasons: analysis.reasons,
        transactionStatus: 'ANALYSED'
      });
    } catch (analysisError) {
      console.error('Risk analysis failed:', analysisError.message);
      return res.status(202).json({
        transactionId,
        transactionStatus: 'ANALYSIS_FAILED',
        message: 'Transaction saved, but risk analysis failed. Retry or review it manually.'
      });
    }
  } catch (error) { next(error); }
}

module.exports = { listTransactions, getTransaction, createTransaction };
