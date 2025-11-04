import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

function App() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Meddle - 日本語縦書きエディタ</h1>
      <p>開発環境が起動しました。Phase 2の実装を開始できます。</p>
      <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#666' }}>
        <p>Electron: {(window as any).electronAPI?.versions?.electron}</p>
        <p>Node: {(window as any).electronAPI?.versions?.node}</p>
        <p>Chrome: {(window as any).electronAPI?.versions?.chrome}</p>
        <p>Platform: {(window as any).electronAPI?.platform}</p>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
