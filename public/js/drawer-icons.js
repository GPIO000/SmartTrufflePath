(function () {
  'use strict';

  const STYLE_ID = 'smarttruffle-drawer-icons-style';

  const ICON_CSS = `
    #app-drawer .drawer-section-items > button .drawer-svg-icon,
    #app-drawer .drawer-version-footer button .drawer-svg-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      min-width: 28px;
      border-radius: 8px;
      background: rgba(230, 184, 58, 0.14);
      border: 1px solid rgba(230, 184, 58, 0.28);
      color: #e6b83a;
      flex-shrink: 0;
    }

    #app-drawer .drawer-section-items > button.drawer-btn-emergency .drawer-svg-icon {
      background: rgba(254, 202, 202, 0.16);
      border-color: rgba(254, 202, 202, 0.38);
      color: #fecaca;
    }

    #app-drawer .drawer-version-footer button .drawer-svg-icon {
      width: 22px;
      height: 22px;
      min-width: 22px;
      border-radius: 6px;
    }

    #app-drawer .drawer-svg-icon svg {
      width: 16px;
      height: 16px;
      stroke: currentColor;
      fill: none;
      stroke-width: 1.9;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    #app-drawer .drawer-version-footer button .drawer-svg-icon svg {
      width: 13px;
      height: 13px;
    }

    #app-drawer .drawer-btn-label {
      flex: 1;
      min-width: 0;
    }
  `;

  const ICONS = {
    calendario: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 15l2 2 4-4"/></svg>',
    registro_giornaliero: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><circle cx="12.5" cy="10" r="2.5"/><path d="M10 14.5c.8-.7 1.6-1 2.5-1s1.7.3 2.5 1"/></svg>',
    previsione_tartufi: '<svg viewBox="0 0 24 24"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="M12 13v4"/><path d="M9.5 15.5 12 13l2.5 2.5"/></svg>',
    dove_andare: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    archivio_luoghi: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    tesserino: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.7-1.4 1.8-2 3-2s2.3.6 3 2"/><line x1="14" y1="10" x2="19" y2="10"/><line x1="14" y1="14" x2="18" y2="14"/></svg>',
    pagopa: '<svg viewBox="0 0 24 24"><path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2-3-2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="14" y2="13"/></svg>',
    f24: '<svg viewBox="0 0 24 24"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><line x1="9" y1="11" x2="9" y2="17"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="15" y1="11" x2="15" y2="17"/></svg>',
    clienti: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3.5 3.5 0 0 1 0 6.75"/></svg>',
    emetti_ricevuta: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>',
    archivio_ricevute: '<svg viewBox="0 0 24 24"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',
    calendari_regionali: '<svg viewBox="0 0 24 24"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    altri_documenti: '<svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    spese: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    bilancio: '<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>',
    anagrafica_cani: '<svg viewBox="0 0 24 24"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>',
    libretto_sanitario: '<svg viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>',
    soccorso_vet: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
    assicurazioni: '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    emergency: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    offline_map: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    import_points: '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><polyline points="8 11 12 15 16 11"/><path d="M20 21H4"/></svg>',
    backup: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    privacy: '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    default_item: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9"/></svg>'
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = ICON_CSS;
    document.head.appendChild(style);
  }

  function stripLeadingEmoji(text) {
    return text.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
  }

  function resolveIconKey(btn) {
    const action = btn.getAttribute('data-action') || '';
    const rawArgs = btn.getAttribute('data-action-args') || '';
    const text = (btn.textContent || '').toLowerCase();

    if (rawArgs) {
      try {
        const parsed = JSON.parse(rawArgs);
        if (Array.isArray(parsed) && parsed[0]) {
          const mod = String(parsed[0]);
          if (ICONS[mod]) return mod;
          if (mod.includes('tesserino')) return 'tesserino';
          if (mod.includes('pagopa')) return 'pagopa';
          if (mod.includes('f24')) return 'f24';
          if (mod.includes('clienti')) return 'clienti';
          if (mod.includes('emetti') || mod.includes('nuova_ricevuta')) return 'emetti_ricevuta';
          if (mod.includes('archivio_ricevute')) return 'archivio_ricevute';
          if (mod.includes('calendari_regionali')) return 'calendari_regionali';
          if (mod.includes('altri_documenti')) return 'altri_documenti';
          if (mod.includes('spese')) return 'spese';
          if (mod.includes('bilancio') || mod.includes('contabilita')) return 'bilancio';
          if (mod.includes('anagrafica_cani') || mod.includes('cani')) return 'anagrafica_cani';
          if (mod.includes('libretto') || mod.includes('sanitar')) return 'libretto_sanitario';
          if (mod.includes('veterinar') || mod.includes('soccorso')) return 'soccorso_vet';
          if (mod.includes('assicurazion') || mod.includes('polizz')) return 'assicurazioni';
          if (mod.includes('emergency') || mod.includes('112')) return 'emergency';
          if (mod.includes('offline') || mod.includes('mappa')) return 'offline_map';
          if (mod.includes('import') || mod.includes('condivis')) return 'import_points';
          if (mod.includes('backup') || mod.includes('csv')) return 'backup';
          if (mod.includes('privacy')) return 'privacy';
        }
      } catch {
        // Fallback sul testo del pulsante
      }
    }

    if (action.includes('Offline') || text.includes('offline')) return 'offline_map';
    if (action.includes('Import') || text.includes('importa')) return 'import_points';
    if (action.includes('Backup') || text.includes('backup')) return 'backup';
    if (action.includes('Privacy') || text.includes('privacy')) return 'privacy';
    if (text.includes('specie tartufi')) return 'calendario';
    if (text.includes('registro ritrovamenti')) return 'registro_giornaliero';
    if (text.includes('previsione')) return 'previsione_tartufi';
    if (text.includes('dove andare')) return 'dove_andare';
    if (text.includes('luoghi di raccolta')) return 'archivio_luoghi';
    if (text.includes('tesserino')) return 'tesserino';
    if (text.includes('pagopa')) return 'pagopa';
    if (text.includes('f24')) return 'f24';
    if (text.includes('clienti')) return 'clienti';
    if (text.includes('emetti ricevuta')) return 'emetti_ricevuta';
    if (text.includes('archivio ricevute')) return 'archivio_ricevute';
    if (text.includes('calendari regionali')) return 'calendari_regionali';
    if (text.includes('altri documenti')) return 'altri_documenti';
    if (text.includes('spese')) return 'spese';
    if (text.includes('bilancio')) return 'bilancio';
    if (text.includes('anagrafica cani')) return 'anagrafica_cani';
    if (text.includes('libretti sanitari')) return 'libretto_sanitario';
    if (text.includes('soccorso veterinario')) return 'soccorso_vet';
    if (text.includes('polizze')) return 'assicurazioni';
    if (text.includes('112')) return 'emergency';

    return 'default_item';
  }

  function applyButtonVectorIcon(btn) {
    if (!btn || btn.dataset.svgIconApplied === 'true') return;
    if (btn.classList.contains('drawer-section-toggle')) return;

    const cleanLabel = stripLeadingEmoji(btn.textContent || '');
    if (!cleanLabel) return;

    const iconKey = resolveIconKey(btn);
    const svgMarkup = ICONS[iconKey] || ICONS.default_item;

    const iconBadge = document.createElement('span');
    iconBadge.className = 'drawer-svg-icon';
    iconBadge.setAttribute('aria-hidden', 'true');
    iconBadge.innerHTML = svgMarkup;

    const textSpan = document.createElement('span');
    textSpan.className = 'drawer-btn-label';
    textSpan.textContent = cleanLabel;

    btn.textContent = '';
    btn.appendChild(iconBadge);
    btn.appendChild(textSpan);
    btn.dataset.svgIconApplied = 'true';
  }

  function applyDrawerIcons() {
    const drawer = document.getElementById('app-drawer');
    if (!drawer) return;

    const buttons = drawer.querySelectorAll('.drawer-section-items > button, .drawer-version-footer button');
    buttons.forEach(applyButtonVectorIcon);
  }

  function init() {
    injectStyles();
    applyDrawerIcons();
    // Ripete brevemente dopo l'eventuale riorganizzazione di drawer-enhance.js
    setTimeout(applyDrawerIcons, 60);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
