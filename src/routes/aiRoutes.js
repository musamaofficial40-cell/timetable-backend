// src/routes/aiRoutes.js
'use strict';

const express = require('express');
const router = express.Router();
const { handlePrompt } = require('../controllers/aiController');

/**
 * POST /ai/prompt
 * Body: { message: string, history?: Array }
 *
 * Sends a natural language message to the timetable agent.
 * The agent interprets the intent, calls the appropriate tools,
 * and returns a human-readable response.
 *
 * Examples:
 *   "Schedule Math for Class 10A tomorrow at 10am"
 *   "Move Physics to Friday at 2pm"
 *   "Who is free to teach Biology tomorrow at 11am?"
 *   "Show timetable for Class 8B"
 */
router.post('/prompt', handlePrompt);

module.exports = router;
