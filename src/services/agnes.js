export class MalformedOutput extends Error {
  constructor(message = 'Response missing ```verilog or ```testbench block') {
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

/**
 * Extract one ```verilog block and one ```testbench block from model text.
 */
export function parseAgnesOutput(text) {
  if (typeof text !== 'string') throw new MalformedOutput();
  const verilogMatch = text.match(/```verilog\s*([\s\S]*?)```/i);
  const tbMatch = text.match(/```testbench\s*([\s\S]*?)```/i);
  if (!verilogMatch || !tbMatch) {
    throw new MalformedOutput('Agnes output must contain both ```verilog and ```testbench blocks.');
  }
  return {
    rtl: verilogMatch[1].trim(),
    testbench: tbMatch[1].trim(),
  };
}

// Single adapter for OpenAI-style chat completions
function buildProviderPayload(messages) {
  return {
    messages,
    temperature: 0.2,
  };
}

function buildMessages(spec, feedback, previousCode, referenceRtl = '', buggyRtl = '') {
  const system =
    'You are an expert Verilog/SystemVerilog RTL and verification engineer. ' +
    'Output ONLY two fenced code blocks: one ```verilog block for the module and one ```testbench block for the self-checking testbench. ' +
    'Do not include any other text.';

  const suppliedDesigns = [
    referenceRtl?.trim()
      ? `Reference RTL (use this as the intended functional reference; preserve its behavior and interface):\n\`\`\`verilog\n${referenceRtl.trim()}\n\`\`\``
      : '',
    buggyRtl?.trim()
      ? `Buggy RTL (inspect this implementation for defects; do not reproduce its bugs):\n\`\`\`verilog\n${buggyRtl.trim()}\n\`\`\``
      : '',
  ].filter(Boolean).join('\n\n');

  if (!feedback) {
    return [
      { role: 'system', content: system },
      {
        role: 'user',
        content: `Specification:\n${spec}${suppliedDesigns ? `\n\n${suppliedDesigns}` : ''}\n\nGenerate a correct RTL implementation and a self-checking testbench for the specification.`,
      },
    ];
  }

  const prevRtl = previousCode?.rtl || '';
  const prevTb = previousCode?.testbench || '';
  return [
    { role: 'system', content: system },
    {
      role: 'user',
      content:
        `Original specification:\n${spec}\n\n` +
        (suppliedDesigns ? `${suppliedDesigns}\n\n` : '') +
        `Previous Verilog:\n\`\`\`verilog\n${prevRtl}\n\`\`\`\n\n` +
        `Previous Testbench:\n\`\`\`testbench\n${prevTb}\n\`\`\`\n\n` +
        `Simulator error log:\n${feedback}\n\n` +
        'Fix only what the errors point to. Output one ```verilog block and one ```testbench block.',
    },
  ];
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });
}

/**
 * Call POST /api/generate with 60s timeout and 429/5xx exponential backoff (max 2 retries).
 */
export async function generateRtl(spec, feedback = null, previousCode = null, signal = null, referenceRtl = '', buggyRtl = '') {
  const payload = buildProviderPayload(buildMessages(spec, feedback, previousCode, referenceRtl, buggyRtl));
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
        throw new AgnesApiError('Invalid or missing Agnes API key (401/403). Check server .env.', res.status);
      }

      if ((res.status === 429 || res.status >= 500) && retry < maxRetries) {
        await sleep(1000 * Math.pow(2, retry), signal);
        continue;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new AgnesApiError(data?.error || `Agnes request failed (${res.status})`, res.status);
      }

      return parseAgnesOutput(data.text);
    } catch (err) {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onParentAbort);

      if (err?.name === 'AbortError') {
        if (timeoutController.signal.reason === 'timeout') {
          throw new AgnesApiError('Agnes took too long, retry?', 408);
        }
        throw err;
      }
      if (err instanceof MalformedOutput || err instanceof AgnesApiError) {
        throw err;
      }
      if (retry < maxRetries) {
        await sleep(1000 * Math.pow(2, retry), signal);
        continue;
      }
      throw new AgnesApiError(err?.message || 'Network error reaching Agnes', 0);
    }
  }
}
