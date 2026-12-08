require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

// Register parcel notification listener once on startup
require('./listeners/notificationListener');

const app = express();
app.set('etag', false);

// 1. Global request logger
app.use(requestLogger);

// 2. CORS & JSON body parser
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());

// 3. API routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 4. 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// 5. Global error handler (must be LAST)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`SwiftParcel API server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    console.error(
      'Hint: Verify MONGO_URI, MongoDB Atlas Network Access (IP allowlist), and outbound port 27017 connectivity.'
    );
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
