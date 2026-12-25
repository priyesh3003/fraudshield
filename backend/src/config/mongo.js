const mongoose = require('mongoose');

async function connectMongo() {
  if (!process.env.MONGODB_URI) {
    console.warn('MONGODB_URI is not configured. Alert storage will be unavailable.');
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
}

module.exports = connectMongo;
