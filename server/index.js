import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Person 1 fills this in (Agnes call)
app.post('/api/generate', (req, res) => res.json({ stub: true }));

// Person 2 fills this in (run Icarus/Verilator)
app.post('/api/simulate', (req, res) => res.json({ stub: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API server on http://localhost:${PORT}`));