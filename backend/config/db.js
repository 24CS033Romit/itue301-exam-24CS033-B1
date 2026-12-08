const tls = require('tls');
const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  // Prevent Node 24 OpenSSL 3 TLS 1.3 handshake failures (alert 80) on Windows/Atlas
  if (uri.startsWith('mongodb+srv://') && tls.DEFAULT_MAX_VERSION !== 'TLSv1.2') {
    tls.DEFAULT_MAX_VERSION = 'TLSv1.2';
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, {
        family: 4,
        autoSelectFamily: false,
        serverSelectionTimeoutMS: 10000,
      });
      return conn;
    } catch (error) {
      const isTransientTls =
        error?.name === 'MongoNetworkError' ||
        error?.message?.includes('SSL routines');
      if (!isTransientTls || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
}

module.exports = connectDB;
