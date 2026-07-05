import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// --- Global Fetch Interceptor to synchronize selected Role to the Server ---
try {
  const originalFetch = window.fetch;
  if (originalFetch) {
    Object.defineProperty(window, 'fetch', {
      value: function (input: RequestInfo | URL, init?: RequestInit) {
        const currentRole = localStorage.getItem('userRole') || 'Admin';
        const currentUserId = localStorage.getItem('userId') || 'USR-ADMIN';
        
        const modifiedInit = { ...(init || {}) };
        const headers = new Headers(modifiedInit.headers || {});
        
        if (!headers.has('X-User-Role')) {
          headers.set('X-User-Role', currentRole);
        }
        if (!headers.has('X-User-Id')) {
          headers.set('X-User-Id', currentUserId);
        }
        
        modifiedInit.headers = headers;
        return originalFetch(input, modifiedInit);
      },
      writable: true,
      configurable: true,
      enumerable: true
    });
  }
} catch (e) {
  console.warn("Could not redefine window.fetch with Object.defineProperty, trying fallback:", e);
  try {
    const originalFetch = window.fetch;
    (window as any).fetch = function (input: RequestInfo | URL, init?: RequestInit) {
      const currentRole = localStorage.getItem('userRole') || 'Admin';
      const currentUserId = localStorage.getItem('userId') || 'USR-ADMIN';
      
      const modifiedInit = { ...(init || {}) };
      const headers = new Headers(modifiedInit.headers || {});
      
      if (!headers.has('X-User-Role')) {
        headers.set('X-User-Role', currentRole);
      }
      if (!headers.has('X-User-Id')) {
        headers.set('X-User-Id', currentUserId);
      }
      
      modifiedInit.headers = headers;
      return originalFetch(input, modifiedInit);
    };
  } catch (err) {
    console.error("Unable to override window.fetch on this platform. Network requests will proceed without role headers.", err);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
