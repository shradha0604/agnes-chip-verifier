import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';
import { runLoop } from '../services/loopController.js';

const STATUS_LABELS = {
  idle: 'Preparing...',
  generating: 'Generating testbench with Agnes...',
  simulating: 'Simulating...',
  retrying: 'Repairing from simulator errors...',
  success: 'Verification passed!',
  failed: 'Reached max attempts without passing.',
  error: 'Generation stopped due to an error.',
};

export default function Generate() {
  const { task, generation, updateGeneration, updateSimulation, resetGeneration, addRun } = useAppState();
  const navigate = useNavigate();
  const abortRef = useRef(null);

  function startRun() {
    const controller = new AbortController();
    abortRef.current = controller;
    runLoop({
      task,
      updateGeneration,
      updateSimulation,
      addRun,
      signal: controller.signal,
      maxAttempts: generation.maxAttempts || 3,
    });
  }

  useEffect(() => {
    if (!task.spec?.trim()) {
      navigate('/new', { replace: true });
      return undefined;
    }
    startRun();
    return () => abortRef.current?.abort();
    // A new task is submitted by navigating away and back to this route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFinished = generation.status === 'success' || generation.status === 'failed';
  const isRunning = ['generating', 'simulating', 'retrying'].includes(generation.status);

  function handleCancel() {
    abortRef.current?.abort();
    updateGeneration({ status: 'error', lastError: 'Cancelled by user.' });
  }

  function handleRetry() {
    abortRef.current?.abort();
    resetGeneration();
    // Let the state reset before starting a fresh loop with the same submitted task.
    updateGeneration({ status: 'generating', attempt: 1, lastError: null });
    const controller = new AbortController();
    abortRef.current = controller;
    runLoop({
      task,
      updateGeneration,
      updateSimulation,
      addRun,
      signal: controller.signal,
      maxAttempts: 3,
    });
  }

  return (
    <main className="generate-page">
      <div className="generate-heading">
        <div className="eyebrow">AGNES / CLOSED-LOOP ENGINE</div>
        <h1>Generating &amp; verifying</h1>
        <p>Agnes generates a self-checking testbench. The selected simulator checks it against your reference and buggy RTL, then returns feedback for up to three attempts.</p>
      </div>
      <section className="generation-panel">
        <div className="generation-progress-top">
          <span className="metric-label">VERIFICATION ATTEMPT</span>
          <strong>{generation.attempt}/{generation.maxAttempts || 3}</strong>
        </div>
        <div className="attempt-track">
          {Array.from({ length: generation.maxAttempts || 3 }, (_, index) => (
            <span key={index} className={index < generation.attempt ? 'attempt-segment complete' : 'attempt-segment'} />
          ))}
        </div>
        <div className="generation-status">
          <span className={`generation-indicator ${isRunning ? 'is-running' : generation.status === 'success' ? 'is-done' : generation.status === 'error' || generation.status === 'failed' ? 'is-error' : ''}`} />
          <div>
            <h2>{STATUS_LABELS[generation.status] || generation.status}</h2>
            <p>{isRunning ? 'This may take a little while. Keep this page open.' : generation.status === 'success' ? 'Your generated design passed the current verification run.' : generation.status === 'failed' ? 'The repair attempt limit was reached. Review the latest simulator output.' : generation.status === 'error' ? 'Check the error details below, then retry or return to edit the task.' : 'Preparing your verification task.'}</p>
          </div>
        </div>
        {generation.lastError && (
          <div className="generation-error">
            <div className="error-heading">ERROR / SIMULATOR FEEDBACK</div>
            <pre>{generation.lastError}</pre>
          </div>
        )}
        <div className="generation-actions">
          {isRunning && <button className="button button-secondary" type="button" onClick={handleCancel}>Cancel run</button>}
          {generation.status === 'error' && (
            <>
              <button className="button button-primary" type="button" onClick={handleRetry}>Retry generation</button>
              <button className="button button-secondary" type="button" onClick={() => navigate('/new')}>Back to New Task</button>
            </>
          )}
          {isFinished && <button className="button button-primary" type="button" onClick={() => navigate('/logs')}>View results <span>→</span></button>}
          {!isRunning && generation.status === 'idle' && <button className="button button-secondary" type="button" onClick={() => navigate('/new')}>Back to New Task</button>}
        </div>
      </section>
    </main>
  );
}
