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
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); display: flex; align-items: center; justify-content: center; z-index: 999999; padding: 20px; backdrop-filter: blur(2px);';

  const notesHtml = releaseNotes.map((note) => `<li style="margin-bottom: 8px; color: #e8ede8;">${note}</li>`).join('');

  overlay.innerHTML = `
    <div style="background: #1a241b; color: #e8ede8; border: 1px solid #344636; border-radius: 16px; max-width: 380px; width: 100%; padding: 22px; box-shadow: 0 14px 35px rgba(0, 0, 0, 0.65); font-family: system-ui, -apple-system, sans-serif;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; gap: 10px;">
        <h3 style="margin: 0; font-size: 1.25rem; font-weight: 800; color: #e6b83a;">✨ Novità dell'App</h3>
        <span style="background: #2c3a2d; color: #e8ede8; border: 1px solid #435645; padding: 3px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; white-space: nowrap;">v${currentVersion}</span>
      </div>
      <p style="margin: 0 0 12px 0; font-size: 0.92rem; color: #9cb39e;">Ecco i miglioramenti inclusi in questo aggiornamento:</p>
      <ul style="margin: 0 0 20px 0; padding-left: 20px; font-size: 0.95rem; line-height: 1.45; color: #e8ede8;">
        ${notesHtml}
      </ul>
      <button id="whats-new-close-btn" style="width: 100%; background: #5c7c54; color: #ffffff; border: none; border-radius: 10px; padding: 13px; font-size: 1rem; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);">Ho capito</button>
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
