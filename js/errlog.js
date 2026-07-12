// KINCSJEL — client error capture (#92). Importing this module installs global
// handlers that record uncaught errors and promise rejections as activity
// events, so an admin can see client-side failures. Best-effort and silent —
// logging must never itself throw or spam.

import { logEvent } from './kincsjel.js';

let sent = 0;
const MAX = 8; // cap per page load so a render loop can't flood the log

function record(kind, message, extra) {
  if (sent >= MAX) return;
  sent++;
  try {
    logEvent('client_error', {
      detail: String(message || '').slice(0, 300),
      meta: { kind, page: location.pathname, ...extra },
    });
  } catch { /* never throw from the error handler */ }
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    record('error', e.message, { src: e.filename, line: e.lineno, col: e.colno });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    record('unhandledrejection', (r && (r.message || r)) || 'unknown');
  });
}
