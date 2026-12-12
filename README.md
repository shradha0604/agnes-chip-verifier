# Agnes Chip Verifier

React + Vite frontend with an Express proxy for Agnes testbench generation and simulator-backed verification.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `AGNES_API_KEY`, `AGNES_API_URL`, and `AGNES_MODEL`. Keep `.env` private; never commit it.
3. Start the frontend and API: `npm run dev`

Vite runs on `http://localhost:5173`; Express runs on `http://localhost:3001`.

## Person 1: input and generation

- `src/pages/Home.jsx`: dashboard and recent runs.
- `src/pages/NewTask.jsx`: specification, reference RTL, buggy RTL, file uploads, and simulator selection.
- `src/pages/Generate.jsx`: generation progress, attempt count, cancellation, and retry UI.
- `src/services/agnes.js`: asks Agnes for ONLY a self-checking Verilog testbench (`module tb`) and validates its output.
- `src/services/loopController.js`: orchestrates Agnes generation, simulator requests, and up to three feedback-driven attempts.

Agnes must not generate RTL. The user's reference RTL is the correct design; buggy RTL is supplied to the simulator for comparison/defect detection.

## Person 2 simulator handoff

The frontend sends `POST /api/simulate` with this JSON body:

```json
{
  "referenceRtl": "...",
  "buggyRtl": "...",
  "testbench": "...",
  "simulator": "icarus"
}
```

The endpoint must return JSON containing a boolean `verified` and a `feedback` string when verification fails, for example:

```json
{ "verified": false, "feedback": "Icarus compile/runtime/assertion output" }
```

After each simulator response, the frontend stores it in simulation state as `{ status: 'done', result: data, ranWith: testbench }`. If `verified` is false, `feedback` is sent to Agnes with the previous testbench for the next attempt. Maximum: three verification attempts.

`server/index.js` currently implements the `/api/generate` Agnes proxy. The `/api/simulate` route remains Person 2's implementation point in this P1 branch; a successful end-to-end run requires P2 to replace its placeholder with the real Icarus/Verilator runner.

## Checks

```bash
npm run lint
npm run build
```
