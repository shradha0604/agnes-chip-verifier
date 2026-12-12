// Person 2: runs a testbench against RTL with Icarus Verilog.
// Verdicts: pass | fail | compile_error | timeout | no_verdict | tool_missing
import { execFile } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const run = (cmd, args, cwd, timeoutMs) =>
  new Promise((resolve) => {
    execFile(cmd, args, { cwd, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({
        code: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        missing: err?.code === 'ENOENT',
        timedOut: Boolean(err?.killed),
        out: `${stdout || ''}${stderr || ''}`.trim(),
      });
    });
  });

export async function runSimulation({ rtl, testbench, simulator = 'icarus', timeoutMs = 20000 }) {
  if (simulator !== 'icarus') {
    return { verdict: 'tool_missing', log: `Simulator '${simulator}' is not implemented yet. Use Icarus Verilog.`, seconds: 0 };
  }
  const dir = await mkdtemp(path.join(tmpdir(), 'veriloop-'));
  const t0 = Date.now();
  const secs = () => Math.round((Date.now() - t0) / 10) / 100;
  try {
    await writeFile(path.join(dir, 'dut.v'), rtl);
    await writeFile(path.join(dir, 'tb.v'), testbench);
    const c = await run('iverilog', ['-g2012', '-o', 'sim.out', 'tb.v', 'dut.v'], dir, timeoutMs);
    if (c.missing) return { verdict: 'tool_missing', log: 'iverilog not found. Install Icarus Verilog and add it to PATH.', seconds: 0 };
    if (c.timedOut) return { verdict: 'timeout', log: `Compile exceeded ${timeoutMs / 1000}s.`, seconds: secs() };
    if (c.code !== 0) return { verdict: 'compile_error', log: c.out, seconds: secs() };
    const r = await run('vvp', ['sim.out'], dir, timeoutMs);
    if (r.missing) return { verdict: 'tool_missing', log: 'vvp not found. Install Icarus Verilog and add it to PATH.', seconds: 0 };
    if (r.timedOut) return { verdict: 'timeout', log: `Simulation exceeded ${timeoutMs / 1000}s (possible infinite loop).`, seconds: secs() };
    let verdict = 'no_verdict';
    if (r.out.includes('TB_FAIL')) verdict = 'fail';
    else if (r.out.includes('TB_PASS')) verdict = 'pass';
    return { verdict, log: r.out, seconds: secs() };
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

// Text to send back to Agnes (via /api/generate) when the testbench is not good enough yet.
export function buildFeedback(clean, buggy) {
  if (clean.verdict === 'compile_error')
    return `The testbench does not compile. Compiler output:\n${clean.log}`;
  if (['timeout', 'no_verdict', 'tool_missing'].includes(clean.verdict))
    return `Simulation on the correct design ended with '${clean.verdict}'. Log:\n${clean.log}\nMake sure it prints TB_PASS or TB_FAIL and calls $finish.`;
  if (clean.verdict === 'fail')
    return `The testbench FAILS on the correct design, so some expected values or timing are wrong. A common cause is comparing outputs at the same instant as the clock edge, before the design has updated (a race): if the errors show the actual value always one step behind the expected value, sample outputs a short time (for example #1) after posedge clk, or at negedge, and drive inputs away from the clock edge. Log:\n${clean.log}`;
  if (buggy.verdict === 'pass')
    return 'The testbench also PASSES on a design with a hidden bug, so it misses a behaviour from the spec. Add checks for every rule in the spec, especially edge cases (wrap-around, hold, reset).';
  if (buggy.verdict !== 'fail')
    return `Simulation on the buggy design ended with '${buggy.verdict}'. Log:\n${buggy.log}`;
  return '';
}

// Verified only if the testbench PASSES the clean RTL and genuinely FAILS the buggy RTL
// (a compile error on the buggy design does not count as catching the bug).
export async function verifyTestbench({ referenceRtl, buggyRtl, testbench, simulator }) {
  const clean = await runSimulation({ rtl: referenceRtl, testbench, simulator });
  const buggy = await runSimulation({ rtl: buggyRtl, testbench, simulator });
  const cleanPass = clean.verdict === 'pass';
  const buggyFail = buggy.verdict === 'fail';
  const verified = cleanPass && buggyFail;
  return { clean, buggy, cleanPass, buggyFail, verified, feedback: verified ? '' : buildFeedback(clean, buggy) };
}
