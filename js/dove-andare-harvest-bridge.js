/**
 * SmartTrufflePath - Filtro Legalità Calendario + Ponte Ritrovamenti per Dove Andare Oggi
 * 1. Filtra automaticamente la classifica "Dove Andare Oggi" mostrando ESCLUSIVAMENTE le tartufaie
 *    e le aree produttive la cui specie è legalmente APERTA oggi nella regione di riferimento.
 *    Nasconde ogni card "Fuori periodo" (es. Scorzone Estivo in inverno) e i punti senza specie/calendario chiuso.
 * 2. Integra le macro-aree del Registro Ritrovamenti (es. Massiccio del Matese CE) se aperte oggi.
 * Posizione nel repository: js/dove-andare-harvest-bridge.js e public/js/dove-andare-harvest-bridge.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', region: 'Sicilia' },
    AL: { name: 'alessandria', region: 'Piemonte' },
    AN: { name: 'ancona', region: 'Marche' },
    AO: { name: 'aosta', region: "Valle d'Aosta" },
    AP: { name: 'ascoli piceno', region: 'Marche' },
    AQ: { name: 'aquila', region: 'Abruzzo' },
    AR: { name: 'arezzo', region: 'Toscana' },
    AT: { name: 'asti', region: 'Piemonte' },
    AV: { name: 'avellino', region: 'Campania' },
    BA: { name: 'bari', region: 'Puglia' },
    BG: { name: 'bergamo', region: 'Lombardia' },
    BI: { name: 'biella', region: 'Piemonte' },
    BL: { name: 'belluno', region: 'Veneto' },
    BN: { name: 'benevento', region: 'Campania' },
    BO: { name: 'bologna', region: 'Emilia-Romagna' },
    BR: { name: 'brindisi', region: 'Puglia' },
    BS: { name: 'brescia', region: 'Lombardia' },
    BT: { name: 'barletta', region: 'Puglia' },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige' },
    CA: { name: 'cagliari', region: 'Sardegna' },
    CB: { name: 'campobasso', region: 'Molise' },
    CE: { name: 'caserta', region: 'Campania' },
    CH: { name: 'chieti', region: 'Abruzzo' },
    CL: { name: 'caltanissetta', region: 'Sicilia' },
    CN: { name: 'cuneo', region: 'Piemonte' },
    CO: { name: 'como', region: 'Lombardia' },
    CR: { name: 'cremona', region: 'Lombardia' },
    CS: { name: 'cosenza', region: 'Calabria' },
    CT: { name: 'catania', region: 'Sicilia' },
    CZ: { name: 'catanzaro', region: 'Calabria' },
    EN: { name: 'enna', region: 'Sicilia' },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna' },
    FE: { name: 'ferrara', region: 'Emilia-Romagna' },
    FG: { name: 'foggia', region: 'Puglia' },
    FI: { name: 'firenze', region: 'Toscana' },
    FM: { name: 'fermo', region: 'Marche' },
    FR: { name: 'frosinone', region: 'Lazio' },
    GE: { name: 'genova', region: 'Liguria' },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia' },
    GR: { name: 'grosseto', region: 'Toscana' },
    IM: { name: 'imperia', region: 'Liguria' },
    IS: { name: 'isernia', region: 'Molise' },
    KR: { name: 'crotone', region: 'Calabria' },
    LC: { name: 'lecco', region: 'Lombardia' },
    LE: { name: 'lecce', region: 'Puglia' },
    LI: { name: 'livorno', region: 'Toscana' },
    LO: { name: 'lodi', region: 'Lombardia' },
    LT: { name: 'latina', region: 'Lazio' },
    LU: { name: 'lucca', region: 'Toscana' },
    MB: { name: 'monza', region: 'Lombardia' },
    MC: { name: 'macerata', region: 'Marche' },
    ME: { name: 'messina', region: 'Sicilia' },
    MI: { name: 'milano', region: 'Lombardia' },
    MN: { name: 'mantova', region: 'Lombardia' },
    MO: { name: 'modena', region: 'Emilia-Romagna' },
    MS: { name: 'massa carrara', region: 'Toscana' },
    MT: { name: 'matera', region: 'Basilicata' },
    NA: { name: 'napoli', region: 'Campania' },
    NO: { name: 'novara', region: 'Piemonte' },
    NU: { name: 'nuoro', region: 'Sardegna' },
    OR: { name: 'oristano', region: 'Sardegna' },
    PA: { name: 'palermo', region: 'Sicilia' },
    PC: { name: 'piacenza', region: 'Emilia-Romagna' },
    PD: { name: 'padova', region: 'Veneto' },
    PE: { name: 'pescara', region: 'Abruzzo' },
    PG: { name: 'perugia', region: 'Umbria' },
    PI: { name: 'pisa', region: 'Toscana' },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia' },
    PO: { name: 'prato', region: 'Toscana' },
    PR: { name: 'parma', region: 'Emilia-Romagna' },
    PT: { name: 'pistoia', region: 'Toscana' },
    PU: { name: 'pesaro urbino', region: 'Marche' },
    PV: { name: 'pavia', region: 'Lombardia' },
    PZ: { name: 'potenza', region: 'Basilicata' },
    RA: { name: 'ravenna', region: 'Emilia-Romagna' },
    RC: { name: 'reggio calabria', region: 'Calabria' },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna' },
    RG: { name: 'ragusa', region: 'Sicilia' },
    RI: { name: 'rieti', region: 'Lazio' },
    RM: { name: 'roma', region: 'Lazio' },
    RN: { name: 'rimini', region: 'Emilia-Romagna' },
    RO: { name: 'rovigo', region: 'Veneto' },
    SA: { name: 'salerno', region: 'Campania' },
    SI: { name: 'siena', region: 'Toscana' },
    SO: { name: 'sondrio', region: 'Lombardia' },
    SP: { name: 'la spezia', region: 'Liguria' },
    SR: { name: 'siracusa', region: 'Sicilia' },
    SS: { name: 'sassari', region: 'Sardegna' },
    SU: { name: 'sud sardegna', region: 'Sardegna' },
    SV: { name: 'savona', region: 'Liguria' },
    TA: { name: 'taranto', region: 'Puglia' },
    TE: { name: 'teramo', region: 'Abruzzo' },
    TN: { name: 'trento', region: 'Trentino-Alto Adige' },
    TO: { name: 'torino', region: 'Piemonte' },
    TP: { name: 'trapani', region: 'Sicilia' },
    TR: { name: 'terni', region: 'Umbria' },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia' },
    TV: { name: 'treviso', region: 'Veneto' },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia' },
    VA: { name: 'varese', region: 'Lombardia' },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte' },
    VC: { name: 'vercelli', region: 'Piemonte' },
    VE: { name: 'venezia', region: 'Veneto' },
    VI: { name: 'vicenza', region: 'Veneto' },
    VR: { name: 'verona', region: 'Veneto' },
    VT: { name: 'viterbo', region: 'Lazio' },
    VV: { name: 'vibo valentia', region: 'Calabria' }
  };

  // Ordine preciso: prima i nomi scientifici esatti, poi parole chiave univoche
  const SPECIES_LIST = [
    {
      id: 0,
      token: '[Tartufo Bianco Pregiato]',
      shortName: 'Bianco Pregiato (T. magnatum)',
      exactTerms: ['[tartufo bianco pregiato]', '[tartufo bianco]', 'magnatum', 'bianco pregiato', 'tartufo bianco']
    },
    {
      id: 1,
      token: '[Tartufo Nero Pregiato]',
      shortName: 'Nero Pregiato (T. melanosporum)',
      exactTerms: ['[tartufo nero pregiato]', '[tartufo nero]', 'melanosporum', 'nero pregiato', 'norcia']
    },
    {
      id: 2,
      token: '[Tartufo Nero Liscio]',
      shortName: 'Nero Liscio (T. macrosporum)',
      exactTerms: ['[tartufo nero liscio]', 'macrosporum', 'nero liscio']
    },
    {
      id: 4,
      token: '[Tartufo Brumale Moscato]',
      shortName: 'Brumale Moscato (T. brumale moschatum)',
      exactTerms: ['[tartufo brumale moscato]', 'moschatum', 'brumale moscato']
    },
    {
      id: 3,
      token: '[Tartufo Nero Brumale]',
      shortName: 'Brumale (T. brumale)',
      exactTerms: ['[tartufo nero brumale]', 't. brumale', 'tuber brumale', 'nero brumale', 'moscatuto']
    },
    {
      id: 5,
      token: '[Tartufo Scorzone]',
      shortName: 'Scorzone Estivo (T. aestivum)',
      exactTerms: ['[tartufo scorzone]', 'aestivum', 'scorzone']
    },
    {
      id: 6,
      token: '[Tartufo Uncinato]',
      shortName: 'Uncinato (T. uncinatum)',
      exactTerms: ['[tartufo uncinato]', 'uncinatum', 'uncinato']
    },
    {
      id: 7,
      token: '[Tartufo Bianchetto]',
      shortName: 'Bianchetto / Marzuolo (T. borchii)',
      exactTerms: ['[tartufo bianchetto]', 'borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      id: 8,
      token: '[Tartufo Nero Ordinario]',
      shortName: 'Nero Ordinario / Bagnolese (T. mesentericum)',
      exactTerms: ['[tartufo nero ordinario]', 'mesentericum', 'nero ordinario', 'bagnolese', 'bagnoli']
    }
  ];

  const MESI_IT = {
    gennaio: 1, gen: 1,
    febbraio: 2, feb: 2,
    marzo: 3, mar: 3,
    aprile: 4, apr: 4,
    maggio: 5, mag: 5,
    giugno: 6, giu: 6,
    luglio: 7, lug: 7,
    agosto: 8, ago: 8,
    settembre: 9, set: 9,
    ottobre: 10, ott: 10,
    novembre: 11, nov: 11,
    dicembre: 12, dic: 12
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function normText(s) {
    return String(s || '').toLowerCase().trim();
  }

  function extractProvinceCode(text) {
    const raw = String(text || '');
    const parens = raw.match(/\(([A-Za-z]{2})\)/g);
    if (parens && parens.length > 0) {
      const code = parens[parens.length - 1].replace(/[()]/g, '').toUpperCase();
      if (PROVINCE_ITALIA[code]) return code;
    }
    const lower = normText(raw).replace(/[^a-z0-9àèéìòù]+/gi, ' ');
    for (const [code, info] of Object.entries(PROVINCE_ITALIA)) {
      if (lower.includes(info.name)) return code;
    }
    return null;
  }

  function detectSpecies(rawText) {
    const lower = normText(rawText);
    if (!lower) return null;
    for (const sp of SPECIES_LIST) {
      if (sp.exactTerms.some((term) => lower.includes(term))) {
        return sp;
      }
    }
    return null;
  }

  function extractAltitude(record) {
    if (!record) return null;
    if (Number.isFinite(Number(record.altitude))) return Math.round(Number(record.altitude));
    const m = String(record.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (m) return parseInt(m[1], 10);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});
    if (record.luogo && Number.isFinite(Number(altMap[record.luogo]))) {
      return Math.round(Number(altMap[record.luogo]));
    }
    return null;
  }

  function isDateInLegalPeriod(periodStr, dateObj) {
    if (!periodStr || typeof periodStr !== 'string') return false;
    const segments = periodStr.split(/\s+e\s+|;/i);
    const curMD = (dateObj.getMonth() + 1) * 100 + dateObj.getDate();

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

  function filterOnlyLegallyOpenCards(bodyContent) {
    const cards = Array.from(bodyContent.querySelectorAll('.module-card'));
    let removedCount = 0;

    cards.forEach((card) => {
      const txt = card.textContent || '';
      // Non rimuovere la legenda esplicativa o eventuali avvisi di caricamento/vuoto
      if (txt.includes("Come si calcola l'indice") || txt.includes('Analisi meteo') || txt.includes('Nessuna tartufaia')) {
        return;
      }

      // Nasconde tutte le card che risultano chiuse / fuori periodo / non aperte oggi
      const isClosed = /fuori periodo/i.test(txt)
        || /raccolta chiusa/i.test(txt)
        || /non consentit[ao]/i.test(txt)
        || /periodo chiuso/i.test(txt)
        || /specie non specificata/i.test(txt)
        || /calendario .* non compilato/i.test(txt);

      if (isClosed) {
        card.remove();
        removedCount += 1;
      }
    });

    return removedCount;
  }

  function injectOpenHarvestAreas() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    // Aspetta che il rendering asincrono principale abbia completato il caricamento
    if ((bodyContent.textContent || '').includes('Analisi meteo')) return;

    // 1. Filtra subito tutte le card fuori periodo o non consentite oggi
    filterOnlyLegallyOpenCards(bodyContent);

    if (bodyContent.dataset.harvestBridgeApplied === 'true') {
      ensureEmptyMessageIfNeeded(bodyContent);
      return;
    }

    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const calendari = readJSON('calendari_tartufi_custom', {});
    const today = new Date();
    const existingText = normText(bodyContent.textContent);

    // Raggruppa i ritrovamenti del Registro per Macro-Area + Specie
    const groups = new Map();
    harvestHistory.forEach((h) => {
      if (!h || !h.luogo) return;
      const provCode = extractProvinceCode(h.luogo);
      const spObj = detectSpecies(h.specie);
      if (!provCode || !PROVINCE_ITALIA[provCode] || !spObj) return;

      const regionName = PROVINCE_ITALIA[provCode].region;
      const regionCal = calendari[regionName] || null;
      const legalPeriod = regionCal ? regionCal[spObj.id] : null;

      // Includi l'area del Registro SOLO se la specie è legalmente APERTA oggi nella sua regione
      const isLegalOpen = Boolean(legalPeriod && isDateInLegalPeriod(legalPeriod, today));
      if (!isLegalOpen) return;

      const key = `${normText(h.luogo)}::${spObj.id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          luogo: h.luogo.trim(),
          provCode,
          regionName,
          spObj,
          legalPeriod,
          totalGrams: 0,
          count: 0,
          lastDate: h.data || '',
          altitude: extractAltitude(h)
        });
      }
      const g = groups.get(key);
      g.totalGrams += parseFloat(h.peso) || 0;
      g.count += 1;
      if (h.data && h.data > g.lastDate) g.lastDate = h.data;
      if (!Number.isFinite(g.altitude)) g.altitude = extractAltitude(h);
    });

    const cardsToInsert = [];
    groups.forEach((g) => {
      const alreadyShown = existingText.includes(`${Math.round(g.totalGrams)}g`)
        && existingText.includes(`(${g.provCode.toLowerCase()})`);
      if (alreadyShown) return;

      let daysSince = null;
      if (g.lastDate) {
        const d = new Date(`${g.lastDate}T12:00:00`);
        daysSince = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
      }

      const isRecent = daysSince !== null && daysSince <= 5;
      const score = isRecent ? 82 : 70;
      const whenText = daysSince === 0
        ? 'visitata oggi'
        : daysSince === 1
          ? 'visitata ieri'
          : daysSince !== null
            ? `visitata ${daysSince} giorni fa`
            : 'storico attivo';
      const altBadge = Number.isFinite(g.altitude) ? ` · ⛰️ ${g.altitude} m s.l.m.` : '';

      cardsToInsert.push({
        score,
        html: `
          <div class="module-card card-gap st-harvest-area-card" style="border-left:4px solid #22c55e; margin-bottom:12px;">
            <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:1.25rem;">🟢</span>
                <strong style="color:#f3f6f3; font-size:0.95rem;">${g.spObj.token} ${g.luogo}</strong>
              </div>
              <span style="font-weight:700; color:#22c55e; font-size:0.92rem; white-space:nowrap;">
                ${score}/100 · alta
              </span>
            </div>
            <p style="font-size:0.76rem; color:#9cb39e; margin:4px 0;">
              📒 Area produttiva dal Registro Ritrovamenti${altBadge}
            </p>
            <div class="st-species-inline-row">
              <span>${g.spObj.token}</span>
              <span>${g.spObj.shortName} · <strong>${g.regionName} (${g.provCode})</strong></span>
            </div>
            <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
              <li>Raccolta aperta in ${g.regionName} (${g.legalPeriod})</li>
              <li><strong>Zona in produzione (${whenText} · ${Math.round(g.totalGrams)}g registrati su ${g.count} ${g.count === 1 ? 'uscita' : 'uscite'})</strong></li>
              <li>Area riservata: punto GPS esatto non esposto</li>
            </ul>
          </div>
        `
      });
    });

    bodyContent.dataset.harvestBridgeApplied = 'true';

    if (cardsToInsert.length > 0) {
      cardsToInsert.sort((a, b) => b.score - a.score);
      const legendCard = bodyContent.querySelector('.module-card');
      const wrapper = document.createElement('div');
      wrapper.innerHTML = cardsToInsert.map((c) => c.html).join('');
      if (legendCard && legendCard.nextSibling) {
        bodyContent.insertBefore(wrapper, legendCard.nextSibling);
      } else {
        bodyContent.appendChild(wrapper);
      }
    }

    ensureEmptyMessageIfNeeded(bodyContent);
  }

  function ensureEmptyMessageIfNeeded(bodyContent) {
    const remainingCards = Array.from(bodyContent.querySelectorAll('.module-card')).filter((c) => {
      const t = c.textContent || '';
      return !t.includes("Come si calcola l'indice") && !t.includes('Nessuna tartufaia aperta');
    });

    let emptyNotice = bodyContent.querySelector('.st-no-open-truffles-notice');
    if (remainingCards.length === 0) {
      if (!emptyNotice) {
        emptyNotice = document.createElement('div');
        emptyNotice.className = 'module-card st-no-open-truffles-notice';
        emptyNotice.style.cssText = 'border-left:4px solid #e6b83a; margin-top:10px;';
        emptyNotice.innerHTML = `
          <strong style="color:#e6b83a; display:block; margin-bottom:4px;">📅 Nessuna tartufaia aperta oggi</strong>
          <p style="margin:0; font-size:0.82rem; color:#cbd5cb; line-height:1.45;">
            Le tartufaie salvate riguardano specie attualmente chiuse secondo i calendari regionali impostati (oppure non hanno ancora una specie assegnata).
          </p>
        `;
        bodyContent.appendChild(emptyNotice);
      }
    } else if (emptyNotice) {
      emptyNotice.remove();
    }
  }

  function init() {
    injectOpenHarvestAreas();
    const observer = new MutationObserver(() => {
      injectOpenHarvestAreas();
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
