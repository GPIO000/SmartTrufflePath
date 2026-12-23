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

    /* 3. Pillole telemetria (Zoom, Quota, Meteo) e pulsanti Parchi / Confini */
    .telemetry-pill,
    .map-pill,
    .info-pill,
    #zoom-indicator,
    #altitude-indicator,
    #weather-indicator,
    #btn-toggle-parchi,
    #btn-toggle-confini,
    .map-overlay-btn {
      background: rgba(26, 36, 27, 0.92) !important;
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

    /* 5. Dock inferiore con i 6 pulsanti di azione */
    .bottom-dock,
    #bottom-dock,
    .bottom-controls,
    .action-bar {
      gap: 6px !important;
      padding: 6px 8px !important;
    }

    .bottom-dock button,
    #bottom-dock button,
    .bottom-controls button,
    .action-bar button {
      background: linear-gradient(180deg, #2c3a2d 0%, #222e23 100%) !important;
      border: 1px solid #344636 !important;
      border-radius: 14px !important;
      color: #e8ede8 !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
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

    .bottom-dock button:active,
    #bottom-dock button:active,
    .bottom-controls button:active,
    .action-bar button:active {
      background: #5c7c54 !important;
      border-color: #e6b83a !important;
      color: #ffffff !important;
    }

    /* Tasto Centra GPS con accento oro/ambra */
    .bottom-dock button.map-btn-centra,
    #bottom-dock button.map-btn-centra,
    .bottom-controls button.map-btn-centra,
    .action-bar button.map-btn-centra {
      border-color: rgba(230, 184, 58, 0.5) !important;
    }

    /* Tasto SOS rosso emergenza coordinato al drawer */
    .bottom-dock button.map-btn-sos,
    #bottom-dock button.map-btn-sos,
    .bottom-controls button.map-btn-sos,
    .action-bar button.map-btn-sos {
      background: linear-gradient(180deg, rgba(187, 93, 80, 0.85), rgba(145, 58, 46, 0.9)) !important;
      border-color: rgba(239, 68, 68, 0.65) !important;
      color: #fecaca !important;
    }

    /* 6. Contenitore icona SVG vettoriale */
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
      margin-right: 5px;
      vertical-align: middle;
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
      width: 14px;
      height: 14px;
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

  function replaceLeadingEmojiWithSvg(el, iconKey, wrapperClass) {
    if (!el || el.dataset.mapSvgApplied === 'true') return;
    const cleanText = stripLeadingSymbols(el.textContent || '');
    if (!cleanText) return;

    const spanIcon = document.createElement('span');
    spanIcon.className = wrapperClass;
    spanIcon.setAttribute('aria-hidden', 'true');
    spanIcon.innerHTML = MAP_ICONS[iconKey] || '';

    const spanText = document.createElement('span');
    spanText.textContent = cleanText;

    el.textContent = '';
    el.appendChild(spanIcon);
    el.appendChild(spanText);
    el.dataset.mapSvgApplied = 'true';
  }

  function enhanceDockButtons() {
    const allButtons = Array.from(document.querySelectorAll('button'));
    allButtons.forEach((btn) => {
      if (btn.closest('#app-drawer') || btn.closest('.modal') || btn.dataset.mapSvgApplied === 'true') {
        return;
      }

      const rawText = (btn.textContent || '').trim();
      const lower = rawText.toLowerCase();

      if (lower.includes('centra')) {
        btn.classList.add('map-btn-centra');
        replaceLeadingEmojiWithSvg(btn, 'centra', 'map-svg-icon');
      } else if (lower.includes('segna auto')) {
        replaceLeadingEmojiWithSvg(btn, 'auto', 'map-svg-icon');
      } else if (lower.includes('segna punto')) {
        replaceLeadingEmojiWithSvg(btn, 'punto', 'map-svg-icon');
      } else if (lower === 'elenco' || lower.endsWith('elenco')) {
        replaceLeadingEmojiWithSvg(btn, 'elenco', 'map-svg-icon');
      } else if (lower === 'sos' || lower.endsWith('sos')) {
        btn.classList.add('map-btn-sos');
        replaceLeadingEmojiWithSvg(btn, 'sos', 'map-svg-icon');
      } else if (lower.includes('importa')) {
        replaceLeadingEmojiWithSvg(btn, 'importa', 'map-svg-icon');
      } else if (lower.includes('parchi:')) {
        replaceLeadingEmojiWithSvg(btn, 'parchi', 'map-pill-svg');
      } else if (lower.includes('confini:')) {
        replaceLeadingEmojiWithSvg(btn, 'confini', 'map-pill-svg');
      }
    });
  }

  function enhanceTelemetryPills() {
    const candidates = Array.from(document.querySelectorAll('div, span'));
    candidates.forEach((el) => {
      if (el.children.length > 1 || el.closest('#app-drawer') || el.dataset.mapSvgApplied === 'true') {
        return;
      }
      const text = (el.textContent || '').trim();
      if (text.startsWith('🧭') && text.toLowerCase().includes('seleziona una destinazione')) {
        replaceLeadingEmojiWithSvg(el, 'compass', 'map-pill-svg');
      } else if (text.startsWith('⛰') && text.toLowerCase().includes('quota:')) {
        replaceLeadingEmojiWithSvg(el, 'quota', 'map-pill-svg');
      } else if ((text.startsWith('☀') || text.startsWith('⛅') || text.startsWith('🌧') || text.startsWith('☁')) && text.toLowerCase().includes('meteo')) {
        replaceLeadingEmojiWithSvg(el, 'meteo', 'map-pill-svg');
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
    injectStyles();
    enhanceDockButtons();
    enhanceTelemetryPills();
    styleLeafletControls();
  }

  function init() {
    runEnhancements();
    setTimeout(runEnhancements, 250);
    setTimeout(runEnhancements, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
