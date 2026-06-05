// src/index.js
'use strict';

require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('./src/config/db');
const aiRoutes = require('./src/routes/aiRoutes');
const timetableRoutes = require('./src/routes/timetableRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
 

app.use("*",
  cors()
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TimetableAI Backend',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use('/ai', aiRoutes);
app.use('/api', timetableRoutes);

// ─── 404 Handler ──────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, error: 'Validation Error', details: messages });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json({
      success: false,
      error: `Duplicate value for field: ${field}`,
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: `Invalid ID format: ${err.value}` });
  }

  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ─── Bootstrap ────────────────────────────────────────────────────────────────
connectDB();
const start = async () => {


  app.listen(PORT, () => {
       
    console.log(`\n🚀 TimetableAI Backend running on port ${PORT}`);
    console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`\n📡 Endpoints:`);
    console.log(`   POST  http://localhost:${PORT}/ai/prompt`);
    console.log(`   GET   http://localhost:${PORT}/health`);
    console.log(`   POST  http://localhost:${PORT}/api/rooms`);
    console.log(`   POST  http://localhost:${PORT}/api/teachers`);
    console.log(`   POST  http://localhost:${PORT}/api/subjects`);
    console.log(`   POST  http://localhost:${PORT}/api/classes`);
    console.log(`   GET   http://localhost:${PORT}/api/timetable/class/:id`);
    console.log(`   GET   http://localhost:${PORT}/api/timetable/teacher/:id`);
    console.log(`   GET   http://localhost:${PORT}/api/timetable/room/:id`);
    console.log(`   GET   http://localhost:${PORT}/api/timetable/day/:day\n`);
  });
};

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

module.exports = app; // for testing
