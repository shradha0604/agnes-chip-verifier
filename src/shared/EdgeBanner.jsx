// src/shared/EdgeBanner.jsx
// Shows retry, failure and outage states. Reads from appState, no props needed.
import { useEffect, useState } from "react";
import { getState, subscribe } from "./appState";
import "./styles.css";

export default function EdgeBanner() {
  const [s, setS] = useState(getState());
  useEffect(() => subscribe(setS), []);

  if (s.status === "generating" || s.status === "simulating") {
    return (
      <div className="banner banner-info">
        Attempt {Math.max(s.attempt, 1)}/{s.maxAttempts}:{" "}
        {s.status === "generating" ? "Agnes is generating the testbench" : "running the simulator"}
        {s.attempt > 1 && " (simulator logs were sent back to Agnes for this retry)"}
      </div>
    );
  }

  if (s.status === "failed_retries") {
    return (
      <div className="banner banner-error">
        <strong>Verification failed after {s.maxAttempts} attempts.</strong> Full simulator logs are
        below. Edit the spec or RTL and try again.
      </div>
    );
  }

  if (s.status === "api_unavailable") {
    return (
      <div className="banner banner-error">
        <strong>Agnes unavailable, try again.</strong> Retries and backoff are used up. Your run
        logs so far are still available below.
        {s.errorMessage && <div style={{ marginTop: 6, opacity: 0.8 }}>{s.errorMessage}</div>}
      </div>
    );
  }

  if (s.status === "review") {
    return (
      <div className="banner banner-warn">
        <span className="badge badge-unverified">Unverified AI suggestion</span> Not verified until
        the simulator passes and you click Approve.
      </div>
    );
  }

  return null;
}
