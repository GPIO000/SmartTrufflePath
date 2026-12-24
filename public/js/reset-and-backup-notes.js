(function () {
  'use strict';

  const BACKUP_NOTE_ID = 'smarttruffle-backup-map-note';
  const RESET_SECTION_ID = 'smarttruffle-full-reset-section';
  const MODAL_ID = 'smarttruffle-timed-reset-modal';
  const COUNTDOWN_SECONDS = 5;

  let activeTimerId = null;
  let scheduled = false;

  function clearCountdown() {
    if (activeTimerId !== null) {
      clearInterval(activeTimerId);
      activeTimerId = null;
    }
  }

  function closeTimedModal() {
    clearCountdown();
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.remove();
  }

  async function executeCompleteDataWipe() {
    try {
      localStorage.clear();
    } catch {
      // ignora eventuali restrizioni storage
    }

    try {
      sessionStorage.clear();
    } catch {
      // ignora eventuali restrizioni sessionStorage
    }

    try {
      if (window.indexedDB && typeof window.indexedDB.databases === 'function') {
        const dbs = await window.indexedDB.databases();
        await Promise.all(
          (dbs || []).map((db) => {
            if (!db || !db.name) return Promise.resolve();
            return new Promise((resolve) => {
              const req = window.indexedDB.deleteDatabase(db.name);
              req.onsuccess = () => resolve();
              req.onerror = () => resolve();
              req.onblocked = () => resolve();
            });
          })
        );
      } else if (window.indexedDB) {
        ['SmartTruffleStorage', 'smarttruffle-db', 'truffle-storage'].forEach((name) => {
          try {
            window.indexedDB.deleteDatabase(name);
          } catch {
            // ignora
          }
        });
      }
    } catch {
      // ignora eventuali errori IndexedDB
    }

    try {
      if ('caches' in window && typeof caches.keys === 'function') {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
      }
    } catch {
      // ignora eventuali errori Cache API
    }

    window.location.reload();
  }

  function openTimedResetModal(step) {
    closeTimedModal();

    const isSecondStep = step === 2;
    let remaining = COUNTDOWN_SECONDS;

    const overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.style.cssText = [
      'position: fixed',
      'inset: 0',
      'background: rgba(0, 0, 0, 0.85)',
      'z-index: 100000',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 20px',
      'box-sizing: border-box',
      'backdrop-filter: blur(4px)'
    ].join(';');

    const titleText = isSecondStep
      ? 'Conferma Finale Irreversibile (2 / 2)'
      : 'Elimina Tutti i Dati Salvati (1 / 2)';

    const bodyHtml = isSecondStep
      ? '<p style="margin:0 0 10px 0; color:#fecaca; font-weight:600;">Stai per cancellare definitivamente l\'intero archivio dell\'applicazione.</p>' +
        '<p style="margin:0; color:#cbd5cb; font-size:0.84rem; line-height:1.45;">L\'operazione non può essere annullata. Assicurati di aver esportato un backup recente prima di proseguire.</p>'
      : '<p style="margin:0 0 10px 0; color:#e8ede8;">Questa azione eliminerà <strong>tutti i dati salvati</strong> sul dispositivo:</p>' +
        '<ul style="margin:0 0 10px 18px; padding:0; color:#cbd5cb; font-size:0.83rem; line-height:1.45;">' +
        '<li>Ricevute, anagrafiche clienti e documenti</li>' +
        '<li>Punti GPS, tartufaie e registro ritrovamenti</li>' +
        '<li>Libretti cani, polizze, spese e calendari</li>' +
        '<li>Cache e preferenze delle mappe offline</li>' +
        '</ul>' +
        '<p style="margin:0; color:#e6b83a; font-size:0.82rem;">Ti verrà chiesta una seconda conferma finale prima della cancellazione.</p>';

    const confirmBaseLabel = isSecondStep
      ? 'Sì, Elimina Tutto Definitivamente'
      : 'Continua verso la Conferma Finale';

    overlay.innerHTML = `
      <div style="background: linear-gradient(180deg, #1d281e 0%, #151e16 100%); border: 1.5px solid rgba(239, 68, 68, 0.55); border-radius: 18px; max-width: 440px; width: 100%; padding: 20px; box-shadow: 0 14px 34px rgba(0, 0, 0, 0.6); color: #e8ede8; font-family: inherit;">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
          <span style="display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:10px; background:rgba(239,68,68,0.16); border:1px solid rgba(239,68,68,0.45); color:#fca5a5; flex-shrink:0;">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </span>
          <h3 style="margin:0; font-size:1.02rem; color:#fca5a5;">${titleText}</h3>
        </div>
        <div style="font-size:0.86rem; line-height:1.45; margin-bottom:16px;">
          ${bodyHtml}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" id="st-reset-cancel-btn" style="flex:1 1 110px; min-height:40px; padding:9px 12px; border-radius:12px; background:#202a21; border:1px solid #344636; color:#cbd5cb; font-weight:600; font-size:0.84rem; cursor:pointer;">
            Annulla
          </button>
          <button type="button" id="st-reset-confirm-btn" disabled style="flex:2 1 190px; min-height:40px; padding:9px 12px; border-radius:12px; background:rgba(120, 44, 36, 0.45); border:1px solid rgba(239, 68, 68, 0.35); color:#fca5a5; font-weight:700; font-size:0.84rem; cursor:not-allowed; opacity:0.65; transition:all 0.2s ease;">
            ${confirmBaseLabel} (${remaining}s)
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const cancelBtn = document.getElementById('st-reset-cancel-btn');
    const confirmBtn = document.getElementById('st-reset-confirm-btn');

    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeTimedModal);
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeTimedModal();
    });

    activeTimerId = setInterval(() => {
      remaining -= 1;
      if (!confirmBtn) {
        clearCountdown();
        return;
      }
      if (remaining > 0) {
        confirmBtn.textContent = `${confirmBaseLabel} (${remaining}s)`;
      } else {
        clearCountdown();
        confirmBtn.disabled = false;
        confirmBtn.textContent = confirmBaseLabel;
        confirmBtn.style.background = 'linear-gradient(180deg, rgba(185, 56, 44, 0.95) 0%, rgba(135, 36, 28, 0.98) 100%)';
        confirmBtn.style.borderColor = 'rgba(248, 113, 113, 0.75)';
        confirmBtn.style.color = '#ffffff';
        confirmBtn.style.cursor = 'pointer';
        confirmBtn.style.opacity = '1';
      }
    }, 1000);

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (confirmBtn.disabled) return;
        if (!isSecondStep) {
          openTimedResetModal(2);
        } else {
          confirmBtn.disabled = true;
          confirmBtn.textContent = 'Eliminazione in corso...';
          void executeCompleteDataWipe();
        }
      });
    }
  }

  function injectBackupInfoAndResetControls() {
    scheduled = false;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'export') return;

    const moduleCard = activeView.querySelector('.module-card');
    if (!moduleCard) return;

    // 1. Nota informativa sul backup delle mappe offline
    if (!document.getElementById(BACKUP_NOTE_ID)) {
      const statusEl = document.getElementById('local-backup-status');
      const noteBox = document.createElement('div');
      noteBox.id = BACKUP_NOTE_ID;
      noteBox.style.cssText = [
        'background: rgba(230, 184, 58, 0.1)',
        'border: 1px solid rgba(230, 184, 58, 0.35)',
        'border-radius: 12px',
        'padding: 10px 12px',
        'margin: 10px 0 12px 0',
        'font-size: 0.8rem',
        'line-height: 1.4',
        'color: #e8ede8'
      ].join(';');
      noteBox.innerHTML =
        '<strong style="color:#e6b83a;">Nota sulle Mappe Offline:</strong> ' +
        'Il file di backup salva le tue preferenze (regioni selezionate e zoom massimo), ma <strong>non include le immagini delle mappe scaricate</strong> per mantenere il file leggero. ' +
        'Dopo un eventuale ripristino, l\'app riscaricherà automaticamente le mappe non appena sarà disponibile una connessione internet.';

      if (statusEl && statusEl.parentNode) {
        statusEl.insertAdjacentElement('afterend', noteBox);
      }
    }

    // 2. Sezione Reset Completo Dati con doppia conferma a tempo
    if (!document.getElementById(RESET_SECTION_ID)) {
      const resetWrapper = document.createElement('div');
      resetWrapper.id = RESET_SECTION_ID;
      resetWrapper.style.marginTop = '18px';
      resetWrapper.innerHTML = `
        <hr style="border-color:rgba(255,255,255,0.08); margin:18px 0;">
        <h3 style="margin:0 0 8px 0; font-size:0.95rem; color:#fca5a5;">Reset Completo Dati App</h3>
        <p style="font-size:0.82rem; color:#cbd5cb; margin:0 0 12px 0; line-height:1.4;">
          Elimina definitivamente tutti i dati salvati nell'app (ricevute, punti GPS, cani, spese, documenti, cache e preferenze) riportando l'app allo stato iniziale.
        </p>
        <button type="button" id="btn-trigger-full-data-reset" class="overlay-btn btn-danger" style="width:100%;">
          Elimina Tutti i Dati Salvati
        </button>
      `;

      moduleCard.appendChild(resetWrapper);

      const triggerBtn = document.getElementById('btn-trigger-full-data-reset');
      if (triggerBtn) {
        triggerBtn.addEventListener('click', () => {
          openTimedResetModal(1);
        });
      }
    }
  }

  function scheduleCheck() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(injectBackupInfoAndResetControls);
  }

  function init() {
    injectBackupInfoAndResetControls();

    const observer = new MutationObserver(() => {
      scheduleCheck();
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-active-module', 'style']
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
