export class MalformedOutput extends Error {
  constructor(message = 'Agnes response did not contain a Verilog testbench.') {
    super(message);
    this.name = 'MalformedOutput';
  }
}

export class AgnesApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AgnesApiError';
    this.status = status;
  }
}

/** Accept plain Verilog or a single fenced Verilog/testbench block. */
export function parseAgnesOutput(text) {
  if (typeof text !== 'string' || !text.trim()) throw new MalformedOutput();
  const fenced = text.match(/```(?:verilog|systemverilog|testbench)?\s*([\s\S]*?)```/i);
  const code = (fenced ? fenced[1] : text).trim();
  if (!/\bmodule\s+tb\b/i.test(code) || !/\$finish\b/i.test(code) || !/\bTB_(?:PASS|FAIL)\b/.test(code)) {
    throw new MalformedOutput('Agnes must return a Verilog testbench with module tb, TB_PASS/TB_FAIL output, and $finish.');
  }
  return code;
}

function buildProviderPayload(messages) {
  return { messages, temperature: 0.2 };
}

function buildMessages(spec, referenceRtl, buggyRtl, feedback, previousTestbench) {
  const system = [
    'You are an expert Verilog/SystemVerilog verification engineer.',
    'Generate ONLY a self-checking testbench. Do not generate or modify the DUT/RTL.',
    'The testbench top module must be named tb.',
    'Print exactly TB_PASS when all checks pass, or TB_FAIL when any check fails.',
    'Timing rules: drive inputs on negedge clk (or #1 after posedge) and compare DUT outputs only #1 after posedge clk (or at negedge), never at the same instant as the rising edge, to avoid race conditions. Model expected values from the spec and update them with the same one-cycle delay as the DUT.',
    'Call $finish. Return Verilog code only, with no explanation and no Markdown fences.'
  ].join(' ');

  const designContext = [
    `Hardware specification:\n${spec || '(not provided)'}`,
    `Reference RTL (the correct DUT to verify):\n${referenceRtl?.trim() || '(not provided)'}`,
  ].join('\n\n');

  const repairContext = feedback
    ? `\n\nPrevious testbench:\n${previousTestbench || '(none)'}\n\nSimulator feedback from the previous attempt:\n${feedback}\n\nRevise the testbench to address the feedback. Do not generate RTL.`
    : '\n\nCreate a comprehensive self-checking testbench for the reference RTL. Include meaningful normal, boundary, and defect-detecting cases where applicable.';

  return [
    { role: 'system', content: system },
    { role: 'user', content: designContext + repairContext }
  ];
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

/** Call the server-side Agnes proxy. API/network retries do not consume verification attempts. */
export async function generateTestbench({ spec, referenceRtl, buggyRtl, feedback = null, previousTestbench = '', signal = null }) {
  const payload = buildProviderPayload(buildMessages(spec, referenceRtl, buggyRtl, feedback, previousTestbench));
  const maxRetries = 2;

  for (let retry = 0; retry <= maxRetries; retry++) {
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort('timeout'), 60000);
    const onParentAbort = () => timeoutController.abort('parent');
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeoutId);
        throw new DOMException('Aborted', 'AbortError');
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: timeoutController.signal,
      });
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onParentAbort);

      if (res.status === 401 || res.status === 403) {
        throw new AgnesApiError('Invalid or missing Agnes API key (401/403). Check the server .env file.', res.status);
      }
      if ((res.status === 429 || res.status >= 500) && retry < maxRetries) {
        await sleep(1000 * (2 ** retry), signal);
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new AgnesApiError(data?.error || `Agnes request failed (${res.status})`, res.status);
      return parseAgnesOutput(data.text);
    } catch (err) {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onParentAbort);
      if (err?.name === 'AbortError') {
        if (timeoutController.signal.reason === 'timeout') throw new AgnesApiError('Agnes took too long. Please retry.', 408);
        throw err;
      }
      if (err instanceof MalformedOutput || err instanceof AgnesApiError) throw err;
      if (retry < maxRetries) {
        await sleep(1000 * (2 ** retry), signal);
        continue;
      }
      throw new AgnesApiError(err?.message || 'Network error reaching Agnes', 0);
    }
  }
}
