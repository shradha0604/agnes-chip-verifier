import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';
import { setState } from '../shared/appState.js';
import './Review.css';

const SAMPLE_TASK = { spec: '2-bit counter with synchronous reset', buggyRtl: '// reset ignored' };
const SAMPLE_RUN = {
  status: 'success',
  attempt: 2,
  rtl: 'module counter(input clk, input rst, output reg [1:0] q);\n  always @(posedge clk)\n    q <= rst ? 2\'d0 : q + 1\'b1;\nendmodule',
  testbench: 'module tb;\n  reg clk = 0, rst = 1; wire [1:0] q;\n  counter dut(clk, rst, q);\n  always #5 clk = ~clk;\n  initial begin\n    @(posedge clk); #1;\n    if (q !== 0) $fatal(1, "reset failed");\n    rst = 0; @(posedge clk); #1;\n    if (q !== 1) $fatal(1, "count failed");\n    $display("PASS"); $finish;\n  end\nendmodule',
  history: [
    { id: 's1', attempt: 1, errors: 'tb.v:3: syntax error' },
    { id: 's2', attempt: 2, errors: null, log: 'PASS' },
  ],
  buggyResult: { passed: false, log: 'FATAL: reset failed' },
};

export default function Review() {
  const { task, generation, simulation, updateTask, updateGeneration } = useAppState();
  const navigate = useNavigate();
  const [revising, setRevising] = useState(false);
  const [comment, setComment] = useState('');

  const { status, testbench, rtl, history, review } = generation;

  if (!testbench || !['success', 'failed'].includes(status)) {
    return (
      <main className="review-page">
        <h1>Nothing to review yet</h1>
        <p>Start a task, and come back when the run has finished.</p>
        <div className="rv-actions">
          <button className="rv-btn primary" onClick={() => navigate('/new')}>Start a task</button>
          <button className="rv-btn" onClick={() => { updateTask(SAMPLE_TASK); updateGeneration(SAMPLE_RUN); }}>
            Load sample run
          </button>
        </div>
      </main>
    );
  }

  // A decision only counts for the exact code it was made on.
  const decision = review?.testbench === testbench && review?.rtl === rtl ? review.decision : null;

  // Real simulator result from Screen 4, ignored if it belongs to an older testbench.
  const sim = simulation?.result && simulation.ranWith === testbench ? simulation.result : null;
  const buggyResult = sim ? { passed: !sim.buggyFail, log: sim.buggy.log } : generation.buggyResult;

  const hasBuggy = Boolean(task.buggyRtl?.trim());
  let bugCheck = 'Not tested (no buggy RTL)';
  if (hasBuggy && !buggyResult) bugCheck = 'Not run yet';
  if (hasBuggy && buggyResult) bugCheck = buggyResult.passed ? 'Bug missed' : 'Bug caught';

  const passed = sim ? sim.cleanPass : status === 'success';
  const canApprove = passed && (!hasBuggy || bugCheck === 'Bug caught');
  const blockReason = !passed
    ? 'You cannot approve: the testbench did not pass within the attempt limit.'
    : !canApprove && 'You cannot approve until the testbench catches the buggy RTL.';

    const decide = (decision) => updateGeneration({ review: { decision, testbench, rtl, at: Date.now() } });

  function approve() {
    decide('approved');
    setState({
      approved: true,
      simulatorPassed: Boolean(sim?.verified), // only a real simulator run counts
      testbenchCode: testbench,
      simLogs: logs,
      cleanRtlResult: passed ? 'pass' : 'fail',
      buggyRtlResult: { 'Bug caught': 'bug-caught', 'Bug missed': 'missed' }[bugCheck] || null,
      attempt: generation.attempt,
      inputs: {
        spec: task.spec,
        rtlCode: task.referenceRtl || rtl,
        buggyRtlCode: task.buggyRtl || '',
        simulator: task.simulator || 'icarus',
      },
    });
    navigate('/report');
  }

  function reject() {
    decide('rejected');
    setState({ approved: false });
    navigate('/new');
  }

  function sendRevision() {
    setState({ approved: false, simulatorPassed: false, reviewComment: comment.trim() });
    updateGeneration({ reviewComment: comment.trim(), review: null });
    navigate('/generate');
  }

  const banner = {
    approved: hasBuggy ? 'Verified and approved by you' : 'Approved by you (bug test not run)',
    rejected: 'Rejected. This testbench will not be used.',
  }[decision] || 'Unverified AI suggestion, waiting for your decision';

  const logs = [
    sim && `Correct RTL run\n${sim.clean.log}`,
    ...(history || []).map((h) => `Attempt ${h.attempt}\n${h.errors || h.log || 'Passed (log not saved)'}`),
    buggyResult && `Buggy RTL run\n${buggyResult.log}`,
  ].filter(Boolean).join('\n\n');

  return (
    <main className="review-page">
      <h1>Human review</h1>
      <p className={`rv-banner ${decision || 'pending'}`} role="status">{banner}</p>
      {testbench === SAMPLE_RUN.testbench && <p>Sample data, not a real simulator run.</p>}

      <ul className="rv-checks">
        <li>Testbench on correct RTL: <b>{passed ? 'Pass' : 'Fail'}</b></li>
        <li>Bug-injection check: <b>{bugCheck}</b></li>
        <li>Attempts used: <b>{generation.attempt} of {generation.maxAttempts}</b></li>
      </ul>

      <div className="rv-columns">
        <section>
          <h2>Testbench</h2>
          <pre>{testbench}</pre>
          <details>
            <summary>RTL that was simulated</summary>
            <pre>{rtl}</pre>
          </details>
        </section>
        <section>
          <h2>Simulator logs</h2>
          <pre>{logs || 'No logs recorded.'}</pre>
        </section>
      </div>

      {blockReason && <p>{blockReason}</p>}
      <div className="rv-actions">
        {!decision && (
          <>
            <button className="rv-btn primary" disabled={!canApprove} onClick={approve}>Approve</button>
            <button className="rv-btn" onClick={() => setRevising(!revising)}>Revise</button>
            <button className="rv-btn danger" onClick={reject}>Reject</button>
          </>
        )}
        {decision === 'approved' && <button className="rv-btn primary" onClick={() => navigate('/report')}>View report</button>}
        {decision === 'rejected' && <button className="rv-btn primary" onClick={() => navigate('/new')}>Edit spec or RTL</button>}
        {decision && <button className="rv-btn" onClick={() => { updateGeneration({ review: null }); setState({ approved: false }); }}>Undo decision</button>}
      </div>

      {revising && !decision && (
        <div className="rv-revise">
          <label htmlFor="rv-comment">What should Agnes change?</label>
          <textarea id="rv-comment" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="rv-btn primary" disabled={!comment.trim()} onClick={sendRevision}>Send to Agnes</button>
        </div>
      )}
    </main>
  );
}
