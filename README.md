# Agnes Chip Verifier

Agnes Chip Verifier is a React + Vite frontend with an Express API proxy for generating Verilog RTL and self-checking testbenches, then iterating on simulator feedback.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure the Agnes-compatible API:

   ```env
   AGNES_API_KEY=your_api_key
   AGNES_API_URL=https://your-provider.example/v1/chat/completions
   AGNES_MODEL=your-model
   ```

3. Start the frontend and API server:

   ```bash
   npm run dev
   ```

   Vite runs on `http://localhost:5173`; the Express API runs on `http://localhost:3001`.

## Person 1: input and generation flow

- `src/pages/Home.jsx`: dashboard metrics, recent runs and FIFO example entry point.
- `src/pages/NewTask.jsx` and `src/components/CodeInput.jsx`: specification, reference RTL, buggy RTL, `.v` / `.sv` file input and simulator selection.
- `src/pages/Generate.jsx`: generation progress, attempt count, cancellation, API error recovery and navigation to results.
- `src/services/agnes.js`: Agnes API adapter and fenced RTL/testbench response parser.
- `src/services/loopController.js`: generate → simulate → repair orchestration (up to three verification attempts).

Reference RTL is passed to Agnes as the intended behavior/interface reference. Buggy RTL is passed as an implementation to inspect, not reproduce. Both are included again when Agnes is asked to repair a failed attempt.

## Simulator handoff (Person 2)

The current frontend calls this interface from `src/services/simulatorMock.js`:

```js
runSimulation(rtl, testbench, simulator)
```

It expects a promise resolving to:

```js
{
  compiled: boolean,
  passed: boolean,
  log: string
}
```

The selected simulator is `"icarus"` or `"verilator"`. Replace the mock implementation with the real simulator integration while preserving this return shape, or update `loopController.js` and the response handling together. The current mock is enabled by `USE_MOCK_SIM = true`; its predictable fail-then-pass behavior is for UI development only and is not evidence that generated RTL has actually compiled or passed simulation.

## Checks

```bash
npm run lint
npm run build
```

Before a demo, test a normal generation, a simulator failure followed by repair, invalid/missing API credentials, a network/timeout error, cancellation, both RTL paste fields, `.v` and `.sv` uploads, and both simulator selections.
