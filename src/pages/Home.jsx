import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';

const SAMPLE_FIFO_SPEC =
  'Design a synchronous 8-bit wide, 16-entry deep FIFO in Verilog. ' +
  'Inputs: clk, rst_n, wr_en, rd_en, din[7:0]. ' +
  'Outputs: dout[7:0], full, empty. ' +
  'Include a self-checking testbench that tests reset, fill to full, drain to empty, and simultaneous read/write.';

function formatRelativeTime(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export default function Home() {
  const { runs, updateTask } = useAppState();
  const navigate = useNavigate();
  const totalRuns = runs.length;
  const successCount = runs.filter((run) => run.status === 'success').length;
  const successRate = totalRuns ? Math.round((successCount / totalRuns) * 100) : 0;
  const avgAttempts = totalRuns
    ? (runs.reduce((sum, run) => sum + (run.attempts || 0), 0) / totalRuns).toFixed(1)
    : '0.0';

  function handleLoadFifo() {
    updateTask({ spec: SAMPLE_FIFO_SPEC });
    navigate('/new');
  }

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> RTL VERIFICATION WORKSPACE</div>
          <h1>Verification<br /><span>Overview</span></h1>
          <p>Generate, simulate and refine RTL designs with Agnes' closed-loop verification workflow.</p>
          <div className="hero-actions">
            <button className="button button-primary" type="button" onClick={() => navigate('/new')}>
              <span aria-hidden="true">＋</span> New Verification
            </button>
            <button className="button button-secondary" type="button" onClick={handleLoadFifo}>
              Load FIFO Example
            </button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="chip-frame">
            <div className="chip-topline"><span>AGNES / CORE</span><span>01</span></div>
            <div className="chip-symbol">A</div>
            <div className="chip-name">CHIP<br />VERIFIER</div>
            <div className="chip-circuit circuit-one" />
            <div className="chip-circuit circuit-two" />
            <div className="chip-bottomline"><span>RTL ENGINE</span><span>● ONLINE</span></div>
          </div>
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
        </div>
      </section>

      <section className="metrics-grid" aria-label="Verification metrics">
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon">▤</span><span className="metric-label">TOTAL RUNS</span></div>
          <div className="metric-value">{totalRuns}</div>
          <div className="metric-foot">Verification jobs started</div>
        </article>
        <article className="metric-card metric-highlight">
          <div className="metric-top"><span className="metric-icon">✓</span><span className="metric-label">SUCCESS RATE</span></div>
          <div className="metric-value">{successRate}<small>%</small></div>
          <div className="metric-foot">{successCount} successful {successCount === 1 ? 'run' : 'runs'}</div>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon">↻</span><span className="metric-label">AVG. ATTEMPTS</span></div>
          <div className="metric-value">{avgAttempts}<small>/ 3</small></div>
          <div className="metric-foot">Average repair iterations</div>
        </article>
      </section>

      <section className="runs-section">
        <div className="section-heading">
          <div><div className="eyebrow">ACTIVITY</div><h2>Recent verifications</h2></div>
          <button className="text-link" type="button" onClick={() => navigate('/logs')}>View logs <span>↗</span></button>
        </div>
        {runs.length === 0 ? (
          <div className="empty-runs">
            <div className="empty-icon">⌁</div>
            <h3>Your verification history starts here</h3>
            <p>Start a new task or load the FIFO example to run your first RTL verification.</p>
            <button className="button button-secondary" type="button" onClick={handleLoadFifo}>Try the FIFO example <span>→</span></button>
          </div>
        ) : (
          <div className="runs-table-wrap">
            <table className="runs-table">
              <thead><tr><th>DESIGN / SPECIFICATION</th><th>SIMULATOR</th><th>STATUS</th><th>ATTEMPTS</th><th>WHEN</th></tr></thead>
              <tbody>{runs.map((run) => (
                <tr key={run.id}>
                  <td className="run-name">{run.specPreview || 'Untitled verification'}</td>
                  <td><span className="simulator-tag">{run.simulator}</span></td>
                  <td><span className={`run-status ${run.status === 'success' ? 'is-success' : 'is-failed'}`}>{run.status}</span></td>
                  <td>{run.attempts}/3</td>
                  <td className="run-time">{formatRelativeTime(run.timestamp)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
      <footer className="dashboard-footer"><span>AGNES CHIP VERIFIER</span><span>GENERATE · SIMULATE · IMPROVE</span></footer>
    </main>
  );
}
