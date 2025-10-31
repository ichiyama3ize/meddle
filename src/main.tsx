import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'

function App() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Meddle - 日本語縦書きエディタ</h1>
      <p>開発環境が正常に起動しました。</p>
      <p>Phase 2: Foundational の実装準備が完了しています。</p>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
