import { Link } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';
import { DEMO } from './logsDemo.js';
import './Logs.css';

const LABEL = {
  pass: 'PASS',
  fail: 'FAIL',
  compile_error: 'COMPILE ERROR',
  timeout: 'TIMEOUT',
  no_verdict: 'NO VERDICT',
  tool_missing: 'SIMULATOR MISSING',
};

function Badge({ tone, children }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

// Clean design must PASS; buggy design must FAIL (that means the bug was caught).
function RunCard({ title, expect, run, goodVerdict, goodText, badText }) {
  let badge = <Badge tone="idle">NOT RUN</Badge>;
  if (run) {
    const good = run.verdict === goodVerdict;
    const text = good ? goodText : run.verdict === 'pass' || run.verdict === 'fail' ? badText : LABEL[run.verdict] || run.verdict;
    badge = <Badge tone={good ? 'ok' : 'bad'}>{text}</Badge>;
  }
  return (
    <section className="logs-card">
      <div className="logs-head">
        <h2>{title}</h2>
        {badge}
      </div>
      <p className="expect">
        {expect}
        {run ? ` · ${run.seconds}s` : ''}
      </p>
      <pre className="logs-pre">{run ? run.log || '(no output)' : 'Run the simulation to see the log here.'}</pre>
    </section>
  );
}

export default function Logs() {
  const { task, generation, simulation, updateTask, updateGeneration, updateSimulation } = useAppState();
  const { result } = simulation;

  const missing = [];
  if (!task.referenceRtl.trim()) missing.push('reference (clean) RTL');
  if (!task.buggyRtl.trim()) missing.push('buggy RTL');
  if (!generation.testbench.trim()) missing.push('generated testbench');
  const running = simulation.status === 'running';
  const stale = result && simulation.ranWith !== generation.testbench;

  async function runSimulation() {
    updateSimulation({ status: 'running', error: null });
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceRtl: task.referenceRtl,
          buggyRtl: task.buggyRtl,
          testbench: generation.testbench,
          simulator: task.simulator,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Server error (${res.status})`);
      updateSimulation({ status: 'done', result: data, ranWith: generation.testbench, ranAt: new Date().toISOString() });
    } catch (e) {
      const msg = e instanceof TypeError ? 'Could not reach the API server. Is "npm run dev" running?' : e.message;
      updateSimulation({ status: 'error', error: msg });
    }
  }

  function loadDemo() {
    updateTask({ spec: DEMO.spec, referenceRtl: DEMO.referenceRtl, buggyRtl: DEMO.buggyRtl });
    updateGeneration({ testbench: DEMO.testbench });
    updateSimulation({ status: 'idle', result: null, error: null, ranWith: '', ranAt: null });
  }

  return (
    <div className="logs">
      <h1>Simulation &amp; Logs</h1>
      <p className="sub">
        The testbench is run on the correct design and on a design with a planted bug. It is verified only if it passes the
        first and fails the second. Simulator: <b>{task.simulator}</b>
      </p>

      <div className="logs-bar">
        <button className="logs-btn primary" onClick={runSimulation} disabled={running || missing.length > 0}>
          {running ? 'Running…' : result ? 'Re-run simulation' : 'Run simulation'}
        </button>
        <button className="logs-btn" onClick={loadDemo} disabled={running}>
          Load demo data (counter4)
        </button>
        {missing.length > 0 && <span className="logs-note">Missing: {missing.join(', ')}</span>}
      </div>

      {simulation.error && <div className="logs-err">{simulation.error}</div>}
      {stale && <div className="logs-warn">The testbench changed after this result was produced. Re-run to refresh.</div>}

      <div className="logs-grid">
        <RunCard
          title="Clean RTL"
          expect="Expected: PASS (the testbench agrees with the correct design)"
          run={result?.clean}
          goodVerdict="pass"
          goodText="PASS"
          badText="FAIL (testbench is wrong)"
        />
        <RunCard
          title="Buggy RTL"
          expect="Expected: FAIL (the testbench catches the planted bug)"
          run={result?.buggy}
          goodVerdict="fail"
          goodText="FAIL (bug caught)"
          badText="PASS (bug missed)"
        />
      </div>
            {generation.testbench && (
        <details className="logs-tb">
          <summary>Generated testbench (written by Agnes)</summary>
          <pre className="logs-pre">{generation.testbench}</pre>
        </details>
      )}
      {result && (
        <>
          <div className={`logs-banner ${result.verified ? 'ok' : 'bad'}`}>
            {result.verified ? (
              <>
                <strong>Verified</strong>
                The testbench passes the correct design and catches the bug. It still needs human approval on the Review screen.
              </>
            ) : (
              <>
                <strong>Not verified</strong>
                {result.cleanPass ? 'The testbench passes the correct design but did not catch the bug.' : 'The testbench does not pass the correct design.'}
              </>
            )}
          </div>

          <div className="logs-bar">
            {result.verified ? (
              <Link className="logs-btn primary" to="/review">Go to Review</Link>
            ) : (
              <Link className="logs-btn" to="/generate">Back to Generate (retry {generation.attempt}/{generation.maxAttempts})</Link>
            )}
          </div>

          {!result.verified && result.feedback && (
            <div className="logs-feedback">
              <h3>Feedback sent to Agnes on the next retry</h3>
              <pre className="logs-pre">{result.feedback}</pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
