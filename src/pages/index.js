import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { verifyTestbench } from './simulate.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Person 1: Agnes LLM proxy endpoint
app.post('/api/generate', async (req, res) => {
  const apiKey = process.env.AGNES_API_KEY;
  const apiUrl = process.env.AGNES_API_URL || 'https://api.openai.com/v1/chat/completions';
  const model = process.env.AGNES_MODEL || 'gpt-4o-mini';

  if (!apiKey) {
    return res.status(401).json({ error: 'Missing AGNES_API_KEY on server' });
  }

  try {
    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, ...req.body }),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || `Upstream error (${upstream.status})`,
      });
    }

    const text = data?.choices?.[0]?.message?.content ?? '';
    return res.json({ text });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Failed to reach Agnes API' });
  }
});

// Person 2: run the testbench on the reference (clean) and buggy RTL with Icarus.
// body: { referenceRtl, buggyRtl, testbench, simulator? }
// returns: { clean, buggy, cleanPass, buggyFail, verified, feedback }
app.post('/api/simulate', async (req, res) => {
  const { referenceRtl, buggyRtl, testbench, simulator } = req.body || {};
  const missing = ['referenceRtl', 'buggyRtl', 'testbench'].filter((k) => !String(req.body?.[k] || '').trim());
  if (missing.length) return res.status(400).json({ error: `Missing field(s): ${missing.join(', ')}` });
  try {
    const result = await verifyTestbench({ referenceRtl, buggyRtl, testbench, simulator });
    // Simulator not installed / not supported: stop with a clear error instead of burning Agnes retries.
    if (result.clean.verdict === 'tool_missing') return res.status(422).json({ error: result.clean.log });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: `Simulation failed to run: ${e.message}` });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API server on http://localhost:${PORT}`));