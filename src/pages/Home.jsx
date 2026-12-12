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
  const successCount = runs.filter((r) => r.status === 'success').length;
  const successRate = totalRuns ? Math.round((successCount / totalRuns) * 100) : 0;
  const avgAttempts = totalRuns
    ? (runs.reduce((sum, r) => sum + (r.attempts || 0), 0) / totalRuns).toFixed(1)
    : '0.0';

  function handleLoadFifo() {
    updateTask({ spec: SAMPLE_FIFO_SPEC });
    navigate('/new');
  }

  return (
    <div style={{ maxWidth: 820, margin: '24px auto', padding: '0 16px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Agnes Chip Verifier</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={handleLoadFifo}>
            Load FIFO example
          </button>
          <button type="button" onClick={() => navigate('/new')}>
            Start New Task
          </button>
        </div>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 28 }}>
        <div style={{ border: '1px solid #ddd', borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 13, color: '#555' }}>Total Runs</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{totalRuns}</div>
        </div>
        <div style={{ border: '1px solid #ddd', borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 13, color: '#555' }}>Success Rate</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{successRate}%</div>
        </div>
        <div style={{ border: '1px solid #ddd', borderRadius: 6, padding: 14 }}>
          <div style={{ fontSize: 13, color: '#555' }}>Average Attempts</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{avgAttempts}</div>
        </div>
      </section>

      <section>
        <h2 style={{ marginBottom: 12 }}>Recent runs</h2>
        {runs.length === 0 ? (
          <p style={{ color: '#666' }}>No runs yet</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            {runs.map((run) => (
              <li
                key={run.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: 6,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span style={{ fontFamily: 'monospace', fontSize: 13 }}>
                  {(run.specPreview || '').slice(0, 60)}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
                  <span>{run.simulator}</span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 12,
                      background: run.status === 'success' ? '#dcfce7' : '#fee2e2',
                      color: run.status === 'success' ? '#166534' : '#991b1b',
                      fontWeight: 600,
                    }}
                  >
                    {run.status}
                  </span>
                  <span>{run.attempts}/3</span>
                  <span style={{ color: '#666' }}>{formatRelativeTime(run.timestamp)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
