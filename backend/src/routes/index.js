const express = require('express');
const router = express.Router();
const tx = require('../controllers/transactionController');
const dashboard = require('../controllers/dashboardController');
const alerts = require('../controllers/alertController');
const investigations = require('../controllers/investigationController');

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'FraudShield API' }));
router.get('/dashboard/summary', dashboard.summary);
router.get('/dashboard/analytics', dashboard.analytics);
router.get('/transactions', tx.listTransactions);
router.get('/transactions/:id', tx.getTransaction);
router.post('/transactions', tx.createTransaction);
router.get('/alerts', alerts.listAlerts);
router.patch('/alerts/:id/status', alerts.updateAlertStatus);
router.get('/investigations', investigations.listInvestigations);
router.post('/investigations', investigations.createInvestigation);
router.patch('/investigations/:id', investigations.updateInvestigation);

module.exports = router;
