// src/config/openai.js
const OpenAI = require('openai');

let client = null;

const getOpenAIClient = () => {
  if (!client) {
    client = new OpenAI({
      apiKey: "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",
    });
  }
  return client;
};

module.exports = { getOpenAIClient };
 