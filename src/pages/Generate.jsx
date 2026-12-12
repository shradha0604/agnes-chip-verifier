import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';
import { runLoop } from '../services/loopController.js';

const STATUS_LABELS = {
  idle: 'Preparing...',
  generating: 'Generating RTL and testbench...',
  simulating: 'Simulating...',
  retrying: 'Repairing from simulator errors...',
  success: 'Verification passed!',
  failed: 'Reached max attempts without passing.',
  error: 'Generation stopped due to an error.',
};

export default function Generate() {
  const { task, generation, updateGeneration, addRun } = useAppState();
  const navigate = useNavigate();
  const startedRef = useRef(false);
  const abortRef = useRef(null);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    runLoop({
      task,
      updateGeneration,
      addRun,
      signal: controller.signal,
      maxAttempts: generation.maxAttempts || 3,
    });

    return () => controller.abort();
  }, []);

  const isFinished = generation.status === 'success' || generation.status === 'failed';
  const isRunning =
    generation.status === 'generating' ||
    generation.status === 'simulating' ||
    generation.status === 'retrying';

  function handleCancel() {
    abortRef.current?.abort();
    updateGeneration({ status: 'error', lastError: 'Cancelled by user.' });
  }

  return (
    <div style={{ maxWidth: 720, margin: '24px auto', padding: '0 16px' }}>
      <h1>Generating &amp; Verifying</h1>
      <p style={{ fontSize: 18, fontWeight: 600 }}>
        Attempt {generation.attempt}/{generation.maxAttempts || 3}
      </p>
      <p>{STATUS_LABELS[generation.status] || generation.status}</p>

      {generation.lastError && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: 12,
            borderRadius: 6,
            marginBottom: 16,
            fontFamily: 'monospace',
            fontSize: 13,
            whiteSpace: 'pre-wrap',
          }}
        >
          {generation.lastError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12 }}>
        {isRunning && (
          <button type="button" onClick={handleCancel}>
            Cancel
          </button>
        )}
        {isFinished && (
          <button type="button" onClick={() => navigate('/logs')}>
            View results
          </button>
        )}
      </div>
    </div>
  );
}
