(function () {
  'use strict';

  const STYLE_ID = 'smarttruffle-map-ui-enhance-style';

  const MAP_UI_CSS = `
    /* 1. Barra superiore GPS e header moduli */
    header,
    .top-bar,
    #top-bar {
      background: linear-gradient(180deg, #1a241b 0%, #141c15 100%) !important;
      border-bottom: 1px solid #344636 !important;
    }

    /* Barra superiore moduli: Griglia 3 colonne per centrare perfettamente il tasto ? */
    .module-header-bar {
      display: grid !important;
      grid-template-columns: 1fr auto 1fr !important;
      align-items: center !important;
      gap: 8px !important;
      width: 100% !important;
      box-sizing: border-box !important;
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

    /* 3. Pillole telemetria e pulsanti Parchi / Confini (Stato OFF) */
    button.map-overlay-btn-styled,
    div.map-telemetry-pill-styled,
    span.map-telemetry-pill-styled {
      background: rgba(26, 36, 27, 0.92) !important;
      background-image: none !important;
      border: 1px solid #344636 !important;
      border-radius: 12px !important;
      color: #c8d2c8 !important;
      backdrop-filter: blur(8px) !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.24) !important;
      transition: all 0.2s ease !important;
    }

    /* Evidenziazione visibile a colpo d'occhio quando Parchi o Confini sono ON */
    html body button.map-overlay-btn-styled.map-overlay-btn-active,
    html body #btn-parchi.map-overlay-btn-active,
    html body #btn-confini.map-overlay-btn-active {
      background: linear-gradient(180deg, #4b6e42 0%, #375330 100%) !important;
      background-color: #42633a !important;
      border: 1.5px solid #e6b83a !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      box-shadow: 0 0 0 2px rgba(230, 184, 58, 0.32), 0 4px 14px rgba(0, 0, 0, 0.38) !important;
    }

    html body button.map-overlay-btn-styled.map-overlay-btn-active .map-pill-svg {
      color: #fef08a !important;
    }

    html body button.map-overlay-btn-styled.map-overlay-btn-active::after {
      content: '';
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: #fde047;
      box-shadow: 0 0 6px #fde047;
      margin-left: 7px;
      flex-shrink: 0;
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

    /* Popup Leaflet coordinati */
    .leaflet-popup-content-wrapper,
    .leaflet-popup-tip {
      background: #1a241b !important;
      color: #e8ede8 !important;
      border: 1px solid #344636 !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45) !important;
    }

    .leaflet-popup-close-button {
      color: #e6b83a !important;
    }

    /* 5. Dock inferiore coordinato */
    html body button.map-dock-btn-styled:not([hidden]):not([style*="display: none"]),
    html body .bottom-dock button.map-dock-btn-styled:not([hidden]),
    html body #bottom-dock button.map-dock-btn-styled:not([hidden]),
    html body .bottom-controls button.map-dock-btn-styled:not([hidden]),
    html body .action-bar button.map-dock-btn-styled:not([hidden]) {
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

    html body button.map-dock-btn-styled:active {
      background: #2c3a2d !important;
      border-color: #e6b83a !important;
      color: #ffffff !important;
    }

    html body button.map-dock-btn-styled.map-btn-centra {
      border-color: rgba(230, 184, 58, 0.55) !important;
    }

    html body button.map-dock-btn-styled.map-btn-pick-active {
      background: linear-gradient(180deg, #4b6e42 0%, #375330 100%) !important;
      border: 1.5px solid #e6b83a !important;
      color: #ffffff !important;
    }

    html body button.map-dock-btn-styled.map-btn-pick-active .map-svg-icon {
      color: #fef08a !important;
    }

    html body button.map-dock-btn-styled.map-btn-sos {
      background: linear-gradient(180deg, rgba(165, 68, 56, 0.92) 0%, rgba(120, 44, 36, 0.95) 100%) !important;
      background-color: #8c382e !important;
      border-color: rgba(239, 68, 68, 0.65) !important;
      color: #fecaca !important;
    }

    /* 6. Barra navigazione moduli secondari (<- Mappa | ? | <- Menu) */
    html body button.ui-nav-btn-styled:not([hidden]):not([style*="display: none"]),
    html body .module-nav-btn {
      position: static !important;
      transform: none !important;
      margin: 0 !important;
      background: #243025 !important;
      background-image: none !important;
      border: 1px solid #344636 !important;
      border-radius: 11px !important;
      color: #e6b83a !important;
      font-size: 0.84rem !important;
      font-weight: 600 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      padding: 7px 13px !important;
      white-space: nowrap !important;
      line-height: 1.2 !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22) !important;
    }

    html body .module-nav-btn-left {
      justify-self: start !important;
    }

    html body .module-nav-btn-right {
      justify-self: end !important;
    }

    /* Pulsante aiuto "?" perfettamente centrato nella colonna centrale */
    html body button.ui-help-btn-styled:not([hidden]):not([style*="display: none"]),
    html body .module-help-btn {
      position: static !important;
      transform: none !important;
      margin: 0 auto !important;
      justify-self: center !important;
      background: #243025 !important;
      background-image: none !important;
      border: 1.5px solid rgba(230, 184, 58, 0.55) !important;
      border-radius: 50% !important;
      width: 34px !important;
      height: 34px !important;
      min-width: 34px !important;
      max-width: 34px !important;
      min-height: 34px !important;
      max-height: 34px !important;
      padding: 0 !important;
      color: #e6b83a !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25) !important;
    }

    /* 7. Uniformazione globale delle CARD e PANNELLI in tutti i moduli */
    html body .ui-unified-card,
    html body .card,
    html body .module-card,
    html body .list-card,
    html body .item-card,
    html body .point-card,
    html body .punto-card,
    html body .record-card,
    html body .receipt-card,
    html body .dog-card,
    html body .expense-card,
    html body .client-card,
    html body .doc-card,
    html body .summary-card,
    html body .stat-card,
    html body .panel-card,
    html body .form-card,
    html body .info-box {
      background: linear-gradient(180deg, #1d281e 0%, #172018 100%) !important;
      border: 1px solid #344636 !important;
      border-radius: 16px !important;
      color: #e8ede8 !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25) !important;
    }

    html body .ui-unified-card h2,
    html body .ui-unified-card h3,
    html body .ui-unified-card h4,
    html body .card h3,
    html body .card h4,
    html body .point-card h3,
    html body .punto-card h3,
    html body .record-card h3,
    html body .receipt-card h3,
    html body .dog-card h3 {
      color: #e6b83a !important;
    }

    /* 8. Uniformazione Input, Select, Textarea e Modali */
    html body input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
    html body select,
    html body textarea {
      background-color: #141c15 !important;
      border: 1px solid #344636 !important;
      border-radius: 11px !important;
      color: #e8ede8 !important;
    }

    html body input:focus,
    html body select:focus,
    html body textarea:focus {
      border-color: #e6b83a !important;
      outline: none !important;
      box-shadow: 0 0 0 2px rgba(230, 184, 58, 0.22) !important;
    }

    html body .modal-content,
    html body .modal-box,
    html body .dialog-box,
    html body .popup-card,
    html body dialog#app-dialog {
      background: linear-gradient(180deg, #1d281e 0%, #161f17 100%) !important;
      border: 1px solid #344636 !important;
      border-radius: 18px !important;
      color: #e8ede8 !important;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.48) !important;
    }

    /* 9. Allineamento riga pulsanti (.btn-row e gruppi pulsanti nei moduli) */
    html body .btn-row {
      display: flex !important;
      align-items: center !important;
      justify-content: stretch !important;
      flex-wrap: wrap !important;
      gap: 8px !important;
    }

    html body .btn-row > button,
    html body .btn-row > label.overlay-btn {
      flex: 1 1 auto !important;
      min-height: 38px !important;
      margin: 0 !important;
    }

    /* Pulsanti azione nelle schede e in TUTTE le Modali */
    html body button.ui-action-btn-styled {
      background: linear-gradient(180deg, #283529 0%, #1f2a20 100%) !important;
      background-image: none !important;
      border: 1px solid #344636 !important;
      border-radius: 12px !important;
      color: #e8ede8 !important;
      font-weight: 600 !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      min-height: 38px !important;
      line-height: 1.2 !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.24) !important;
    }

    html body button.ui-action-btn-styled:not([hidden]):not([style*="display: none"]):not([style*="display:none"]):not(.hidden):not(.d-none) {
      display: inline-flex !important;
    }

    html body button.ui-action-btn-styled:active {
      background: #354636 !important;
      border-color: #e6b83a !important;
    }

    html body button.ui-action-btn-styled.ui-btn-primary-sage {
      background: linear-gradient(180deg, #5c7c54 0%, #4a6643 100%) !important;
      border-color: rgba(230, 184, 58, 0.45) !important;
      color: #ffffff !important;
    }

    html body button.ui-action-btn-styled.ui-btn-primary-sage .map-pill-svg {
      color: #fef08a !important;
    }

    html body button.ui-action-btn-styled.ui-btn-danger-ruby {
      background: linear-gradient(180deg, rgba(165, 68, 56, 0.88) 0%, rgba(120, 44, 36, 0.92) 100%) !important;
      border-color: rgba(239, 68, 68, 0.55) !important;
      color: #fecaca !important;
    }

    html body button.ui-action-btn-styled.ui-btn-danger-ruby .map-pill-svg {
      color: #fecaca !important;
    }

    html body button.ui-action-btn-styled.ui-btn-muted {
      background: #202a21 !important;
      border-color: #344636 !important;
      color: #cbd5cb !important;
    }

    /* Fix specifici pulsanti modale (Tocca mappa / Posizione GPS) */
    html body button.ui-modal-choice-btn {
      flex-direction: column !important;
      padding: 10px 8px !important;
      gap: 6px !important;
      line-height: 1.2 !important;
      text-align: center !important;
    }

    html body button.ui-modal-choice-btn .map-pill-svg {
      margin-right: 0 !important;
    }

    html body button.ui-modal-choice-btn .map-pill-svg svg {
      width: 20px !important;
      height: 20px !important;
    }

    /* 10. Contenitore icone SVG vettoriali */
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
      flex-shrink: 0;
    }

    .card-badge-svg {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 7px;
      background: rgba(230, 184, 58, 0.14);
      border: 1px solid rgba(230, 184, 58, 0.35);
      color: #e6b83a;
      margin-right: 7px;
      vertical-align: middle;
      flex-shrink: 0;
    }

    .card-badge-svg svg {
      width: 15px;
      height: 15px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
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

    /* 11. Modale nativa di conferma uscita coordinata */
    #st-exit-confirm-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483646;
      background: rgba(8, 12, 9, 0.78);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
    }

    #st-exit-confirm-card {
      width: 100%;
      max-width: 340px;
      background: linear-gradient(180deg, #1d281e 0%, #141c15 100%);
      border: 1px solid #344636;
      border-radius: 18px;
      padding: 20px 18px 16px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.58);
      color: #e8ede8;
      text-align: center;
    }

    #st-exit-confirm-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      margin: 0 auto 12px;
      background: rgba(230, 184, 58, 0.14);
      border: 1px solid rgba(230, 184, 58, 0.38);
      color: #e6b83a;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    #st-exit-confirm-title {
      margin: 0 0 6px;
      font-size: 1.05rem;
      font-weight: 700;
      color: #e6b83a;
    }

    #st-exit-confirm-text {
      margin: 0 0 18px;
      font-size: 0.92rem;
      color: #d6dfd6;
      line-height: 1.4;
    }

    #st-exit-confirm-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    #st-exit-cancel-btn,
    #st-exit-ok-btn {
      min-height: 42px;
      border-radius: 12px;
      font-size: 0.9rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      cursor: pointer;
    }

    #st-exit-cancel-btn {
      background: #222d23;
      border: 1px solid #344636;
      color: #d6dfd6;
    }

    #st-exit-ok-btn {
      background: linear-gradient(180deg, rgba(165, 68, 56, 0.92) 0%, rgba(120, 44, 36, 0.95) 100%);
      border: 1px solid rgba(239, 68, 68, 0.65);
      color: #fecaca;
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
    condividi: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    modifica: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    elimina: '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    gps_pin: '<svg viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    annulla: '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    arrow_left: '<svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    menu_lines: '<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    help_q: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    pdf: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    truffle: '<svg viewBox="0 0 24 24"><path d="M12 4c-4.5 0-8 3.2-8 7.5 0 4.5 3.6 8.5 8 8.5s8-4 8-8.5C20 7.2 16.5 4 12 4Z"/><circle cx="9.5" cy="10.5" r="0.9"/><circle cx="14.2" cy="9.8" r="0.9"/><circle cx="12" cy="14" r="1"/><circle cx="9" cy="14.5" r="0.8"/><circle cx="15" cy="13.8" r="0.8"/></svg>',
    star_spot: '<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    flag_spot: '<svg viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
    note_doc: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></svg>',
    search_lens: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    calendar_icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    archive_box: '<svg viewBox="0 0 24 24"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',
    inbox_mail: '<svg viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    exit_door: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  const LEADING_EMOJI_MAP = [
    { prefix: '🚗', key: 'auto' },
    { prefix: '🚙', key: 'auto' },
    { prefix: '🅿️', key: 'auto' },
    { prefix: '🅿', key: 'auto' },
    { prefix: '📍', key: 'punto' },
    { prefix: '📌', key: 'punto' },
    { prefix: '🥔', key: 'truffle' },
    { prefix: '🍄', key: 'truffle' },
    { prefix: '🌲', key: 'parchi' },
    { prefix: '🌳', key: 'parchi' },
    { prefix: '🌿', key: 'parchi' },
    { prefix: '⭐', key: 'star_spot' },
    { prefix: '🌟', key: 'star_spot' },
    { prefix: '🚩', key: 'flag_spot' },
    { prefix: '🧭', key: 'compass' },
    { prefix: '🗺️', key: 'confini' },
    { prefix: '🗺', key: 'confini' },
    { prefix: '📝', key: 'note_doc' },
    { prefix: '📋', key: 'elenco' },
    { prefix: '🔍', key: 'search_lens' },
    { prefix: '🔎', key: 'search_lens' },
    { prefix: '➕', key: 'plus' },
    { prefix: '✚', key: 'plus' },
    { prefix: '📅', key: 'calendar_icon' },
    { prefix: '🗓️', key: 'calendar_icon' },
    { prefix: '🗓', key: 'calendar_icon' },
    { prefix: '📆', key: 'calendar_icon' },
    { prefix: '🗂️', key: 'archive_box' },
    { prefix: '🗂', key: 'archive_box' },
    { prefix: '📦', key: 'archive_box' },
    { prefix: '📩', key: 'inbox_mail' },
    { prefix: '📨', key: 'inbox_mail' },
    { prefix: '✉️', key: 'inbox_mail' }
  ];

  let scheduled = false;

  function isInsideCustomSpeciesPicker(el) {
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(
      el.closest('.truffle-visual-picker, [class*="species-picker"], [id*="species-picker"], [class*="truffle-picker"], [id*="truffle-picker"], .species-grid, .species-card, .species-option, [data-species-id], [data-marker], [data-val], [data-species]')
    );
  }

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

  function detectLeadingEmojiKey(text) {
    const trimmed = (text || '').trim();
    for (let i = 0; i < LEADING_EMOJI_MAP.length; i += 1) {
      if (trimmed.startsWith(LEADING_EMOJI_MAP[i].prefix)) {
        return LEADING_EMOJI_MAP[i].key;
      }
    }
    return null;
  }

  function syncDynamicDockButton(btn, iconKey, cleanText) {
    const existingIcon = btn.querySelector('.map-svg-icon');
    const existingText = btn.querySelector('.map-clean-text');

    if (existingIcon && existingText) {
      if (existingIcon.dataset.iconKey !== iconKey) {
        existingIcon.innerHTML = MAP_ICONS[iconKey] || '';
        existingIcon.dataset.iconKey = iconKey;
      }
      if (existingText.textContent !== cleanText) {
        existingText.textContent = cleanText;
      }
      return;
    }

    const spanIcon = document.createElement('span');
    spanIcon.className = 'map-svg-icon';
    spanIcon.setAttribute('aria-hidden', 'true');
    spanIcon.dataset.iconKey = iconKey;
    spanIcon.innerHTML = MAP_ICONS[iconKey] || '';

    const spanText = document.createElement('span');
    spanText.className = 'map-clean-text';
    spanText.textContent = cleanText;

    btn.textContent = '';
    btn.appendChild(spanIcon);
    btn.appendChild(spanText);
    btn.dataset.mapSvgApplied = 'true';
  }

  function applyOneTimeIcon(el, iconKey, wrapperClass, extraClass) {
    if (!el || el.dataset.mapSvgApplied === 'true') return;
    if (extraClass) {
      el.classList.add(extraClass);
    }

    const cleanText = stripLeadingSymbols(el.textContent || '');
    if (!cleanText) return;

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
    el.dataset.mapSvgApplied = 'true';
  }

  function syncOverlayToggleButton(btn, iconKey, cleanText) {
    const isOn = /\bON\b/i.test(cleanText) || btn.classList.contains('active') || btn.getAttribute('aria-pressed') === 'true';
    btn.classList.toggle('map-overlay-btn-active', isOn);

    const existingIcon = btn.querySelector('.map-pill-svg');
    const existingText = btn.querySelector('.map-clean-text');

    if (existingIcon && existingText) {
      if (existingText.textContent !== cleanText) {
        existingText.textContent = cleanText;
      }
      return;
    }

    btn.classList.add('map-overlay-btn-styled');
    const spanIcon = document.createElement('span');
    spanIcon.className = 'map-pill-svg';
    spanIcon.setAttribute('aria-hidden', 'true');
    spanIcon.innerHTML = MAP_ICONS[iconKey] || '';

    const spanText = document.createElement('span');
    spanText.className = 'map-clean-text';
    spanText.textContent = cleanText;

    btn.textContent = '';
    btn.appendChild(spanIcon);
    btn.appendChild(spanText);
    btn.dataset.mapSvgApplied = 'true';
  }

  function interceptAllCards() {
    const selectorCandidates = document.querySelectorAll(
      '[class*="card"], [class*="item"], [class*="record"], [class*="box"], [class*="panel"], [class*="section"], [class*="summary"], article'
    );

    selectorCandidates.forEach((el) => {
      if (el.closest('#app-drawer') || el.closest('#map') || el.closest('.leaflet-container')) return;
      if (el.classList.contains('ui-unified-card')) return;
      if (el.offsetHeight < 36 || el.offsetWidth < 140) return;

      const style = window.getComputedStyle(el);
      const hasBorder = style.borderStyle !== 'none' && parseFloat(style.borderWidth) > 0;
      const hasRadius = parseFloat(style.borderRadius) >= 8;
      const hasBg = style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';

      if ((hasBorder || hasRadius) && hasBg) {
        el.classList.add('ui-unified-card');
      }
    });

    const blockCandidates = document.querySelectorAll('div');
    blockCandidates.forEach((div) => {
      if (div.closest('#app-drawer') || div.closest('#map') || div.closest('.leaflet-container')) return;
      if (div.classList.contains('ui-unified-card') || div.id === 'map') return;

      const inlineBg = div.style.background || div.style.backgroundColor;
      const inlineBorder = div.style.border || div.style.borderRadius;
      if (!inlineBg && !inlineBorder) return;
      if (div.offsetHeight < 44 || div.offsetWidth < 160) return;
      if (div.querySelector('#map')) return;

      div.classList.add('ui-unified-card');
    });
  }

  function enhanceAllButtons() {
    const allButtons = document.querySelectorAll('button');
    allButtons.forEach((btn) => {
      if (btn.closest('#app-drawer') || btn.closest('#st-exit-confirm-overlay')) return;
      if (isInsideCustomSpeciesPicker(btn)) return;

      const rawText = (btn.textContent || '').trim();
      const lower = rawText.toLowerCase();
      const action = btn.dataset.action || '';

      // 1. Tasti overlay Parchi e Confini
      if (lower.includes('parchi:')) {
        syncOverlayToggleButton(btn, 'parchi', stripLeadingSymbols(rawText));
        return;
      }

      if (lower.includes('confini:')) {
        syncOverlayToggleButton(btn, 'confini', stripLeadingSymbols(rawText));
        return;
      }

      // 2. Dock inferiore mappa
      if (action === 'centerOnUser' || lower === 'centra' || lower.endsWith(' centra')) {
        btn.classList.add('map-dock-btn-styled', 'map-btn-centra');
        applyOneTimeIcon(btn, 'centra', 'map-svg-icon');
        return;
      }

      if (action === 'saveCarPosition' || lower.includes('segna auto')) {
        btn.classList.add('map-dock-btn-styled');
        applyOneTimeIcon(btn, 'auto', 'map-svg-icon');
        return;
      }

      if (action === 'savePoiPosition' || lower.includes('segna punto') || lower.includes('annulla punto')) {
        const isCancelState = lower.includes('annulla punto') || btn.getAttribute('aria-pressed') === 'true';
        btn.classList.add('map-dock-btn-styled');
        btn.classList.toggle('map-btn-pick-active', isCancelState);
        const cleanLabel = stripLeadingSymbols(rawText) || (isCancelState ? 'Annulla punto' : 'Segna punto');
        syncDynamicDockButton(btn, isCancelState ? 'annulla' : 'punto', cleanLabel);
        return;
      }

      if (lower === 'elenco' || lower.endsWith('elenco')) {
        btn.classList.add('map-dock-btn-styled');
        applyOneTimeIcon(btn, 'elenco', 'map-svg-icon');
        return;
      }

      if (action === 'triggerSOS' || lower === 'sos' || lower.endsWith('sos')) {
        btn.classList.add('map-dock-btn-styled', 'map-btn-sos');
        applyOneTimeIcon(btn, 'sos', 'map-svg-icon');
        return;
      }

      if (lower.includes('importa') && btn.closest('#map-overlays')) {
        btn.classList.add('map-dock-btn-styled');
        applyOneTimeIcon(btn, 'importa', 'map-svg-icon');
        return;
      }

      // 3. Modale scegli fonte punto: "Tocca mappa" / "Posizione GPS" (PRIMA del check generico su "mappa")
      if (lower.includes('tocca mappa')) {
        btn.classList.add('ui-action-btn-styled', 'ui-modal-choice-btn');
        if (!btn.querySelector('.map-pill-svg')) {
          btn.dataset.mapSvgApplied = '';
          applyOneTimeIcon(btn, 'confini', 'map-pill-svg');
        }
        return;
      }

      if (lower.includes('posizione gps')) {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-primary-sage', 'ui-modal-choice-btn');
        if (!btn.querySelector('.map-pill-svg')) {
          btn.dataset.mapSvgApplied = '';
          applyOneTimeIcon(btn, 'gps_pin', 'map-pill-svg');
        }
        return;
      }

      // 4. Header moduli secondari: <- Mappa | ? (centrato) | <- Menu
      if (action === 'closeActiveModule' || lower.includes('torna alla mappa') || lower === 'mappa' || lower.endsWith(' mappa')) {
        btn.classList.add('ui-nav-btn-styled');
        if (!btn.querySelector('.map-pill-svg') || btn.textContent.toLowerCase().includes('torna')) {
          btn.textContent = 'Mappa';
          btn.dataset.mapSvgApplied = '';
          applyOneTimeIcon(btn, 'arrow_left', 'map-pill-svg');
        }
        return;
      }

      if (action === 'closeDrawerAndModule' || lower.includes('torna al menu') || lower === 'menu' || lower.endsWith(' menu')) {
        btn.classList.add('ui-nav-btn-styled');
        if (!btn.querySelector('.map-pill-svg') || btn.textContent.toLowerCase().includes('torna')) {
          btn.textContent = 'Menu';
          btn.dataset.mapSvgApplied = '';
          applyOneTimeIcon(btn, 'arrow_left', 'map-pill-svg');
        }
        return;
      }

      if (action === 'mostraInfoModulo' || btn.classList.contains('module-help-btn') || rawText === '?' || rawText === '❓' || rawText === '❔') {
        btn.classList.add('ui-help-btn-styled');
        if (!btn.querySelector('svg')) {
          btn.textContent = '';
          btn.innerHTML = MAP_ICONS.help_q;
          const svg = btn.querySelector('svg');
          if (svg) {
            svg.setAttribute('width', '18');
            svg.setAttribute('height', '18');
            svg.style.stroke = '#e6b83a';
            svg.style.fill = 'none';
            svg.style.strokeWidth = '2';
            svg.style.strokeLinecap = 'round';
            svg.style.strokeLinejoin = 'round';
          }
        }
        return;
      }

      // 5. Pulsanti azione nelle schede e nelle modali
      if (lower === 'vai' || lower.endsWith(' vai')) {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-primary-sage');
        applyOneTimeIcon(btn, 'compass', 'map-pill-svg');
      } else if (lower.includes('condividi')) {
        btn.classList.add('ui-action-btn-styled');
        applyOneTimeIcon(btn, 'condividi', 'map-pill-svg');
      } else if (lower.includes('modifica')) {
        btn.classList.add('ui-action-btn-styled');
        applyOneTimeIcon(btn, 'modifica', 'map-pill-svg');
      } else if (lower.includes('elimina') || lower.includes('rimuovi')) {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-danger-ruby');
        applyOneTimeIcon(btn, 'elimina', 'map-pill-svg');
      } else if (lower === 'annulla' || lower === 'chiudi') {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-muted');
        applyOneTimeIcon(btn, 'annulla', 'map-pill-svg');
      } else if (lower.startsWith('salva') || lower === 'conferma' || lower === 'ok' || lower.startsWith('registra') || lower.startsWith('emetti')) {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-primary-sage');
        applyOneTimeIcon(btn, 'check', 'map-pill-svg');
      } else if (lower.startsWith('aggiungi') || lower.startsWith('nuov')) {
        btn.classList.add('ui-action-btn-styled', 'ui-btn-primary-sage');
        applyOneTimeIcon(btn, 'plus', 'map-pill-svg');
      } else if (lower.includes('pdf') || lower.includes('stampa')) {
        btn.classList.add('ui-action-btn-styled');
        applyOneTimeIcon(btn, 'pdf', 'map-pill-svg');
      }
    });
  }

  function fixMappaOfflineRedundantFooterButton() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'mappa_offline') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    bodyContent.querySelectorAll('button').forEach((btn) => {
      const txt = (btn.textContent || '').trim().toLowerCase();
      if (txt === 'mappa' || txt === '← mappa' || btn.dataset.action === 'closeActiveModule') {
        btn.style.display = 'none';
      }
    });
  }

  function fixBilancioHeaderLayout() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'bilancio') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    const h2 = bodyContent.querySelector('h2');
    if (h2 && h2.parentElement && h2.parentElement !== bodyContent) {
      const wrapper = h2.parentElement;
      wrapper.style.display = 'flex';
      wrapper.style.flexDirection = 'column';
      wrapper.style.alignItems = 'stretch';
      wrapper.style.gap = '10px';
      h2.style.fontSize = '1.25rem';
      h2.style.lineHeight = '1.25';
      const printBtn = wrapper.querySelector('button');
      if (printBtn) {
        printBtn.style.width = '100%';
        printBtn.style.justifyContent = 'center';
      }
    }
  }

  function enhanceSavedPointsAndCardIcons() {
    const textElements = document.querySelectorAll(
      'h2, h3, h4, strong, b, .point-title, .punto-title, .leaflet-popup-content div, .leaflet-popup-content span, .leaflet-popup-content p, .ui-unified-card div, .ui-unified-card span'
    );

    textElements.forEach((el) => {
      if (el.closest('#app-drawer') || el.closest('button') || el.closest('#st-exit-confirm-overlay') || el.dataset.mapSvgApplied === 'true') return;
      if (isInsideCustomSpeciesPicker(el)) return;
      if (el.children.length > 0) return;

      const text = (el.textContent || '').trim();
      if (!text || text.length > 100) return;

      const emojiKey = detectLeadingEmojiKey(text);
      if (emojiKey) {
        applyOneTimeIcon(el, emojiKey, 'card-badge-svg', '');
      }
    });

    const iconBadges = document.querySelectorAll(
      '[class*="icon"], [class*="emoji"], [class*="badge"], [class*="marker"]'
    );

    iconBadges.forEach((badge) => {
      if (badge.closest('#app-drawer') || badge.closest('button') || badge.closest('.leaflet-marker-icon') || badge.closest('#st-exit-confirm-overlay')) return;
      if (isInsideCustomSpeciesPicker(badge)) return;
      if (badge.dataset.mapSvgApplied === 'true' || badge.querySelector('svg')) return;
      if (badge.children.length > 0) return;

      const text = (badge.textContent || '').trim();
      if (!text || text.length > 4) return;

      const emojiKey = detectLeadingEmojiKey(text);
      if (emojiKey) {
        badge.innerHTML = MAP_ICONS[emojiKey] || '';
        badge.classList.add('card-badge-svg');
        badge.dataset.mapSvgApplied = 'true';
      }
    });
  }

  function styleLeafletControls() {
    const layersToggle = document.querySelector('.leaflet-control-layers-toggle');
    if (layersToggle && layersToggle.dataset.mapSvgApplied !== 'true') {
      layersToggle.style.backgroundImage = 'none';
      layersToggle.style.display = 'flex';
      layersToggle.style.alignItems = 'center';
      layersToggle.style.justifyContent = 'center';
      layersToggle.style.color = '#e6b83a';
      layersToggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
      layersToggle.dataset.mapSvgApplied = 'true';
    }
  }

  function showStyledExitModal() {
    if (document.getElementById('st-exit-confirm-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'st-exit-confirm-overlay';
    overlay.innerHTML = `
      <div id="st-exit-confirm-card" role="dialog" aria-modal="true" aria-labelledby="st-exit-confirm-title">
        <div id="st-exit-confirm-badge" aria-hidden="true">${MAP_ICONS.exit_door}</div>
        <h3 id="st-exit-confirm-title">Uscita dall'App</h3>
        <p id="st-exit-confirm-text">Vuoi uscire da Smart Truffle Path?</p>
        <div id="st-exit-confirm-actions">
          <button type="button" id="st-exit-cancel-btn">Annulla</button>
          <button type="button" id="st-exit-ok-btn">Esci</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeOverlay = () => {
      overlay.remove();
    };

    const cancelBtn = document.getElementById('st-exit-cancel-btn');
    const okBtn = document.getElementById('st-exit-ok-btn');

    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeOverlay);
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeOverlay();
    });

    if (okBtn) {
      okBtn.addEventListener('click', () => {
        closeOverlay();
        const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
        if (capApp && typeof capApp.exitApp === 'function') {
          capApp.exitApp();
        } else {
          window.close();
        }
      });
    }
  }

  function hookNativeExitDialog() {
    if (window.__stExitDialogHooked) return;
    window.__stExitDialogHooked = true;

    const origConfirm = window.confirm.bind(window);
    window.confirm = function (message) {
      const msgStr = String(message || '').toLowerCase();
      if (msgStr.includes('uscire da smart truffle path')) {
        showStyledExitModal();
        return false;
      }
      return origConfirm(message);
    };
  }

  function cleanupSpeciesPickerDuplicates() {
    document.querySelectorAll('.truffle-visual-picker button, [data-val], [data-species]').forEach((btn) => {
      const svgs = btn.querySelectorAll('svg');
      if (svgs.length > 1) {
        for (let i = 1; i < svgs.length; i += 1) {
          svgs[i].remove();
        }
      }
    });
  }

  function runEnhancements() {
    scheduled = false;
    injectStyles();
    interceptAllCards();
    enhanceAllButtons();
    cleanupSpeciesPickerDuplicates();
    fixMappaOfflineRedundantFooterButton();
    fixBilancioHeaderLayout();
    enhanceSavedPointsAndCardIcons();
    styleLeafletControls();
  }

  function scheduleEnhancements() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(runEnhancements);
  }

  function init() {
    hookNativeExitDialog();
    runEnhancements();

    document.addEventListener('click', () => {
      setTimeout(scheduleEnhancements, 40);
      setTimeout(scheduleEnhancements, 180);
    }, true);

    const observer = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i += 1) {
        const mut = mutations[i];
        if (mut.type === 'attributes' || (mut.addedNodes && mut.addedNodes.length > 0)) {
          scheduleEnhancements();
          break;
        }
        if (mut.target && mut.target.nodeType === 1 && mut.target.tagName === 'BUTTON') {
          scheduleEnhancements();
          break;
        }
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'aria-pressed']
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
