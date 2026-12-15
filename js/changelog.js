import './cache-version.js';

function showWhatsNewModal() {
  if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) reg.unregister();
    });
  }

  const currentVersion = globalThis.SMARTTRUFFLE_CACHE_VERSION;
  const lastSeenVersion = localStorage.getItem('smarttruffle_last_seen_version');

  if (!currentVersion || lastSeenVersion === currentVersion) return;

  const releaseNotes = (Array.isArray(globalThis.SMARTTRUFFLE_RELEASE_NOTES) && globalThis.SMARTTRUFFLE_RELEASE_NOTES.length > 0)
    ? globalThis.SMARTTRUFFLE_RELEASE_NOTES
    : ['⚡ Miglioramenti generali e ottimizzazione delle prestazioni'];

  const overlay = document.createElement('div');
  overlay.id = 'whats-new-modal';
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.65); display: flex; align-items: center; justify-content: center; z-index: 999999; padding: 20px; backdrop-filter: blur(2px);';

  const notesHtml = releaseNotes.map((note) => `<li style="margin-bottom: 8px;">${note}</li>`).join('');

  overlay.innerHTML = `
    <div style="background: #ffffff; color: #1e293b; border-radius: 16px; max-width: 380px; width: 100%; padding: 22px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3); font-family: system-ui, -apple-system, sans-serif;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700;">✨ Novità dell'App</h3>
        <span style="background: #e2e8f0; color: #334155; padding: 3px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 600;">v${currentVersion}</span>
      </div>
      <p style="margin: 0 0 12px 0; font-size: 0.92rem; color: #64748b;">Ecco i miglioramenti inclusi in questo aggiornamento:</p>
      <ul style="margin: 0 0 20px 0; padding-left: 20px; font-size: 0.95rem; line-height: 1.45;">
        ${notesHtml}
      </ul>
      <button id="whats-new-close-btn" style="width: 100%; background: #16a34a; color: #ffffff; border: none; border-radius: 10px; padding: 12px; font-size: 1rem; font-weight: 600; cursor: pointer;">Ho capito</button>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeBtn = document.getElementById('whats-new-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      localStorage.setItem('smarttruffle_last_seen_version', currentVersion);
      overlay.remove();
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', showWhatsNewModal);
} else {
  showWhatsNewModal();
}
