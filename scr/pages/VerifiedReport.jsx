// src/pages/VerifiedReport.jsx
import { useEffect, useState } from "react";
import { getState, subscribe, goToStep, resetRun, isVerified } from "../shared/appState";
import "../shared/styles.css";

function useAppState() {
  const [s, setS] = useState(getState());
  useEffect(() => subscribe(setS), []);
  return s;
}

function formatTime(sec) {
  if (sec == null) return "n/a";
  if (sec < 60) return `${sec}s`;
  return `${Math.round(sec / 60)} min`;
}

function downloadBundle(s) {
  const bundle = {
    generatedAt: new Date().toISOString(),
    verified: isVerified(),
    simulator: s.inputs.simulator,
    attemptsUsed: s.attempt,
    results: { cleanRtl: s.cleanRtlResult, buggyRtl: s.buggyRtlResult },
    testbench: s.testbenchCode,
    simulatorLogs: s.simLogs,
    telemetry: s.telemetry,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "agnes-verified-report.json";
  a.click();
  URL.revokeObjectURL(url);
}

export default function VerifiedReport() {
  const s = useAppState();

  // Guard: never show a "Verified" report unless simulator passed AND user approved
  if (!isVerified()) {
    return (
      <div style={{ padding: 24 }}>
        <div className="banner banner-warn">
          <span className="badge badge-unverified">Unverified</span>{" "}
          This run is not verified yet. It needs passing simulator checks and your Approve.
        </div>
        <button className="btn" onClick={() => goToStep(5)}>Back to review</button>
      </div>
    );
  }

  const t = s.telemetry;

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>
      <h1>
        Verified Report <span className="badge badge-verified">Verified</span>
      </h1>
      <p style={{ color: "var(--muted)" }}>
        Simulator checks passed and the result was approved by a human reviewer.
      </p>

      {/* Telemetry cards */}
      <div className="metric-grid" style={{ margin: "16px 0" }}>
        <div className="card">
          <div className="metric-value">{formatTime(t.timeToFirstPassSec)}</div>
          <div className="metric-label">Wall time to first pass</div>
        </div>
        <div className="card">
          <div className="metric-value">{t.apiCalls}</div>
          <div className="metric-label">API calls</div>
        </div>
        <div className="card">
          <div className="metric-value">${Number(t.estimatedCost).toFixed(2)}</div>
          <div className="metric-label">Estimated cost</div>
        </div>
        <div className="card">
          <div className="metric-value">{s.attempt}/{s.maxAttempts}</div>
          <div className="metric-label">Attempts used</div>
        </div>
      </div>

      {/* Simulator outcomes */}
      <div className="card" style={{ marginBottom: 16 }}>
        <strong>Simulator outcomes: </strong>
        <span className={`badge ${s.cleanRtlResult === "pass" ? "badge-pass" : "badge-fail"}`}>
          Clean RTL {s.cleanRtlResult === "pass" ? "Pass" : "Fail"}
        </span>{" "}
        {s.buggyRtlResult && (
          <span className={`badge ${s.buggyRtlResult === "bug-caught" ? "badge-bug-caught" : "badge-missed"}`}>
            Buggy RTL {s.buggyRtlResult === "bug-caught" ? "Bug caught" : "Missed"}
          </span>
        )}
      </div>

      {/* Baseline comparison */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Baseline comparison</h3>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", color: "var(--muted)" }}>
              <th>Method</th><th>Time</th><th>Catches bug</th><th>Simulator checked</th><th>Note</th>
            </tr>
          </thead>
          <tbody>
            {(t.baselineComparison || []).map((row) => (
              <tr key={row.method} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "8px 0" }}>{row.method}</td>
                <td>{formatTime(row.timeSec)}</td>
                <td>{row.catchesBug ? "Yes" : "No"}</td>
                <td>{row.simulatorChecked ? "Yes" : "No"}</td>
                <td style={{ color: "var(--muted)" }}>{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Testbench and logs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <h3>Verified testbench</h3>
          <pre className="code-panel">{s.testbenchCode}</pre>
        </div>
        <div>
          <h3>Simulator logs</h3>
          <pre className="log-panel">{s.simLogs}</pre>
        </div>
      </div>

      <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
        <button className="btn btn-primary" onClick={() => downloadBundle(s)}>
          Download all
        </button>
        <button className="btn" onClick={() => { resetRun(); goToStep(2); }}>
          New verification
        </button>
      </div>
    </div>
  );
}
