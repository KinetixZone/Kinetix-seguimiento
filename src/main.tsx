import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// In development preview, purge any leftover dev Service Workers / caches that can block CSS loading
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  (async () => {
    let hadActiveSw = false;
    try {
      if ('serviceWorker' in navigator) {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (registrations.length > 0) {
          hadActiveSw = hadController || registrations.some((r) => Boolean(r.active || r.waiting || r.installing));
          await Promise.all(registrations.map((reg) => reg.unregister()));
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        if (keys.length > 0) {
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      }
      if (hadActiveSw && !sessionStorage.getItem('kinetix_dev_sw_cleaned')) {
        sessionStorage.setItem('kinetix_dev_sw_cleaned', '1');
        window.location.reload();
        return;
      }
    } catch {}
  })();
}

createRoot(document.getElementById('root')!).render(<App />);
