import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/forum/latin-400.css';
import '@fontsource-variable/commissioner/flar.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/store.css';
import App from './App';

async function boot() {
  if (import.meta.env.VITE_DEMO) (await import('./demo/adapter')).install();
  ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
}
boot();
