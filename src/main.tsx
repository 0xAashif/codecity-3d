import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register lightweight offline app-shell Service Worker ONLY in production builds
// so Vite dev previews never trap stale cached bundles.
if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failures in restricted browser frames
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
