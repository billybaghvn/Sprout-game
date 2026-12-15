import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {Capacitor} from '@capacitor/core';

if (typeof window !== 'undefined') {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    // On Capacitor native: unregister all Service Workers and clear CacheStorage
    // to ensure fresh code loads after APK update, while preserving localStorage.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        let hadControllingSW = false;
        regs.forEach((reg) => {
          if (reg.active) hadControllingSW = true;
          reg.unregister().catch(() => {});
        });
        if (hadControllingSW) {
          // Reload once after unregistration to load fresh assets
          const reloaded = sessionStorage.getItem('sw_reload_v1');
          if (!reloaded) {
            sessionStorage.setItem('sw_reload_v1', '1');
            window.location.reload();
          }
        }
      });
    }
    // Clear all CacheStorage entries
    if ('caches' in window) {
      caches.keys().then((keys) => {
        keys.forEach((key) => caches.delete(key));
      });
    }
  } else if ('serviceWorker' in navigator) {
    // Web/PWA: register SW normally
    registerSW({immediate: true});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
