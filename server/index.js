import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { verifyTestbench } from './simulate.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Person 1 fills this in (Agnes call)
app.post('/api/generate', (req, res) => res.json({ stub: true }));

// Person 2: run the testbench on the reference (clean) and buggy RTL with Icarus.
// body: { referenceRtl, buggyRtl, testbench, simulator? }
// returns: { clean, buggy, cleanPass, buggyFail, verified, feedback }
//   clean/buggy = { verdict, log, seconds }; `feedback` is what to send back to Agnes for the next retry.
app.post('/api/simulate', async (req, res) => {
  const { referenceRtl, buggyRtl, testbench, simulator } = req.body || {};
  const missing = ['referenceRtl', 'buggyRtl', 'testbench'].filter((k) => !String(req.body?.[k] || '').trim());
  if (missing.length) return res.status(400).json({ error: `Missing field(s): ${missing.join(', ')}` });
  try {
    res.json(await verifyTestbench({ referenceRtl, buggyRtl, testbench, simulator }));
  } catch (e) {
    res.status(500).json({ error: `Simulation failed to run: ${e.message}` });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API server on http://localhost:${PORT}`));