// Asks Google Gemini a question and returns its JSON answer.
const env = require('../config/env');

const URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const MODEL_TIMEOUT_MS = 12000; // for each model; Vercel stops a request after 30 seconds

async function askModel(model, { instruction, input, schema }, timeout) {
  const response = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiApiKey },
    body: JSON.stringify({
      model,
      store: false, // Google does not keep the question for later retrieval
      system_instruction: instruction,
      input,
      response_format: { type: 'text', mime_type: 'application/json', schema },
    }),
    signal: AbortSignal.timeout(timeout),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status} ${json.error?.message}`);
  const text = (json.steps || []).filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content || []).filter((part) => part.type === 'text').map((part) => part.text).join('');
  const answer = JSON.parse(text);
  if (!answer || typeof answer !== 'object') throw new Error('The answer is not an object');
  return answer;
}

/**
 * Free models are sometimes busy, so the next model gets a chance.
 * Returns null when there is no key, no model answers or the deadline (a time in ms) is near.
 */
async function ask(question, deadline = Infinity) {
  if (!env.geminiApiKey) return null;
  for (const model of env.geminiModels) {
    const timeout = Math.min(MODEL_TIMEOUT_MS, deadline - Date.now());
    if (timeout < 1000) return null;
    try {
      return await askModel(model, question, timeout);
    } catch (err) {
      console.error(`${model} failed:`, err.message);
    }
  }
  return null;
}

const text = { type: 'string' };
const cleanText = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max).trim() : '');

module.exports = { ask, text, cleanText };
