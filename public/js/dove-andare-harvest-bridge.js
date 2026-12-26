/**
 * SmartTrufflePath - Bridge per Dove Andare Oggi:
 * 1. Mostra ESCLUSIVAMENTE le tartufaie/aree la cui specie risulta legalmente APERTA
 *    e consentita oggi nella regione di appartenenza (escludendo fuori periodo e non compilati).
 * 2. Integra TUTTE le località produttive del Registro Ritrovamenti (storico_raccolta_giornaliera),
 *    anche quelle non presenti nell'elenco POI della mappa, mostrando sempre il nome completo
 *    della località (es. "Massiccio del Matese (CE)") e i relativi grammi/quota.
 * 3. Ordina sempre tutte le schede (punti mappa + località dal registro) dal punteggio più alto
 *    al più basso, utilizzando i token SVG ufficiali [Tartufo ...].
 * Posizione nel repository: js/dove-andare-harvest-bridge.js e public/js/dove-andare-harvest-bridge.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';

  const PROVINCE_TO_REGION = {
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

  const SPECIES_BY_SCIENTIFIC = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', name: 'Bianco Pregiato (T. magnatum)', sci: ['magnatum'], common: ['bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', name: 'Nero Pregiato (T. melanosporum)', sci: ['melanosporum'], common: ['nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', name: 'Nero Liscio (T. macrosporum)', sci: ['macrosporum'], common: ['nero liscio'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', name: 'Brumale Moscato (T. brumale moschatum)', sci: ['moschatum'], common: ['brumale moscato', 'moscato'] },
    { id: 3, token: '[Tartufo Nero Brumale]', name: 'Brumale (T. brumale)', sci: ['brumale'], common: ['nero brumale', 'brumale'] },
    { id: 5, token: '[Tartufo Scorzone]', name: 'Scorzone Estivo (T. aestivum)', sci: ['aestivum'], common: ['scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', name: 'Uncinato (T. uncinatum)', sci: ['uncinatum'], common: ['uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', name: 'Bianchetto / Marzuolo (T. borchii)', sci: ['borchii', 'albidum'], common: ['bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', name: 'Nero Ordinario / Bagnolese (T. mesentericum)', sci: ['mesentericum'], common: ['nero ordinario', 'bagnolese', 'bagnoli'] }
  ];

  const MESI_IT = {
    gennaio: 1, gen: 1, febbraio: 2, feb: 2, marzo: 3, mar: 3,
    aprile: 4, apr: 4, maggio: 5, mag: 5, giugno: 6, giu: 6,
    luglio: 7, lug: 7, agosto: 8, ago: 8, settembre: 9, set: 9,
    ottobre: 10, ott: 10, novembre: 11, nov: 11, dicembre: 12, dic: 12
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9àèéìòù]+/gi, ' ').trim();
  }

  function extractProv(text) {
    const m = String(text || '').match(/\(([A-Za-z]{2})\)/);
    if (m) {
      const code = m[1].toUpperCase();
      if (PROVINCE_TO_REGION[code]) return code;
    }
    return null;
  }

  function detectSpecies(text) {
    const raw = String(text || '');
    const n = norm(raw);
    if (!n) return null;

    for (const sp of SPECIES_BY_SCIENTIFIC) {
      if (raw.includes(sp.token)) return sp;
    }
    for (const sp of SPECIES_BY_SCIENTIFIC) {
      if (sp.sci.some((k) => n.includes(k))) return sp;
    }
    for (const sp of SPECIES_BY_SCIENTIFIC) {
      if (sp.common.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function isPeriodOpenToday(periodStr, today) {
    if (!periodStr || typeof periodStr !== 'string') return false;
    const segments = periodStr.split(/\s+e\s+|;/i);
    const curMD = (today.getMonth() + 1) * 100 + today.getDate();

    for (const seg of segments) {
      const m = seg.match(/(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})\s*[-–a-z\s]+?(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})/i);
      if (!m) continue;
      const d1 = parseInt(m[1], 10);
      const m1Raw = m[2].toLowerCase();
      const m1 = /^\d+$/.test(m1Raw) ? parseInt(m1Raw, 10) : (MESI_IT[m1Raw] || 0);
      const d2 = parseInt(m[3], 10);
      const m2Raw = m[4].toLowerCase();
      const m2 = /^\d+$/.test(m2Raw) ? parseInt(m2Raw, 10) : (MESI_IT[m2Raw] || 0);
      if (!m1 || !m2) continue;

      const startMD = m1 * 100 + d1;
      const endMD = m2 * 100 + d2;
      if (startMD <= endMD) {
        if (curMD >= startMD && curMD <= endMD) return true;
      } else if (curMD >= startMD || curMD <= endMD) {
        return true;
      }
    }
    return false;
  }

  function getHarvestLuogoLabel(record) {
    if (!record || typeof record !== 'object') return '';
    const candidates = [
      record.luogo,
      record.zona,
      record.localita,
      record.area,
      record.comune,
      record.place
    ];
    for (const c of candidates) {
      const clean = String(c || '').trim();
      if (clean && clean !== '__altro__') return clean;
    }
    return '';
  }

  function getHarvestAltitude(record) {
    if (!record) return null;
    if (Number.isFinite(Number(record.altitude))) return Math.round(Number(record.altitude));
    if (Number.isFinite(Number(record.quota))) return Math.round(Number(record.quota));
    const m = String(record.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (m) return parseInt(m[1], 10);
    const luogo = getHarvestLuogoLabel(record);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});
    if (luogo && Number.isFinite(Number(altMap[luogo]))) {
      return Math.round(Number(altMap[luogo]));
    }
    return null;
  }

  function buildHarvestGroupCardHtml(group, today) {
    const { luogoLabel, prov, region, sp, records } = group;
    const totalGrams = records.reduce((s, r) => s + (parseFloat(r.peso) || 0), 0);
    const dates = records.map((r) => r.data).filter(Boolean).sort();
    const lastDateStr = dates[dates.length - 1] || '';

    let daysAgo = null;
    if (lastDateStr) {
      const d = new Date(`${lastDateStr}T12:00:00`);
      daysAgo = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
    }

    const altitudes = records.map(getHarvestAltitude).filter((a) => Number.isFinite(a));
    const maxAlt = altitudes.length ? Math.max(...altitudes) : null;

    let score = 68;
    if (daysAgo !== null && daysAgo <= 5) score += 14;
    else if (daysAgo !== null && daysAgo <= 14) score += 8;
    if (totalGrams >= 500) score += 6;
    score = Math.min(96, score);

    const isHigh = score >= 65;
    const color = isHigh ? '#22c55e' : '#f59e0b';
    const dot = isHigh ? '🟢' : '🟡';
    const levelLabel = isHigh ? 'alta' : 'media';

    const whenText = daysAgo === 0
      ? 'oggi'
      : daysAgo === 1
        ? 'ieri'
        : daysAgo !== null
          ? `${daysAgo} giorni fa`
          : lastDateStr;

    const altSuffix = maxAlt !== null ? ` · ⛰️ ${maxAlt} m s.l.m.` : '';

    return `
      <div class="module-card card-gap st-harvest-area-card" data-st-score="${score}" style="border-left:4px solid ${color}; margin-bottom:12px;">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:1.25rem;">${dot}</span>
            <strong style="color:#f3f6f3; font-size:0.96rem; line-height:1.25;">${sp.token} ${luogoLabel}</strong>
          </div>
          <span style="font-weight:700; color:${color}; font-size:0.92rem; white-space:nowrap;">
            ${score}/100 · ${levelLabel}
          </span>
        </div>
        <p style="font-size:0.78rem; color:#9cb39e; margin:4px 0;">
          📒 Area da Registro Ritrovamenti${altSuffix}
        </p>
        <div class="st-species-inline-row" style="display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#e6b83a; margin:5px 0;">
          <span>${sp.token}</span>
          <span>${sp.name} · <strong>${region}${prov ? ` (${prov})` : ''}</strong></span>
        </div>
        <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
          <li>Raccolta aperta in ${region} (${group.periodStr})</li>
          <li>Zona in produzione (visitata ${whenText} · <strong>${Math.round(totalGrams)}g</strong> registrati su ${records.length} uscit${records.length === 1 ? 'a' : 'e'})</li>
          <li>Area riservata: punto GPS esatto non esposto</li>
        </ul>
      </div>
    `;
  }

  function getCardScore(card) {
    const dataScore = parseInt(card.dataset.stScore || '', 10);
    if (Number.isFinite(dataScore)) return dataScore;
    const m = (card.textContent || '').match(/(\d{1,3})\s*\/\s*100/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function updateDoveAndareCards() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    const cards = Array.from(bodyContent.querySelectorAll('.module-card'));
    if (cards.length === 0) return;
    if (bodyContent.textContent.includes('Analisi meteo, quota')) return;

    const harvests = readJSON('storico_raccolta_giornaliera', []);
    const calendari = readJSON('calendari_tartufi_custom', {});
    const today = new Date();

    // 1. Filtra le card POI esistenti: mantiene la legenda e SOLO le card con raccolta legalmente aperta oggi
    const validPoiCards = [];
    cards.forEach((card) => {
      const txt = card.textContent || '';
      if (txt.includes("Come si calcola l'indice")) return;

      const isClosedOrUnknown =
        txt.includes('Fuori periodo in') ||
        txt.includes('Specie non specificata nel punto') ||
        txt.includes('non compilato per');

      if (isClosedOrUnknown && !card.classList.contains('st-harvest-area-card')) {
        card.remove();
        return;
      }

      if (!card.classList.contains('st-harvest-area-card')) {
        validPoiCards.push(card);
      }
    });

    // Rimuove eventuali vecchie card harvest prima di rigenerarle aggiornate
    bodyContent.querySelectorAll('.st-harvest-area-card').forEach((el) => el.remove());

    // 2. Raggruppa TUTTE le località presenti nel Registro Ritrovamenti (anche se assenti in poi_list)
    const groupsMap = new Map();
    harvests.forEach((h) => {
      if (!h) return;
      const luogoLabel = getHarvestLuogoLabel(h);
      if (!luogoLabel) return;

      const sp = detectSpecies(h.specie || '');
      if (!sp) return;

      const prov = extractProv(luogoLabel);
      const region = (prov && PROVINCE_TO_REGION[prov]) || 'Campania';
      const regCal = calendari[region] || null;
      const periodStr = regCal && regCal[sp.id] ? regCal[sp.id] : '';

      // Mostra solo se legalmente aperta oggi nella regione di quella località
      if (!periodStr || !isPeriodOpenToday(periodStr, today)) return;

      const groupKey = `${norm(luogoLabel)}__${sp.id}`;
      if (!groupsMap.has(groupKey)) {
        groupsMap.set(groupKey, {
          luogoLabel,
          prov,
          region,
          sp,
          periodStr,
          records: []
        });
      }
      groupsMap.get(groupKey).records.push(h);
    });

    // 3. Crea le card per le località del Registro non già rappresentate con lo stesso nome tra i POI
    const harvestCards = [];
    const existingPoiTextsNorm = validPoiCards.map((c) => norm(c.textContent || ''));

    groupsMap.forEach((group) => {
      const cleanLuogoNorm = norm(group.luogoLabel.replace(/\([A-Za-z]{2}\)/g, ''));
      const alreadyPresentWithSameName = cleanLuogoNorm.length >= 4 &&
        existingPoiTextsNorm.some((t) => t.includes(cleanLuogoNorm));
      if (alreadyPresentWithSameName) return;

      const wrap = document.createElement('div');
      wrap.innerHTML = buildHarvestGroupCardHtml(group, today).trim();
      if (wrap.firstElementChild) {
        harvestCards.push(wrap.firstElementChild);
      }
    });

    // 4. Ordina insieme POI della mappa + Località dal Registro Ritrovamenti dal punteggio più alto al più basso
    const allResultCards = [...validPoiCards, ...harvestCards];
    allResultCards.sort((a, b) => getCardScore(b) - getCardScore(a));

    const legendCard = Array.from(bodyContent.querySelectorAll('.module-card')).find((c) =>
      (c.textContent || '').includes("Come si calcola l'indice")
    );
    const emptyMsg = document.getElementById('st-dove-no-open-msg');

    if (allResultCards.length === 0) {
      if (!emptyMsg) {
        const msg = document.createElement('div');
        msg.id = 'st-dove-no-open-msg';
        msg.className = 'module-card';
        msg.style.cssText = 'border-left:4px solid #f59e0b; margin-top:12px;';
        msg.innerHTML = `
          <strong style="color:#f3f6f3;">⚠️ Nessuna varietà aperta oggi per i punti e i ritrovamenti salvati</strong>
          <p style="font-size:0.82rem; color:#cbd5cb; margin:6px 0 0 0;">
            Le specie associate alle tue tartufaie e ai tuoi ritrovamenti risultano attualmente chiuse nei rispettivi calendari regionali.
          </p>
        `;
        if (legendCard && legendCard.nextSibling) {
          bodyContent.insertBefore(msg, legendCard.nextSibling);
        } else {
          bodyContent.appendChild(msg);
        }
      }
      return;
    }

    if (emptyMsg) emptyMsg.remove();

    let insertAnchor = legendCard ? legendCard.nextSibling : bodyContent.firstChild;
    allResultCards.forEach((card) => {
      bodyContent.insertBefore(card, insertAnchor);
    });
  }

  function init() {
    updateDoveAndareCards();
    const observer = new MutationObserver(() => {
      updateDoveAndareCards();
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
