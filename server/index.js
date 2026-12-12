import 'dotenv/config';
import express from 'express';
import cors from 'cors';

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

// Person 2 fills this in (run Icarus/Verilator)
app.post('/api/simulate', (req, res) => res.json({ stub: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API server on http://localhost:${PORT}`));