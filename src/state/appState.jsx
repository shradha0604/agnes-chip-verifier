/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback } from 'react';

const initialTask = { spec: '', referenceRtl: '', buggyRtl: '', simulator: 'icarus' };

const initialSimulation = { status: 'idle', result: null, ranWith: '' };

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

// Person 2 (Screen 4): result of running the testbench on the clean and buggy RTL via POST /api/simulate
const initialSimulation = {
  status: 'idle', // idle | running | done | error
  result: null, // { clean, buggy, cleanPass, buggyFail, verified, feedback } from /api/simulate
  ranWith: '', // the testbench text that produced `result` (to detect stale results)
  error: null,
  ranAt: null,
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
<<<<<<< HEAD
  const resetGeneration = useCallback(() => setGeneration(initialGeneration), []);
  const updateSimulation = useCallback((patch) => setSimulation((x) => ({ ...x, ...patch })), []);
  const resetSimulation = useCallback(() => setSimulation(initialSimulation), []);
  const addRun = useCallback((run) => setRuns((r) => [run, ...r]), []);

  const value = {
    task, generation, simulation, runs,
    updateTask, updateGeneration, resetGeneration,
    updateSimulation, resetSimulation, addRun,
  };
=======
  const resetGeneration = useCallback(() => { setGeneration(initialGeneration); setSimulation(initialSimulation); }, []);
  const updateSimulation = useCallback((patch) => setSimulation((current) => ({ ...current, ...patch })), []);
  const addRun = useCallback((run) => setRuns((r) => [run, ...r]), []);

  const value = { task, generation, simulation, runs, updateTask, updateGeneration, updateSimulation, resetGeneration, addRun };
>>>>>>> origin/feat/p1-input-and-generate
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside <AppStateProvider>');
  return ctx;
}