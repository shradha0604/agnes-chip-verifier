/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback } from 'react';

const initialTask = { spec: '', referenceRtl: '', buggyRtl: '', simulator: 'icarus' };

// result = { clean, buggy, cleanPass, buggyFail, verified, feedback } from POST /api/simulate
const initialSimulation = { status: 'idle', result: null, ranWith: '', error: null, ranAt: null };

const initialGeneration = {
  status: 'idle', // idle | generating | retrying | success | failed | error
  attempt: 0,
  maxAttempts: 3,
  rtl: '',
  testbench: '',
  lastError: null,
  history: [], // { id, attempt, rtl, testbench, errors, timestamp }
  firstAttempt: null, // untouched first output (single-shot baseline)
};

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const [task, setTask] = useState(initialTask);
  const [generation, setGeneration] = useState(initialGeneration);
  const [simulation, setSimulation] = useState(initialSimulation);
  // finished runs: { id, specPreview, simulator, status, attempts, timestamp }
  const [runs, setRuns] = useState([]);

  // merge updates, e.g. updateTask({ spec: '...' })
  const updateTask = useCallback((patch) => setTask((t) => ({ ...t, ...patch })), []);
  const updateGeneration = useCallback((patch) => setGeneration((g) => ({ ...g, ...patch })), []);
  const resetGeneration = useCallback(() => { setGeneration(initialGeneration); setSimulation(initialSimulation); }, []);
  const updateSimulation = useCallback((patch) => setSimulation((current) => ({ ...current, ...patch })), []);
  const resetSimulation = useCallback(() => setSimulation(initialSimulation), []);
  const addRun = useCallback((run) => setRuns((r) => [run, ...r]), []);

  const value = { task, generation, simulation, runs, updateTask, updateGeneration, updateSimulation, resetSimulation, resetGeneration, addRun };
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside <AppStateProvider>');
  return ctx;
}