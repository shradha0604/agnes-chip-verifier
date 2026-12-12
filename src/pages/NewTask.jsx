import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../state/appState.jsx';
import CodeInput from '../components/CodeInput.jsx';

export default function NewTask() {
  const { task, updateTask, resetGeneration } = useAppState();
  const navigate = useNavigate();

  const [spec, setSpec] = useState(task.spec || '');
  const [referenceRtl, setReferenceRtl] = useState(task.referenceRtl || '');
  const [buggyRtl, setBuggyRtl] = useState(task.buggyRtl || '');
  const [simulator, setSimulator] = useState(task.simulator || 'icarus');

  function handleSubmit(e) {
    e.preventDefault();
    if (!spec.trim()) return;
    updateTask({ spec, referenceRtl, buggyRtl, simulator });
    resetGeneration();
    navigate('/generate');
  }

  return (
    <div style={{ maxWidth: 820, margin: '24px auto', padding: '0 16px' }}>
      <h1>New Verification Task</h1>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <label htmlFor="spec-input" style={{ fontWeight: 600 }}>
              Hardware Specification (required)
            </label>
            <span style={{ fontSize: 12, color: '#666' }}>{spec.length} chars</span>
          </div>
          <textarea
            id="spec-input"
            rows={5}
            required
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
            placeholder="Describe the module, ports, reset behavior, and verification requirements..."
            style={{ width: '100%', padding: 8, boxSizing: 'border-box' }}
          />
        </div>

        <CodeInput
          label="Reference RTL (optional)"
          value={referenceRtl}
          onChange={setReferenceRtl}
          placeholder="Paste reference Verilog/SystemVerilog or upload .v/.sv"
        />

        <CodeInput
          label="Buggy RTL (optional)"
          value={buggyRtl}
          onChange={setBuggyRtl}
          placeholder="Paste buggy Verilog/SystemVerilog or upload .v/.sv"
        />

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Simulator</div>
          <label style={{ marginRight: 16 }}>
            <input
              type="radio"
              name="simulator"
              value="icarus"
              checked={simulator === 'icarus'}
              onChange={() => setSimulator('icarus')}
            />{' '}
            Icarus Verilog
          </label>
          <label>
            <input
              type="radio"
              name="simulator"
              value="verilator"
              checked={simulator === 'verilator'}
              onChange={() => setSimulator('verilator')}
            />{' '}
            Verilator
          </label>
        </div>

        <button type="submit" disabled={!spec.trim()}>
          Generate
        </button>
      </form>
    </div>
  );
}
