
const pool = require('../config/mysql');
const FraudAlert = require('../models/FraudAlert');
const Investigation = require('../models/Investigation');
const mongoose = require('mongoose');

// Existing dashboard summary
async function summary(req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS totalTransactions,
        COALESCE(SUM(amount), 0) AS totalAmount,
        COALESCE(SUM(risk_level = 'HIGH'), 0) AS highRisk,
        COALESCE(SUM(risk_level = 'MEDIUM'), 0) AS mediumRisk
      FROM transactions
      WHERE transaction_status = 'ANALYSED'
    `);

    const openAlerts = mongoose.connection.readyState === 1
      ? await FraudAlert.countDocuments({ status: 'OPEN' })
      : 0;

    res.json({ ...rows[0], openAlerts });
  } catch (error) {
    next(error);
  }
}

// Reports and analytics
async function analytics(req, res, next) {
  try {
    const [riskRows] = await pool.query(`
      SELECT
        risk_level AS riskLevel,
        COUNT(*) AS count
      FROM transactions
      WHERE transaction_status = 'ANALYSED'
      GROUP BY risk_level
    `);

    const [dailyRows] = await pool.query(`
      SELECT
        DATE(created_at) AS date,
        COUNT(*) AS count,
        COALESCE(SUM(amount), 0) AS amount
      FROM transactions
      WHERE transaction_status = 'ANALYSED'
        AND created_at >= CURDATE() - INTERVAL 6 DAY
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    let alertStatuses = [];
    let investigationOutcomes = [];

    if (mongoose.connection.readyState === 1) {
      alertStatuses = await FraudAlert.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);

      investigationOutcomes = await Investigation.aggregate([
        {
          $group: {
            _id: '$outcome',
            count: { $sum: 1 }
          }
        }
      ]);
    }

    const riskDistribution = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0
    };

    riskRows.forEach(row => {
      riskDistribution[row.riskLevel] = Number(row.count);
    });

    res.json({
      riskDistribution,
      dailyActivity: dailyRows.map(row => ({
        date: row.date,
        transactions: Number(row.count),
        amount: Number(row.amount)
      })),
      alertStatuses: alertStatuses.map(row => ({
        status: row._id,
        count: row.count
      })),
      investigationOutcomes: investigationOutcomes.map(row => ({
        outcome: row._id,
        count: row.count
      }))
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  summary,
  analytics
};
