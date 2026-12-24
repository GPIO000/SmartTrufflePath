(function () {
  'use strict';

  const STYLE_ID = 'smarttruffle-map-ui-enhance-style';
  const EXIT_MODAL_ID = 'smarttruffle-exit-confirm-modal';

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

    /* Pulsanti modale (Tocca mappa / Posizione GPS) ben allineati e uniformi */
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
    eye_icon: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    phone_call: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    chat_msg: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    mail_icon: '<svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    stop_icon: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    broom_clean: '<svg viewBox="0 0 24 24"><path d="M19 3l-6 6"/><path d="M5 21l4-4"/><path d="M12 10l-7 7 2 2 7-7"/><path d="M14 8l2 2"/></svg>',
    archive_folder: '<svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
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
    { prefix: '🗂️', key: 'archive_folder' },
    { prefix: '🗂', key: 'archive_folder' },
    { prefix: '📁', key: 'archive_folder' },
    { prefix: '📂', key: 'archive_folder' },
    { prefix: '📩', key: 'importa' },
    { prefix: '📥', key: 'importa' },
    { prefix: '📦', key: 'archive_folder' }
  ];

  let scheduled = false;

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

  function syncButtonIcon(btn, iconKey, wrapperClass, extraClasses = [], forcedLabel = null) {
    if (!btn) return;
    extraClasses.forEach((cls) => {
      if (cls) btn.classList.add(cls);
    });

    const cleanText = forcedLabel !== null ? forcedLabel : stripLeadingSymbols(btn.textContent || '');
    if (!cleanText) return;

    const existingIcon = btn.querySelector(`.${wrapperClass}`);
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
    spanIcon.className = wrapperClass;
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
    syncButtonIcon(btn, iconKey, 'map-pill-svg', ['map-overlay-btn-styled'], cleanText);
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

  function polishSpecificModuleLayouts() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.style.display === 'none') return;

    const activeModule = activeView.dataset.activeModule || '';

    // 1. In Download Mappa Offline rimuove l'eventuale pulsante ridondante "<- Mappa" dentro la card
    if (activeModule === 'mappa_offline') {
      const cardButtons = activeView.querySelectorAll('.module-card button');
      cardButtons.forEach((b) => {
        const t = stripLeadingSymbols(b.textContent || '').toLowerCase();
        if (t === 'mappa' || t === 'torna alla mappa') {
          b.style.display = 'none';
        }
      });
    }

    // 2. In Contabilità & Bilancio impila titolo e tasto Stampa/PDF evitando che il titolo si comprima
    if (activeModule === 'bilancio') {
      const printBtn = activeView.querySelector('button[data-action="printPage"]');
      if (printBtn && printBtn.parentElement && printBtn.parentElement.querySelector('h2')) {
        const headerWrap = printBtn.parentElement;
        headerWrap.style.flexDirection = 'column';
        headerWrap.style.alignItems = 'stretch';
        headerWrap.style.gap = '10px';
        printBtn.style.width = '100%';
      }
    }
  }

  function enhanceAllButtons() {
    const allButtons = document.querySelectorAll('button');
    allButtons.forEach((btn) => {
      if (btn.closest('#app-drawer') || btn.closest(`#${EXIT_MODAL_ID}`)) return;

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

      // 2. Pulsanti modali universali (#app-dialog) - controllati PRIMA di "Mappa"
      if (btn.id === 'app-dialog-alt' || lower.includes('tocca mappa')) {
        syncButtonIcon(btn, 'confini', 'map-pill-svg', ['ui-action-btn-styled', 'ui-modal-choice-btn'], stripLeadingSymbols(rawText) || 'Tocca mappa');
        return;
      }

      if (lower.includes('posizione gps')) {
        syncButtonIcon(btn, 'gps_pin', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage', 'ui-modal-choice-btn'], stripLeadingSymbols(rawText) || 'Posizione GPS');
        return;
      }

      // 3. Dock inferiore mappa
      if (action === 'centerOnUser' || lower === 'centra' || lower.endsWith(' centra')) {
        syncButtonIcon(btn, 'centra', 'map-svg-icon', ['map-dock-btn-styled', 'map-btn-centra']);
        return;
      }

      if (action === 'saveCarPosition' || lower.includes('segna auto')) {
        syncButtonIcon(btn, 'auto', 'map-svg-icon', ['map-dock-btn-styled']);
        return;
      }

      if (action === 'savePoiPosition' || lower.includes('segna punto') || lower.includes('annulla punto')) {
        const isCancelState = lower.includes('annulla punto') || btn.getAttribute('aria-pressed') === 'true';
        btn.classList.toggle('map-btn-pick-active', isCancelState);
        const cleanLabel = stripLeadingSymbols(rawText) || (isCancelState ? 'Annulla punto' : 'Segna punto');
        syncButtonIcon(btn, isCancelState ? 'annulla' : 'punto', 'map-svg-icon', ['map-dock-btn-styled'], cleanLabel);
        return;
      }

      if (lower === 'elenco' || lower.endsWith('elenco')) {
        syncButtonIcon(btn, 'elenco', 'map-svg-icon', ['map-dock-btn-styled']);
        return;
      }

      if (action === 'triggerSOS' || lower === 'sos' || lower.endsWith('sos')) {
        syncButtonIcon(btn, 'sos', 'map-svg-icon', ['map-dock-btn-styled', 'map-btn-sos']);
        return;
      }

      if (lower.includes('importa') && btn.closest('#map-overlays')) {
        syncButtonIcon(btn, 'importa', 'map-svg-icon', ['map-dock-btn-styled']);
        return;
      }

      // 4. Header moduli secondari: <- Mappa | ? (centrato) | <- Menu
      if (action === 'closeActiveModule' || btn.classList.contains('module-nav-btn-left') || lower === 'torna alla mappa' || lower === 'mappa') {
        syncButtonIcon(btn, 'arrow_left', 'map-pill-svg', ['ui-nav-btn-styled'], 'Mappa');
        return;
      }

      if (action === 'closeDrawerAndModule' || btn.classList.contains('module-nav-btn-right') || lower === 'torna al menu' || lower === 'menu') {
        syncButtonIcon(btn, 'arrow_left', 'map-pill-svg', ['ui-nav-btn-styled'], 'Menu');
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

      // 5. Altri pulsanti modali
      if (lower.includes('whatsapp')) {
        syncButtonIcon(btn, 'chat_msg', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
        return;
      }

      if (lower === 'sms' || lower.endsWith(' sms')) {
        syncButtonIcon(btn, 'mail_icon', 'map-pill-svg', ['ui-action-btn-styled']);
        return;
      }

      if (lower.includes('google maps') || lower.includes('apple maps') || lower.includes('mappe esterne')) {
        syncButtonIcon(btn, 'confini', 'map-pill-svg', ['ui-action-btn-styled']);
        return;
      }

      if (lower === 'app' || lower.endsWith(' app')) {
        syncButtonIcon(btn, 'compass', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
        return;
      }

      // 6. Tutti gli altri pulsanti di schede e moduli
      if (lower === 'vai' || lower.endsWith(' vai')) {
        syncButtonIcon(btn, 'compass', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
      } else if (lower.includes('visualizza') || lower.includes('vedi ') || lower === 'documento' || lower.includes('ricevuta rinnovo')) {
        syncButtonIcon(btn, 'eye_icon', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('email')) {
        syncButtonIcon(btn, 'mail_icon', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('condividi')) {
        syncButtonIcon(btn, 'condividi', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('chiama') || lower === 'fisso' || lower === 'cellulare') {
        syncButtonIcon(btn, 'phone_call', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
      } else if (lower.includes('invia gps')) {
        syncButtonIcon(btn, 'gps_pin', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('modifica')) {
        syncButtonIcon(btn, 'modifica', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('elimina') || lower.includes('rimuovi')) {
        syncButtonIcon(btn, 'elimina', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-danger-ruby']);
      } else if (lower.includes('ferma download') || lower.includes('stop navigazione')) {
        syncButtonIcon(btn, 'stop_icon', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-danger-ruby']);
      } else if (lower.includes('oltre zoom')) {
        syncButtonIcon(btn, 'broom_clean', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('verifica') || lower.includes('estrai')) {
        syncButtonIcon(btn, 'search_lens', 'map-pill-svg', ['ui-action-btn-styled']);
      } else if (lower.includes('scarica') || lower.includes('importa')) {
        syncButtonIcon(btn, 'importa', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
      } else if (lower === 'annulla' || lower === 'chiudi' || lower.includes('annulla modifica')) {
        syncButtonIcon(btn, 'annulla', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-muted']);
      } else if (
        lower.startsWith('salva') ||
        lower === 'conferma' ||
        lower === 'ok' ||
        lower.startsWith('registra') ||
        lower.startsWith('emetti') ||
        lower.startsWith('archivia') ||
        lower.startsWith('aggiorna') ||
        lower.includes('seleziona tutte')
      ) {
        syncButtonIcon(btn, 'check', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
      } else if (lower.startsWith('aggiungi') || lower.startsWith('nuov')) {
        syncButtonIcon(btn, 'plus', 'map-pill-svg', ['ui-action-btn-styled', 'ui-btn-primary-sage']);
      } else if (lower.includes('pdf') || lower.includes('stampa')) {
        syncButtonIcon(btn, 'pdf', 'map-pill-svg', ['ui-action-btn-styled']);
      }
    });
  }

  function enhanceSavedPointsAndCardIcons() {
    const textElements = document.querySelectorAll(
      'h2, h3, h4, strong, b, .point-title, .punto-title, .leaflet-popup-content div, .leaflet-popup-content span, .leaflet-popup-content p, .ui-unified-card div, .ui-unified-card span'
    );

    textElements.forEach((el) => {
      if (el.closest('#app-drawer') || el.closest('button') || el.dataset.mapSvgApplied === 'true') return;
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
      if (badge.closest('#app-drawer') || badge.closest('button') || badge.closest('.leaflet-marker-icon')) return;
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

  function openUniformExitModal() {
    if (document.getElementById(EXIT_MODAL_ID)) return;

    const overlay = document.createElement('div');
    overlay.id = EXIT_MODAL_ID;
    overlay.style.cssText = [
      'position: fixed',
      'inset: 0',
      'background: rgba(0, 0, 0, 0.82)',
      'z-index: 100001',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 20px',
      'box-sizing: border-box',
      'backdrop-filter: blur(4px)'
    ].join(';');

    overlay.innerHTML = `
      <div style="background: linear-gradient(180deg, #1d281e 0%, #161f17 100%); border: 1px solid #344636; border-radius: 18px; max-width: 380px; width: 100%; padding: 20px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55); color: #e8ede8; font-family: inherit;">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
          <span class="card-badge-svg" style="width:32px; height:32px; margin:0;">
            ${MAP_ICONS.arrow_left}
          </span>
          <h3 style="margin:0; font-size:1.05rem; color:#e6b83a;">Uscita dall'App</h3>
        </div>
        <p style="margin:0 0 18px 0; font-size:0.9rem; color:#dce4dc; line-height:1.45;">
          Vuoi uscire da Smart Truffle Path?
        </p>
        <div style="display:flex; gap:10px;">
          <button type="button" id="st-exit-cancel-btn" style="flex:1; min-height:40px; padding:9px 12px; border-radius:12px; background:#202a21; border:1px solid #344636; color:#cbd5cb; font-weight:600; font-size:0.86rem; display:inline-flex; align-items:center; justify-content:center; gap:6px; cursor:pointer;">
            <span class="map-pill-svg">${MAP_ICONS.annulla}</span>
            <span>Annulla</span>
          </button>
          <button type="button" id="st-exit-confirm-btn" style="flex:1; min-height:40px; padding:9px 12px; border-radius:12px; background:linear-gradient(180deg, #5c7c54 0%, #4a6643 100%); border:1px solid rgba(230, 184, 58, 0.45); color:#ffffff; font-weight:700; font-size:0.86rem; display:inline-flex; align-items:center; justify-content:center; gap:6px; cursor:pointer;">
            <span class="map-pill-svg" style="color:#fef08a;">${MAP_ICONS.check}</span>
            <span>Esci</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeModal = () => {
      overlay.remove();
    };

    const cancelBtn = document.getElementById('st-exit-cancel-btn');
    const confirmBtn = document.getElementById('st-exit-confirm-btn');

    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        closeModal();
        const capApp = window.Capacitor?.Plugins?.App;
        if (capApp && typeof capApp.exitApp === 'function') {
          capApp.exitApp();
        } else {
          try {
            window.close();
          } catch {
            // ignora
          }
        }
      });
    }
  }

  function setupUniformNativeBackHandler() {
    const capApp = window.Capacitor?.Plugins?.App;
    if (!capApp || typeof capApp.addListener !== 'function') return;

    capApp.addListener('backButton', ({ canGoBack }) => {
      const existingExitModal = document.getElementById(EXIT_MODAL_ID);
      if (existingExitModal) {
        existingExitModal.remove();
        return;
      }

      const resetModal = document.getElementById('smarttruffle-timed-reset-modal');
      if (resetModal) {
        resetModal.remove();
        return;
      }

      const appDialog = document.getElementById('app-dialog');
      if (appDialog && appDialog.open) {
        appDialog.close();
        return;
      }

      const drawer = document.getElementById('app-drawer');
      if (drawer && drawer.classList.contains('drawer-open')) {
        drawer.classList.remove('drawer-open');
        const backdrop = document.getElementById('drawer-backdrop');
        if (backdrop) backdrop.classList.remove('active');
        return;
      }

      const activeView = document.getElementById('active-module-view');
      if (activeView && activeView.style.display !== 'none') {
        activeView.style.display = 'none';
        return;
      }

      if (canGoBack) {
        window.history.back();
        return;
      }

      openUniformExitModal();
    });
  }

  function runEnhancements() {
    scheduled = false;
    injectStyles();
    interceptAllCards();
    polishSpecificModuleLayouts();
    enhanceAllButtons();
    enhanceSavedPointsAndCardIcons();
    styleLeafletControls();
  }

  function scheduleEnhancements() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(runEnhancements);
  }

  function init() {
    runEnhancements();
    setupUniformNativeBackHandler();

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
