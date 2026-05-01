import express from 'express';
import Groq from 'groq-sdk';

const router = express.Router();

// ── Client ────────────────────────────────────────────────────────────────
const groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Runner ────────────────────────────────────────────────────────────────
async function runGroq(prompt) {
  const start = Date.now();
  let ttft = null;
  let fullText = '';
  let promptTokens = 0;
  let completionTokens = 0;

  const stream = await groqClient.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content || '';
    if (ttft === null && delta) ttft = Date.now() - start;
    fullText += delta;

    if (chunk.x_groq?.usage) {
      promptTokens     = chunk.x_groq.usage.prompt_tokens     ?? 0;
      completionTokens = chunk.x_groq.usage.completion_tokens ?? 0;
    }
  }

  return {
    model: 'Groq (LLaMA 3.3 70B)',
    response: fullText,
    ttft: ttft ?? 0,
    totalLatency: Date.now() - start,
    promptTokens,
    completionTokens,
  };
}

// ── Metric Helpers ─────────────────────────────────────────────────────────

// cosine similarity
function wordOverlap(a, b) {
  const tokenize = (text) =>
    text.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(Boolean);

  const tokensA = tokenize(a);
  const tokensB = tokenize(b);

  const freq = (arr) => {
    const map = {};
    for (const w of arr) map[w] = (map[w] || 0) + 1;
    return map;
  };

  const fA = freq(tokensA);
  const fB = freq(tokensB);

  let dot = 0, magA = 0, magB = 0;
  const vocab = new Set([...Object.keys(fA), ...Object.keys(fB)]);

  for (const w of vocab) {
    const x = fA[w] || 0;
    const y = fB[w] || 0;
    dot += x * y;
    magA += x * x;
    magB += y * y;
  }

  if (magA === 0 || magB === 0) return 0;

  return Math.round((dot / (Math.sqrt(magA) * Math.sqrt(magB))) * 100);
}

// Groq judging
async function checkInstructionAdherence(prompt, response) {
  const res = await groqClient.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'Return only a number (0-100) for instruction adherence.'
      },
      {
        role: 'user',
        content: `Prompt:\n${prompt}\n\nResponse:\n${response}`
      }
    ],
    temperature: 0,
  });

  return parseInt(res.choices[0].message.content) || 0;
}

async function detectHallucination(prompt, response) {
  const res = await groqClient.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'Return only a number (0-100) for hallucination risk.'
      },
      {
        role: 'user',
        content: `Prompt:\n${prompt}\n\nResponse:\n${response}`
      }
    ],
    temperature: 0,
  });

  return parseInt(res.choices[0].message.content) || 50;
}

// ── Routes ────────────────────────────────────────────────────────────────
router.post('/compare', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt?.trim()) return res.status(400).json({ error: 'Prompt is required' });

  try {
    const groq = await runGroq(prompt);

    const crossModelAccuracy = 100; // only one model now

    const [
      groqAdherence,
      groqHallucination
    ] = await Promise.all([
      checkInstructionAdherence(prompt, groq.response),
      detectHallucination(prompt, groq.response),
    ]);

    res.json({
      groq,
      metrics: {
        fasterModel: 'Groq',
        speedDeltaMs: 0,

        groqTotalTokens: groq.promptTokens + groq.completionTokens,

        crossModelAccuracy,

        hallucinationRisk: {
          groq: groqHallucination,
        },

        groqAdherence,
      },
    });
  } catch (err) {
    console.error('[eval/compare]', err);
    res.status(500).json({ error: err.message });
  }
});

// consistency
router.post('/consistency', async (req, res) => {
  const { prompt, runs = 3 } = req.body;

  if (!prompt?.trim()) return res.status(400).json({ error: 'Prompt is required' });
  if (runs < 2 || runs > 5) return res.status(400).json({ error: 'runs must be 2–5' });

  try {
    const results = await Promise.all(
      Array.from({ length: runs }, () => runGroq(prompt))
    );

    const responses = results.map(r => r.response);

    function avgConsistency(responses) {
      let total = 0, count = 0;
      for (let i = 0; i < responses.length; i++)
        for (let j = i + 1; j < responses.length; j++) {
          total += wordOverlap(responses[i], responses[j]);
          count++;
        }
      return count ? Math.round(total / count) : 0;
    }

    res.json({
      runs,
      groqConsistency: avgConsistency(responses),
      responses,
    });
  } catch (err) {
    console.error('[eval/consistency]', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;