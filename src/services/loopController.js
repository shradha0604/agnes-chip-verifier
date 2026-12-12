import { generateRtl, MalformedOutput } from './agnes.js';
import { runSimulation, resetMockSim } from './simulatorMock.js';

/**
 * Run the generate -> simulate -> repair loop up to maxAttempts (3).
 */
export async function runLoop({ task, updateGeneration, addRun, signal, maxAttempts = 3 }) {
  resetMockSim();
  const history = [];
  let firstAttempt = null;
  let feedback = null;
  let previousCode = null;
  let lastRtl = '';
  let lastTb = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (signal?.aborted) return;

    updateGeneration({
      status: attempt === 1 ? 'generating' : 'retrying',
      attempt,
      lastError: feedback,
    });

    let generated;
    try {
      generated = await generateRtl(task.spec, feedback, previousCode, signal);
    } catch (err) {
      if (err?.name === 'AbortError') return;

      if (err instanceof MalformedOutput) {
        const entry = {
          id: `${Date.now()}-${attempt}`,
          attempt,
          rtl: lastRtl,
          testbench: lastTb,
          errors: err.message,
          timestamp: Date.now(),
        };
        history.push(entry);
        feedback = err.message;
        updateGeneration({
          history: [...history],
          lastError: err.message,
        });

        if (attempt === maxAttempts) {
          updateGeneration({ status: 'failed', rtl: lastRtl, testbench: lastTb });
          addRun({
            id: `${Date.now()}`,
            specPreview: task.spec.slice(0, 60),
            simulator: task.simulator,
            status: 'failed',
            attempts: attempt,
            timestamp: Date.now(),
          });
          return;
        }
        continue;
      }

      // Agnes API error (timeout, 401/403, 429/5xx) - do not consume repair attempts
      updateGeneration({
        status: 'error',
        lastError: err.message,
        history: [...history],
      });
      return;
    }

    if (signal?.aborted) return;

    lastRtl = generated.rtl;
    lastTb = generated.testbench;
    previousCode = generated;
    if (!firstAttempt) {
      firstAttempt = { rtl: lastRtl, testbench: lastTb };
    }

    updateGeneration({
      rtl: lastRtl,
      testbench: lastTb,
      firstAttempt,
      status: 'simulating',
    });

    const simResult = await runSimulation(lastRtl, lastTb, task.simulator);
    if (signal?.aborted) return;

    const entry = {
      id: `${Date.now()}-${attempt}`,
      attempt,
      rtl: lastRtl,
      testbench: lastTb,
      errors: simResult.passed ? null : simResult.log,
      timestamp: Date.now(),
    };
    history.push(entry);

    if (simResult.passed) {
      updateGeneration({
        status: 'success',
        attempt,
        rtl: lastRtl,
        testbench: lastTb,
        lastError: null,
        history: [...history],
        firstAttempt,
      });
      addRun({
        id: `${Date.now()}`,
        specPreview: task.spec.slice(0, 60),
        simulator: task.simulator,
        status: 'success',
        attempts: attempt,
        timestamp: Date.now(),
      });
      return;
    }

    feedback = simResult.log || 'Simulation failed';
    updateGeneration({
      lastError: feedback,
      history: [...history],
    });

    if (attempt === maxAttempts) {
      updateGeneration({ status: 'failed' });
      addRun({
        id: `${Date.now()}`,
        specPreview: task.spec.slice(0, 60),
        simulator: task.simulator,
        status: 'failed',
        attempts: attempt,
        timestamp: Date.now(),
      });
    }
  }
}
