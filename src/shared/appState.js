// src/shared/appState.js
// Single source of truth for the whole app. Don't rename fields without telling Das.

export const STEPS = {
  HOME: 1,
  NEW_TASK: 2,
  GENERATE: 3,
  SIMULATE: 4,
  REVIEW: 5,
  REPORT: 6,
};

const initialState = () => ({
  step: 1,
  // "idle" | "generating" | "simulating" | "review" | "failed_retries" | "api_unavailable" | "verified"
  status: "idle",

  inputs: {
    spec: "",
    rtlCode: "",
    buggyRtlCode: "",
    simulator: "icarus", // "icarus" | "verilator"
  },

  attempt: 0, // 0 to 3
  maxAttempts: 3,

  testbenchCode: "",
  simLogs: "",
  cleanRtlResult: null, // "pass" | "fail" | null
  buggyRtlResult: null, // "bug-caught" | "missed" | null

  simulatorPassed: false, // set true only when simulator checks pass
  approved: false,        // set true only when user clicks Approve

  reviewComment: "",
  errorMessage: "",

  telemetry: {
    timeToFirstPassSec: null,
    apiCalls: 0,
    estimatedCost: 0,
    baselineComparison: null,
  },
});

let state = initialState();
const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function goToStep(n) {
  // Guard: Screen 6 only opens if simulator passed AND user approved
  if (n === STEPS.REPORT && !(state.simulatorPassed && state.approved)) {
    console.warn("Blocked: report requires simulator pass + Approve");
    return;
  }
  setState({ step: n });
}

export function isVerified() {
  return state.simulatorPassed && state.approved;
}

export function resetRun() {
  state = initialState();
  listeners.forEach((fn) => fn(state));
}
