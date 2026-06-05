// src/controllers/aiController.js
'use strict';

const { runTimetableAgent } = require('../agents/timetableAgent');

/**
 * POST /ai/prompt
 * Accepts a natural language message and runs the timetable agent.
 */
const handlePrompt = async (req, res) => {
try{
  const { message, history = [] } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Request body must include a non-empty "message" string',
    });
  }

  if (message.trim().length > 2000) {
    return res.status(400).json({
      success: false,
      error: 'Message too long. Maximum 2000 characters.',
    });
  }

  // Validate history format
  if (!Array.isArray(history)) {
    return res.status(400).json({ success: false, error: '"history" must be an array' });
  }

  try {
    const result = await runTimetableAgent(message.trim(), history);

    return res.json({
      success: true,
      response: result.response,
      toolCalls: result.toolCalls,
      meta: {
        iterations: result.iterations,
        usage: result.usage,
      },
    });
  } catch (error) {
    console.error('Agent error:', error);

    // Differentiate API errors from internal errors
    if (error.status === 401) {
      return res.status(500).json({
        success: false,
        error: 'OpenAI API key is invalid or missing',
      });
    }

    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        error: 'OpenAI rate limit exceeded. Please try again shortly.',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'An error occurred while processing your request',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
} catch (error) {
  console.error('Error in handlePrompt:', error);
  res.status(500).json({
    success: false,
    error: 'An error occurred while processing the prompt.',
    details: error.message,
  });
};
}

module.exports = { handlePrompt };
