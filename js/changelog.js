import './cache-version.js';
function showWhatsNewModal() {
    const currentVersion = globalThis.SMARTTRUFFLE_CACHE_VERSION || '1.0.0';
    const lastSeenVersion = localStorage.getItem('smarttruffle_last_seen_version');

    // Se l'utente ha già visto la nota di questa versione, non mostrare nulla
    if (lastSeenVersion === currentVersion) return;

    // Modifica qui l'elenco dei miglioramenti prima di compilare una nuova release
    const releaseNotes = globalThis.SMARTTRUFFLE_RELEASE_NOTES || [
      '⚡ Miglioramenti generali e ottimizzazione delle prestazioni'
    ];
    

    // Crea la finestra modale "Novità"
    const overlay = document.createElement('div');
    overlay.id = 'whats-new-modal';
    overlay.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.65);
        display: flex; align-items: center; justify-content: center;
        z-index: 99999; padding: 20px; backdrop-filter: blur(3px);
    `;

    const notesHtml = releaseNotes.map(item => `<li style="margin-bottom: 10px; line-height: 1.4;">${item}</li>`).join('');

    overlay.innerHTML = `
        <div style="
            background: #ffffff; color: #1e293b; border-radius: 16px;
            max-width: 400px; width: 100%; padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3);
            font-family: system-ui, -apple-system, sans-serif;
        ">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                <h3 style="margin: 0; font-size: 1.25rem; color: #0f172a;">✨ Novità dell'App</h3>
                <span style="
                    background: #e2e8f0; color: #334155; font-size: 0.75rem;
                    font-weight: 700; padding: 4px 10px; border-radius: 999px;
                ">v${currentVersion}</span>
            </div>
            <p style="margin: 0 0 14px 0; font-size: 0.9rem; color: #64748b;">
                Ecco i miglioramenti inclusi in questo aggiornamento:
            </p>
            <ul style="padding-left: 18px; margin: 0 0 20px 0; font-size: 0.95rem; color: #334155;">
                ${notesHtml}
            </ul>
            <button id="btn-close-whats-new" style="
                width: 100%; padding: 12px; border: none; border-radius: 10px;
                background: #16a34a; color: #ffffff; font-size: 1rem;
                font-weight: 600; cursor: pointer;
            ">Ho capito</button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById('btn-close-whats-new').addEventListener('click', () => {
        localStorage.setItem('smarttruffle_last_seen_version', currentVersion);
        overlay.remove();
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', showWhatsNewModal);
} else {
  showWhatsNewModal();
}

