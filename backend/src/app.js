require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const pool = require('./config/mysql');
const connectMongo = require('./config/mongo');
const routes = require('./routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use('/api', routes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const port = Number(process.env.PORT || 5000);

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connected');
    await connectMongo();
    app.listen(port, () => console.log(`FraudShield API running on http://localhost:${port}`));
  } catch (error) {
    console.error('Could not start backend:', error.message);
    process.exit(1);
  }
}

start();
