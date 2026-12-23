(function () {
  'use strict';

  const STYLE_ID = 'smarttruffle-map-ui-enhance-style';

  const MAP_UI_CSS = `
    /* 1. Barra superiore GPS */
    header,
    .top-bar,
    #top-bar {
      background: linear-gradient(180deg, #1a241b 0%, #141c15 100%) !important;
      border-bottom: 1px solid #344636 !important;
    }

    /* 2. Banner Navigazione / Destinazione */
    #nav-banner,
    .nav-banner,
    .destination-banner,
    #destination-banner {
      background: rgba(26, 36, 27, 0.92) !important;
      border: 1px solid #344636 !important;
      border-radius: 14px !important;
      color: #e8ede8 !important;
      backdrop-filter: blur(8px) !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28) !important;
    }

    /* 3. Pillole telemetria e pulsanti Parchi / Confini */
    button.map-overlay-btn-styled,
    div.map-telemetry-pill-styled,
    span.map-telemetry-pill-styled {
      background: rgba(26, 36, 27, 0.92) !important;
      background-image: none !important;
      border: 1px solid #344636 !important;
      border-radius: 12px !important;
      color: #e8ede8 !important;
      backdrop-filter: blur(8px) !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.24) !important;
    }

    /* 4. Controlli Leaflet (Zoom +/- e Selettore Layer) */
    .leaflet-control-zoom,
    .leaflet-control-layers {
      background: rgba(26, 36, 27, 0.94) !important;
      border: 1px solid #344636 !important;
      border-radius: 12px !important;
      overflow: hidden !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28) !important;
    }

    .leaflet-control-zoom a,
    .leaflet-control-layers-toggle {
      background-color: transparent !important;
      color: #e6b83a !important;
      border-bottom-color: #344636 !important;
    }

    .leaflet-control-zoom a:hover,
    .leaflet-control-zoom a:active {
      background-color: #2c3a2d !important;
      color: #ffffff !important;
    }

    .leaflet-control-layers-expanded {
      background: #1a241b !important;
      color: #e8ede8 !important;
      border: 1px solid #344636 !important;
    }

    /* 5. Dock inferiore: stile ad alta specificità per sovrascrivere colori primari/success/danger */
    body button.map-dock-btn-styled,
    body .bottom-dock button.map-dock-btn-styled,
    body #bottom-dock button.map-dock-btn-styled,
    body .bottom-controls button.map-dock-btn-styled,
    body .action-bar button.map-dock-btn-styled {
      background: linear-gradient(180deg, #1f2b20 0%, #161f17 100%) !important;
      background-color: #1a241b !important;
      border: 1px solid #344636 !important;
      border-radius: 14px !important;
      color: #e8ede8 !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.36) !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 4px !important;
      padding: 8px 4px !important;
      font-size: 0.72rem !important;
      font-weight: 600 !important;
      line-height: 1.15 !important;
    }

    body button.map-dock-btn-styled:active {
      background: #2c3a2d !important;
      border-color: #e6b83a !important;
      color: #ffffff !important;
    }

    /* Accento oro/ambra per Centra GPS */
    body button.map-dock-btn-styled.map-btn-centra {
      border-color: rgba(230, 184, 58, 0.55) !important;
    }

    /* Rosso rubino coordinato per SOS */
    body button.map-dock-btn-styled.map-btn-sos {
      background: linear-gradient(180deg, rgba(165, 68, 56, 0.92) 0%, rgba(120, 44, 36, 0.95) 100%) !important;
      background-color: #8c382e !important;
      border-color: rgba(239, 68, 68, 0.65) !important;
      color: #fecaca !important;
    }

    /* 6. Contenitore icone SVG vettoriali */
    .map-svg-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #e6b83a;
      flex-shrink: 0;
    }

    .map-btn-sos .map-svg-icon {
      color: #fecaca;
    }

    .map-pill-svg {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #e6b83a;
      margin-right: 6px;
      vertical-align: middle;
      flex-shrink: 0;
    }

    .map-svg-icon svg {
      width: 20px;
      height: 20px;
      stroke: currentColor;
      fill: none;
      stroke-width: 1.9;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .map-pill-svg svg {
      width: 15px;
      height: 15px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `;

  const MAP_ICONS = {
    centra: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/></svg>',
    auto: '<svg viewBox="0 0 24 24"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    punto: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    elenco: '<svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>',
    sos: '<svg viewBox="0 0 24 24"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    importa: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    parchi: '<svg viewBox="0 0 24 24"><path d="M12 3L5 12h4l-3 6h12l-3-6h4L12 3z"/><line x1="12" y1="18" x2="12" y2="22"/></svg>',
    confini: '<svg viewBox="0 0 24 24"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    compass: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    quota: '<svg viewBox="0 0 24 24"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
    meteo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
  };

  let isUpdatingDom = false;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = MAP_UI_CSS;
    document.head.appendChild(style);
  }

  function stripLeadingSymbols(text) {
    return text.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
  }

  function syncElementIconAndText(el, iconKey, wrapperClass, extraClass) {
    if (!el) return;
    if (extraClass) {
      el.classList.add(extraClass);
    }

    const rawText = el.textContent || '';
    const cleanText = stripLeadingSymbols(rawText);
    if (!cleanText) return;

    const existingIcon = el.querySelector('.' + wrapperClass);
    const existingText = el.querySelector('.map-clean-text');

    if (existingIcon && existingText) {
      if (existingText.textContent !== cleanText) {
        existingText.textContent = cleanText;
      }
      return;
    }

    const spanIcon = document.createElement('span');
    spanIcon.className = wrapperClass;
    spanIcon.setAttribute('aria-hidden', 'true');
    spanIcon.innerHTML = MAP_ICONS[iconKey] || '';

    const spanText = document.createElement('span');
    spanText.className = 'map-clean-text';
    spanText.textContent = cleanText;

    el.textContent = '';
    el.appendChild(spanIcon);
    el.appendChild(spanText);
  }

  function enhanceDockAndOverlayButtons() {
    const allButtons = Array.from(document.querySelectorAll('button'));
    allButtons.forEach((btn) => {
      if (btn.closest('#app-drawer') || btn.closest('.modal')) {
        return;
      }

      const lower = (btn.textContent || '').trim().toLowerCase();

      if (lower.includes('centra')) {
        btn.classList.add('map-btn-centra');
        syncElementIconAndText(btn, 'centra', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower.includes('segna auto')) {
        syncElementIconAndText(btn, 'auto', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower.includes('segna punto')) {
        syncElementIconAndText(btn, 'punto', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower === 'elenco' || lower.endsWith('elenco')) {
        syncElementIconAndText(btn, 'elenco', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower === 'sos' || lower.endsWith('sos')) {
        btn.classList.add('map-btn-sos');
        syncElementIconAndText(btn, 'sos', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower.includes('importa')) {
        syncElementIconAndText(btn, 'importa', 'map-svg-icon', 'map-dock-btn-styled');
      } else if (lower.includes('parchi:')) {
        syncElementIconAndText(btn, 'parchi', 'map-pill-svg', 'map-overlay-btn-styled');
      } else if (lower.includes('confini:')) {
        syncElementIconAndText(btn, 'confini', 'map-pill-svg', 'map-overlay-btn-styled');
      }
    });
  }

  function enhanceTelemetryPills() {
    const candidates = Array.from(document.querySelectorAll('div, span, p'));
    candidates.forEach((el) => {
      if (el.closest('#app-drawer') || el.closest('.modal') || el.closest('button')) {
        return;
      }

      const text = (el.textContent || '').trim();
      const lower = text.toLowerCase();

      if (lower.includes('seleziona una destinazione') && el.children.length <= 2) {
        syncElementIconAndText(el, 'compass', 'map-pill-svg', 'map-telemetry-pill-styled');
      } else if (lower.startsWith('⛰') || (lower.includes('quota:') && text.length < 30 && el.children.length <= 2)) {
        syncElementIconAndText(el, 'quota', 'map-pill-svg', 'map-telemetry-pill-styled');
      } else if (lower.includes('meteo') && text.length < 35 && el.children.length <= 3) {
        const badge = el.querySelector('.cache-badge, span:last-child');
        const hasExtraBadge = badge && badge.textContent && badge.textContent.toLowerCase().includes('cache') && !badge.classList.contains('map-clean-text');

        if (hasExtraBadge) {
          const badgeClone = badge.cloneNode(true);
          const textWithoutCache = stripLeadingSymbols(text.replace(/cache/i, '').trim());
          el.classList.add('map-telemetry-pill-styled');

          const existingIcon = el.querySelector('.map-pill-svg');
          const existingText = el.querySelector('.map-clean-text');
          if (existingIcon && existingText) {
            if (existingText.textContent !== textWithoutCache) {
              existingText.textContent = textWithoutCache;
            }
          } else {
            const spanIcon = document.createElement('span');
            spanIcon.className = 'map-pill-svg';
            spanIcon.setAttribute('aria-hidden', 'true');
            spanIcon.innerHTML = MAP_ICONS.meteo;

            const spanText = document.createElement('span');
            spanText.className = 'map-clean-text';
            spanText.textContent = textWithoutCache + ' ';

            el.textContent = '';
            el.appendChild(spanIcon);
            el.appendChild(spanText);
            el.appendChild(badgeClone);
          }
        } else {
          syncElementIconAndText(el, 'meteo', 'map-pill-svg', 'map-telemetry-pill-styled');
        }
      }
    });
  }

  function styleLeafletControls() {
    const layersToggle = document.querySelector('.leaflet-control-layers-toggle');
    if (layersToggle && !layersToggle.dataset.mapSvgApplied) {
      layersToggle.style.backgroundImage = 'none';
      layersToggle.style.display = 'flex';
      layersToggle.style.alignItems = 'center';
      layersToggle.style.justifyContent = 'center';
      layersToggle.style.color = '#e6b83a';
      layersToggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
      layersToggle.dataset.mapSvgApplied = 'true';
    }
  }

  function runEnhancements() {
    if (isUpdatingDom) return;
    isUpdatingDom = true;
    try {
      injectStyles();
      enhanceDockAndOverlayButtons();
      enhanceTelemetryPills();
      styleLeafletControls();
    } finally {
      isUpdatingDom = false;
    }
  }

  function init() {
    runEnhancements();

    const observer = new MutationObserver(() => {
      if (!isUpdatingDom) {
        runEnhancements();
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
