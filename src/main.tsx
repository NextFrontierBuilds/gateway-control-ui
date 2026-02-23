import { StrictMode, Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import AuthGate from './components/AuthGate.tsx'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: unknown) {
    console.error('[ErrorBoundary]', error, info);
  }
  render() {
    if (this.state.error) {
      if (import.meta.env.DEV) {
        return (
          <div style={{ padding: 40, color: '#ff4444', fontFamily: 'monospace', background: '#111', minHeight: '100vh' }}>
            <h1>Render Error</h1>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
            <pre style={{ whiteSpace: 'pre-wrap', color: '#888', fontSize: 12 }}>{this.state.error.stack}</pre>
          </div>
        );
      }
      return (
        <div style={{ padding: 40, color: '#ff4444', fontFamily: 'monospace', background: '#111', minHeight: '100vh' }}>
          <h1>Something went wrong</h1>
          <p style={{ color: '#aaa' }}>An unexpected error occurred.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: 16, padding: '8px 16px', background: '#333', color: '#fff', border: '1px solid #555', borderRadius: 4, cursor: 'pointer', fontFamily: 'monospace' }}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

if (import.meta.env.DEV) {
  console.log('[main] mounting React app...');
}

try {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <AuthGate>
          <App />
        </AuthGate>
      </ErrorBoundary>
    </StrictMode>,
  );
  if (import.meta.env.DEV) {
    console.log('[main] render called');
  }
} catch (e) {
  console.error('[main] top-level error:', e);
  if (import.meta.env.DEV) {
    document.getElementById('root')!.innerHTML = `<pre style="color:red;padding:40px">${e}</pre>`;
  } else {
    document.getElementById('root')!.innerHTML = `<div style="padding:40px;color:#ff4444;font-family:monospace;background:#111;min-height:100vh"><h1>Something went wrong</h1><p style="color:#aaa">An unexpected error occurred.</p><button onclick="window.location.reload()" style="margin-top:16px;padding:8px 16px;background:#333;color:#fff;border:1px solid #555;border-radius:4px;cursor:pointer;font-family:monospace">Reload</button></div>`;
  }
}
