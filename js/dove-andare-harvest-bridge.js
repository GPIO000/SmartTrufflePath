/**
 * SmartTrufflePath - Potenziamento leggero per "Dove Andare Oggi" (v1.0)
 * Da caricare subito dopo forecast-harvest-sync.js.
 * Risolve:
 * 1. Matching flessibile dei ritrovamenti per Provincia/Regione (anche se nel punto GPS
 *    non è scritta esplicitamente la specie o la quota).
 * 2. Schede automatiche per le macro-aree produttive registrate nel Registro Ritrovamenti
 *    (es. Massiccio del Matese (CE) - 350g) anche quando non c'è ancora un POI mappato.
 * 3. Token ufficiali [Tartufo ...] per icone SVG corrette.
 */
(function () {
  'use strict';

  const PROVINCE_MAP = {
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

  const PROVINCE_NAMES = {
    caserta: 'CE', benevento: 'BN', avellino: 'AV', napoli: 'NA', salerno: 'SA',
    isernia: 'IS', campobasso: 'CB', frosinone: 'FR', latina: 'LT', rieti: 'RI',
    roma: 'RM', viterbo: 'VT', aquila: 'AQ', chieti: 'CH', pescara: 'PE', teramo: 'TE',
    perugia: 'PG', terni: 'TR', cuneo: 'CN', asti: 'AT', alessandria: 'AL', torino: 'TO',
    siena: 'SI', firenze: 'FI', arezzo: 'AR', grosseto: 'GR', pisa: 'PI', lucca: 'LU',
    pesaro: 'PU', ancona: 'AN', macerata: 'MC', ascoli: 'AP', fermo: 'FM',
    bologna: 'BO', modena: 'MO', parma: 'PR', piacenza: 'PC', ravenna: 'RA', forli: 'FC',
    potenza: 'PZ', matera: 'MT', cosenza: 'CS', catanzaro: 'CZ', reggio: 'RC'
  };

  const SPECIES_LIST = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', name: 'Bianco Pregiato (T. magnatum)', kw: ['magnatum', 'bianco pregiato', 'tartufo bianco', 'bp'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', name: 'Nero Pregiato (T. melanosporum)', kw: ['melanosporum', 'nero pregiato', 'norcia', 'np'] },
    { id: 2, token: '[Tartufo Nero Liscio]', name: 'Nero Liscio (T. macrosporum)', kw: ['macrosporum', 'nero liscio', 'nl'] },
    { id: 3, token: '[Tartufo Nero Brumale]', name: 'Brumale (T. brumale)', kw: ['brumale', 'invernale', 'br'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', name: 'Brumale Moscato (var. moschatum)', kw: ['moschatum', 'moscato', 'mo'] },
    { id: 5, token: '[Tartufo Scorzone]', name: 'Scorzone Estivo (T. aestivum)', kw: ['aestivum', 'scorzone', 'se'] },
    { id: 6, token: '[Tartufo Uncinato]', name: 'Uncinato (T. uncinatum)', kw: ['uncinatum', 'uncinato', 'un'] },
    { id: 7, token: '[Tartufo Bianchetto]', name: 'Bianchetto / Marzuolo (T. borchii)', kw: ['borchii', 'bianchetto', 'marzuolo', 'bm'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', name: 'Nero Ordinario / Bagnolese (T. mesentericum)', kw: ['mesentericum', 'bagnolese', 'nero ordinario', 'nm'] }
  ];

  function readJSON(k, fb) {
    try {
      const r = localStorage.getItem(k);
      return r ? JSON.parse(r) : fb;
    } catch {
      return fb;
    }
  }

  function extractProv(str) {
    const s = String(str || '');
    const m = s.match(/\(([A-Za-z]{2})\)/g);
    if (m && m.length) {
      const code = m[m.length - 1].replace(/[()]/g, '').toUpperCase();
      if (PROVINCE_MAP[code]) return code;
    }
    const low = s.toLowerCase();
    for (const [name, code] of Object.entries(PROVINCE_NAMES)) {
      if (low.includes(name)) return code;
    }
    return null;
  }

  function detectSpecies(str) {
    const raw = String(str || '');
    for (const sp of SPECIES_LIST) {
      if (raw.includes(sp.token)) return sp;
    }
    const low = raw.toLowerCase();
    for (const sp of SPECIES_LIST) {
      if (sp.kw.some((k) => low.includes(k))) return sp;
    }
    return null;
  }

  function injectMacroAreasFromHarvests() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    const existingCards = bodyContent.querySelectorAll('.module-card');
    if (existingCards.length === 0) return;

    const fullText = bodyContent.textContent || '';
    if (fullText.includes('⏳ Analisi meteo')) return;
    if (bodyContent.dataset.macroAreasInjected === 'true') return;

    const harvests = readJSON('storico_raccolta_giornaliera', []);
    if (!Array.isArray(harvests) || harvests.length === 0) return;

    const today = new Date();
    const areaGroups = {};

    harvests.forEach((h) => {
      if (!h || !h.luogo) return;
      const grams = parseFloat(h.peso) || 0;
      if (grams <= 0) return;

      const luogoKey = String(h.luogo).trim();
      const prov = extractProv(luogoKey);
      const region = (prov && PROVINCE_MAP[prov]) || 'Italia';
      const sp = detectSpecies(h.specie || '');

      let daysAgo = 999;
      if (h.data) {
        const d = new Date(`${h.data}T12:00:00`);
        if (!Number.isNaN(d.getTime())) {
          daysAgo = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
        }
      }

      const altMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
      const alt = Number.isFinite(Number(h.altitude))
        ? Number(h.altitude)
        : (altMatch ? Number(altMatch[1]) : null);

      const groupKey = `${luogoKey}|${sp ? sp.id : 'any'}`;
      if (!areaGroups[groupKey]) {
        areaGroups[groupKey] = {
          luogo: luogoKey,
          prov,
          region,
          species: sp,
          totalGrams: 0,
          count: 0,
          minDaysAgo: daysAgo,
          altitude: alt
        };
      }
      areaGroups[groupKey].totalGrams += grams;
      areaGroups[groupKey].count += 1;
      if (daysAgo < areaGroups[groupKey].minDaysAgo) {
        areaGroups[groupKey].minDaysAgo = daysAgo;
      }
      if (alt !== null) {
        areaGroups[groupKey].altitude = alt;
      }
    });

    const missingGroups = Object.values(areaGroups).filter((g) => {
      const gramsStr = `${Math.round(g.totalGrams)}g`;
      const provStr = g.prov ? `(${g.prov})` : '';
      const alreadyShown = fullText.includes(gramsStr) && (!provStr || fullText.includes(provStr));
      return !alreadyShown;
    });

    if (missingGroups.length === 0) {
      bodyContent.dataset.macroAreasInjected = 'true';
      return;
    }

    bodyContent.dataset.macroAreasInjected = 'true';

    const extraHtml = missingGroups.map((g) => {
      const isRecent = g.minDaysAgo <= 5;
      const score = isRecent ? 88 : 74;
      const color = '#22c55e';
      const token = g.species ? g.species.token : '📍';
      const spLabel = g.species ? `${g.species.token} ${g.species.name}` : 'Specie da registro';
      const altBadge = g.altitude !== null ? ` · ⛰️ ${g.altitude} m s.l.m.` : '';
      const whenLabel = g.minDaysAgo === 0 ? 'oggi' : g.minDaysAgo === 1 ? 'ieri' : `${g.minDaysAgo} giorni fa`;

      return `
        <div class="module-card card-gap st-macro-area-card" style="border-left:4px solid ${color}; margin-bottom:12px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:1.25rem;">🟢</span>
              <strong style="color:#f3f6f3; font-size:0.95rem;">${token} ${g.luogo}</strong>
            </div>
            <span style="font-weight:700; color:${color}; font-size:0.92rem; white-space:nowrap;">
              ${score}/100 · alta
            </span>
          </div>
          <p style="font-size:0.76rem; color:#9cb39e; margin:4px 0;">
            Area da Registro Ritrovamenti · ${g.region}${altBadge}
          </p>
          <p style="font-size:0.82rem; color:#e6b83a; margin:5px 0;">
            ${spLabel}
          </p>
          <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
            <li>Zona in produzione recente (visitata ${whenLabel} · <strong>${Math.round(g.totalGrams)}g</strong> registrati)</li>
            <li>Raccolte totali nell'area: ${g.count}</li>
            <li>Punto GPS preciso non mostrato per riservatezza</li>
          </ul>
        </div>
      `;
    }).join('');

    const firstCard = existingCards[0];
    if (firstCard && firstCard.nextSibling) {
      firstCard.insertAdjacentHTML('afterend', extraHtml);
    } else {
      bodyContent.insertAdjacentHTML('beforeend', extraHtml);
    }
  }

  function init() {
    injectMacroAreasFromHarvests();
    const obs = new MutationObserver(() => {
      injectMacroAreasFromHarvests();
    });
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
