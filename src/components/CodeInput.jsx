import { useState } from 'react';

export default function CodeInput({ label, value, onChange, placeholder }) {
  const [fileError, setFileError] = useState('');

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.v') && !lower.endsWith('.sv')) {
      setFileError('Unsupported file type. Please upload a .v or .sv file.');
      e.target.value = '';
      return;
    }

    setFileError('');
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result || ''));
    reader.onerror = () => setFileError('Failed to read file.');
    reader.readAsText(file);
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <label style={{ fontWeight: 600 }}>{label}</label>
        <input type="file" accept=".v,.sv" onChange={handleFile} />
      </div>
      {fileError && (
        <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 6 }}>{fileError}</div>
      )}
      <textarea
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ width: '100%', fontFamily: 'monospace', padding: 8, boxSizing: 'border-box' }}
      />
    </div>
  );
}
