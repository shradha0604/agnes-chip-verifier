import { generateTestbench, MalformedOutput } from './agnes.js';

async function runSimulation({ referenceRtl, buggyRtl, testbench, simulator, signal }) {
  const response = await fetch('/api/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ referenceRtl, buggyRtl, testbench, simulator }),
    signal,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Simulator request failed (${response.status})`);
  }
  if (typeof data.verified !== 'boolean') {
    throw new Error('Simulator response must include a boolean "verified" field.');
  }
  return data;
}

/** Agnes testbench generation -> real simulator -> feedback repair, up to three attempts. */
export async function runLoop({ task, updateGeneration, updateSimulation, addRun, signal, maxAttempts = 3 }) {
  const history = [];
  let firstAttempt = null;
  let feedback = null;
  let previousTestbench = '';
  let lastTestbench = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (signal?.aborted) return;
    updateGeneration({ status: attempt === 1 ? 'generating' : 'retrying', attempt, lastError: feedback });

    let testbench;
    try {
      testbench = await generateTestbench({
        spec: task.spec,
        referenceRtl: task.referenceRtl,
        buggyRtl: task.buggyRtl,
        feedback,
        previousTestbench,
        signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err instanceof MalformedOutput) {
        feedback = err.message;
        history.push({ id: `${Date.now()}-${attempt}`, attempt, rtl: task.referenceRtl, testbench: lastTestbench, errors: feedback, timestamp: Date.now() });
        updateGeneration({ history: [...history], lastError: feedback });
        if (attempt < maxAttempts) continue;
        updateGeneration({ status: 'failed', rtl: task.referenceRtl, testbench: lastTestbench });
        addRun({ id: `${Date.now()}`, specPreview: task.spec.slice(0, 60), simulator: task.simulator, status: 'failed', attempts: attempt, timestamp: Date.now() });
        return;
      }
      updateGeneration({ status: 'error', lastError: err.message, history: [...history] });
      return;
    }

    if (signal?.aborted) return;
    lastTestbench = testbench;
    previousTestbench = testbench;
    if (!firstAttempt) firstAttempt = { rtl: task.referenceRtl, testbench };
    updateGeneration({ rtl: task.referenceRtl, testbench, firstAttempt, status: 'simulating' });

    let result;
    try {
      result = await runSimulation({
        referenceRtl: task.referenceRtl,
        buggyRtl: task.buggyRtl,
        testbench,
        simulator: task.simulator,
        signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      updateGeneration({ status: 'error', lastError: err.message, history: [...history] });
      return;
    }
    if (signal?.aborted) return;

    updateSimulation?.({ status: 'done', result, ranWith: testbench });
    const errors = result.verified ? null : (result.feedback || 'Verification failed without simulator feedback.');
    history.push({ id: `${Date.now()}-${attempt}`, attempt, rtl: task.referenceRtl, testbench, errors, timestamp: Date.now(), simulation: result });

    if (result.verified) {
      updateGeneration({ status: 'success', attempt, rtl: task.referenceRtl, testbench, lastError: null, history: [...history], firstAttempt });
      addRun({ id: `${Date.now()}`, specPreview: task.spec.slice(0, 60), simulator: task.simulator, status: 'success', attempts: attempt, timestamp: Date.now() });
      return;
    }

    feedback = errors;
    updateGeneration({ lastError: feedback, history: [...history] });
    if (attempt === maxAttempts) {
      updateGeneration({ status: 'failed' });
      addRun({ id: `${Date.now()}`, specPreview: task.spec.slice(0, 60), simulator: task.simulator, status: 'failed', attempts: attempt, timestamp: Date.now() });
    }
  }
}
