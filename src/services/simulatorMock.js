export const USE_MOCK_SIM = true;

let mockCallCount = 0;

export function resetMockSim() {
  mockCallCount = 0;
}

/**
 * Run simulation (Person 2's interface).
 * Returns { compiled: boolean, passed: boolean, log: string }.
 */
export async function runSimulation(rtl, testbench, simulator) {
  if (!USE_MOCK_SIM) {
    const res = await fetch('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rtl, testbench, simulator }),
    });
    return res.json();
  }

  await new Promise((r) => setTimeout(r, 400));
  mockCallCount += 1;

  if (mockCallCount === 1) {
    return {
      compiled: true,
      passed: false,
      log: `[${simulator}] FAIL: Assertion failed at t=25ns: expected full=1, got full=0`,
    };
  }

  return {
    compiled: true,
    passed: true,
    log: `[${simulator}] PASS: All testbench assertions passed.`,
  };
}
