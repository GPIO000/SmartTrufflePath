/**
 * SmartTrufflePath - Integrazione aree produttive dal Registro Ritrovamenti in Dove Andare Oggi
 * Mostra le macro-aree con raccolte recenti quando non abbinate a un punto GPS,
 * rispettando la riservatezza delle coordinate e l'esatta corrispondenza delle specie (Legge 752/1985).
 * Posizione nel repository: js/dove-andare-harvest-bridge.js e public/js/dove-andare-harvest-bridge.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';

  const PROVINCE_REGIONS = {
    AG: 'Sicilia', AL: 'Piemonte', AN: 'Marche', AO: "Valle d'Aosta", AP: 'Marche',
    AQ: 'Abruzzo', AR: 'Toscana', AT: 'Piemonte', AV: 'Campania', BA: 'Puglia',
    BG: 'Lombardia', BI: 'Piemonte', BL: 'Veneto', BN: 'Campania', BO: 'Emilia-Romagna',
    BR: 'Puglia', BS: 'Lombardia', BT: 'Puglia', BZ: 'Trentino-Alto Adige', CA: 'Sardegna',
    CB: 'Molise', CE: 'Campania', CH: 'Abruzzo', CL: 'Sicilia', CN: 'Piemonte',
    CO: 'Lombardia', CR: 'Lombardia', CS: 'Calabria', CT: 'Sicilia', CZ: 'Calabria',
    EN: 'Sicilia', FC: 'Emilia-Romagna', FE: 'Emilia-Romagna', FG: 'Puglia', FI: 'Toscana',
    FM: 'Marche', FR: 'Lazio', GE: 'Liguria', GO: 'Friuli-Venezia Giulia', GR: 'Toscana',
    IM: 'Liguria', IS: 'Molise', KR: 'Calabria', LC: 'Lombardia', LE: 'Puglia',
    LI: 'Toscana', LO: 'Lombardia', LT: 'Lazio', LU: 'Toscana', MB: 'Lombardia',
    MC: 'Marche', ME: 'Sicilia', MI: 'Lombardia', MN: 'Lombardia', MO: 'Emilia-Romagna',
    MS: 'Toscana', MT: 'Basilicata', NA: 'Campania', NO: 'Piemonte', NU: 'Sardegna',
    OR: 'Sardegna', PA: 'Sicilia', PC: 'Emilia-Romagna', PD: 'Veneto', PE: 'Abruzzo',
    PG: 'Umbria', PI: 'Toscana', PN: 'Friuli-Venezia Giulia', PO: 'Toscana', PR: 'Emilia-Romagna',
    PT: 'Toscana', PU: 'Marche', PV: 'Lombardia', PZ: 'Basilicata', RA: 'Emilia-Romagna',
    RC: 'Calabria', RE: 'Emilia-Romagna', RG: 'Sicilia', RI: 'Lazio', RM: 'Lazio',
    RN: 'Emilia-Romagna', RO: 'Veneto', SA: 'Campania', SI: 'Toscana', SO: 'Lombardia',
    SP: 'Liguria', SR: 'Sicilia', SS: 'Sardegna', SU: 'Sardegna', SV: 'Liguria',
    TA: 'Puglia', TE: 'Abruzzo', TN: 'Trentino-Alto Adige', TO: 'Piemonte', TP: 'Sicilia',
    TR: 'Umbria', TS: 'Friuli-Venezia Giulia', TV: 'Veneto', UD: 'Friuli-Venezia Giulia',
    VA: 'Lombardia', VB: 'Piemonte', VC: 'Piemonte', VE: 'Veneto', VI: 'Veneto',
    VR: 'Veneto', VT: 'Lazio', VV: 'Calabria'
  };

  // Ordine specifico: le varianti e i nomi composti vengono controllati prima dei generici
  const SPECIES_LIST = [
    { token: '[Tartufo Bianco Pregiato]', name: 'Bianco Pregiato (T. magnatum)', keys: ['magnatum', 'bianco pregiato', 'pregiato bianco', 'tartufo bianco'] },
    { token: '[Tartufo Nero Pregiato]', name: 'Nero Pregiato (T. melanosporum)', keys: ['melanosporum', 'nero pregiato', 'pregiato nero', 'norcia'] },
    { token: '[Tartufo Nero Liscio]', name: 'Nero Liscio (T. macrosporum)', keys: ['macrosporum', 'nero liscio'] },
    { token: '[Tartufo Brumale Moscato]', name: 'Brumale Moscato (T. brumale moschatum)', keys: ['moschatum', 'brumale moscato', 'tartufo moscato'] },
    { token: '[Tartufo Nero Brumale]', name: 'Nero Brumale (T. brumale)', keys: ['brumale', 'nero brumale', 'moscatuto'] },
    { token: '[Tartufo Scorzone]', name: 'Scorzone Estivo (T. aestivum)', keys: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { token: '[Tartufo Uncinato]', name: 'Uncinato (T. uncinatum)', keys: ['uncinatum', 'uncinato'] },
    { token: '[Tartufo Bianchetto]', name: 'Bianchetto / Marzuolo (T. borchii)', keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { token: '[Tartufo Nero Ordinario]', name: 'Nero Ordinario / Bagnolese (T. mesentericum)', keys: ['mesentericum', 'nero ordinario', 'bagnolese', 'bagnoli'] }
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function extractProv(text) {
    const m = String(text || '').match(/\(([A-Za-z]{2})\)/);
    if (!m) return null;
    const code = m[1].toUpperCase();
    return PROVINCE_REGIONS[code] ? code : null;
  }

  function detectSpecies(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of SPECIES_LIST) {
      if (raw.includes(sp.token)) return sp;
    }

    const low = raw.toLowerCase();
    if (low.includes('magnatum')) return SPECIES_LIST[0];
    if (low.includes('melanosporum')) return SPECIES_LIST[1];
    if (low.includes('macrosporum')) return SPECIES_LIST[2];
    if (low.includes('moschatum') || low.includes('moscato')) return SPECIES_LIST[3];
    if (low.includes('brumale')) return SPECIES_LIST[4];
    if (low.includes('aestivum')) return SPECIES_LIST[5];
    if (low.includes('uncinatum')) return SPECIES_LIST[6];
    if (low.includes('borchii') || low.includes('albidum')) return SPECIES_LIST[7];
    if (low.includes('mesentericum')) return SPECIES_LIST[8];

    for (const sp of SPECIES_LIST) {
      if (sp.keys.some((k) => low.includes(k))) return sp;
    }
    return null;
  }

  function extractAlt(record) {
    if (!record) return null;
    if (Number.isFinite(Number(record.altitude))) return Math.round(Number(record.altitude));
    const m = String(record.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (m) return parseInt(m[1], 10);
    const map = readJSON(ALTITUDE_MAP_KEY, {});
    if (record.luogo && Number.isFinite(Number(map[record.luogo]))) {
      return Math.round(Number(map[record.luogo]));
    }
    return null;
  }

  function injectHarvestAreaCards() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    const cards = Array.from(bodyContent.querySelectorAll('.module-card'));
    if (cards.length < 2) return;
    if (bodyContent.querySelector('.st-harvest-area-card')) return;

    const harvests = readJSON('storico_raccolta_giornaliera', []);
    if (!Array.isArray(harvests) || harvests.length === 0) return;

    const existingText = bodyContent.textContent || '';
    const today = new Date();
    const groups = {};

    harvests.forEach((h) => {
      if (!h || !h.luogo || (parseFloat(h.peso) || 0) <= 0) return;
      const sp = detectSpecies(h.specie || '');
      const key = `${h.luogo.trim()}||${sp ? sp.token : 'generic'}`;
      if (!groups[key]) {
        groups[key] = {
          luogo: h.luogo.trim(),
          species: sp,
          totalGrams: 0,
          count: 0,
          lastDate: '',
          altitude: null
        };
      }
      groups[key].totalGrams += parseFloat(h.peso) || 0;
      groups[key].count += 1;
      if (h.data && h.data > groups[key].lastDate) {
        groups[key].lastDate = h.data;
      }
      const alt = extractAlt(h);
      if (Number.isFinite(alt)) {
        groups[key].altitude = alt;
      }
    });

    const firstPlaceCard = cards[1];
    if (!firstPlaceCard) return;

    Object.values(groups).forEach((g) => {
      const gramsRounded = Math.round(g.totalGrams);
      if (existingText.includes(g.luogo) || existingText.includes(`${gramsRounded}g in prov.`)) {
        return;
      }

      const prov = extractProv(g.luogo);
      const region = prov ? PROVINCE_REGIONS[prov] : 'Italia';
      const token = g.species ? g.species.token : '📍';
      const spLabel = g.species ? g.species.name : 'Specie da registro';
      const altStr = Number.isFinite(g.altitude) ? ` · ⛰️ ${g.altitude} m s.l.m.` : '';

      let daysAgo = null;
      if (g.lastDate) {
        const d = new Date(`${g.lastDate}T12:00:00`);
        daysAgo = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
      }

      const isRecent = daysAgo !== null && daysAgo <= 5;
      const score = isRecent ? 88 : 74;
      const whenLabel = daysAgo === 0 ? 'oggi' : daysAgo === 1 ? 'ieri' : `${daysAgo} giorni fa`;

      const card = document.createElement('div');
      card.className = 'module-card card-gap st-harvest-area-card';
      card.style.cssText = 'border-left:4px solid #22c55e; margin-bottom:12px;';
      card.innerHTML = `
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.25rem;">🟢</span>
            <strong style="color:#f3f6f3; font-size:0.95rem;">${token} ${g.luogo}</strong>
          </div>
          <span style="font-weight:700; color:#22c55e; font-size:0.92rem; white-space:nowrap;">
            ${score}/100 · alta
          </span>
        </div>
        <p style="font-size:0.76rem; color:#9cb39e; margin:4px 0;">
          Area da Registro Ritrovamenti · ${region}${altStr}
        </p>
        <div style="display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#e6b83a; margin:5px 0;">
          <span>${token}</span><span>${spLabel}</span>
        </div>
        <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
          <li>Zona in produzione recente (visitata ${whenLabel} · ${gramsRounded}g registrati)</li>
          <li>Raccolte totali nell'area: ${g.count}</li>
          <li>Punto GPS preciso non mostrato per riservatezza</li>
        </ul>
      `;

      bodyContent.insertBefore(card, firstPlaceCard);
    });
  }

  function init() {
    if (!document.body) return;
    const observer = new MutationObserver(() => injectHarvestAreaCards());
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(injectHarvestAreaCards, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
