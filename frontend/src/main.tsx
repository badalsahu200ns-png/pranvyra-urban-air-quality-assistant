import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Google Maps Platform Tier 1 quota-defense & auth-failure hooks
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  window.dispatchEvent(
    new CustomEvent('gmp-auth-error', {
      detail: {
        reason: 'invalid_key',
        message:
          'Google Maps JavaScript API rejected the configured API key (gm_authFailure). Verify VITE_GOOGLE_MAPS_API_KEY and API restrictions.',
      },
    })
  );
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
  if (
    msg.includes('InvalidKeyMapError') ||
    msg.includes('ApiNotActivatedMapError') ||
    msg.includes('RefererNotAllowedMapError') ||
    msg.includes('MissingKeyMapError')
  ) {
    window.dispatchEvent(
      new CustomEvent('gmp-auth-error', {
        detail: {
          reason: msg.includes('MissingKeyMapError') ? 'missing_key' : 'invalid_key',
          message:
            'Google Maps rejected VITE_GOOGLE_MAPS_API_KEY (invalid key, inactive Maps JavaScript API, or disallowed referrer).',
        },
      })
    );
  }
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
