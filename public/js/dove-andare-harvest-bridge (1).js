/**
 * SmartTrufflePath - Dove Andare Oggi (Bridge + Filtro Legale + Registro Ritrovamenti)
 * 1. Mostra esclusivamente le tartufaie e le aree la cui specie e' legalmente aperta alla data odierna
 *    E che hanno almeno un ritrovamento positivo registrato (peso > 0) nel Registro Ritrovamenti.
 * 2. Integra in Dove Andare Oggi sia i punti GPS mappati sia le localita' produttive dal Registro Ritrovamenti
 *    (es. Massiccio del Matese (CE)) mantenendo in chiaro il nome della localita' senza esporre coordinate esatte.
 * 3. Calcola il punteggio 0-100 premiando freschezza del ritrovamento e quantitativo raccolto, ordinando
 *    dall'indice piu' alto al piu' basso.
 * Posizione nel repository: js/dove-andare-harvest-bridge.js e public/js/dove-andare-harvest-bridge.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const BRIDGE_STYLE_ID = 'st-dove-andare-bridge-style';

  const SPECIES_DEF = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', badge: 'BP', name: 'Bianco Pregiato (T. magnatum)', keys: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', badge: 'NP', name: 'Nero Pregiato (T. melanosporum)', keys: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', badge: 'NL', name: 'Nero Liscio (T. macrosporum)', keys: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', badge: 'BR', name: 'Brumale (T. brumale)', keys: ['brumale', 'moscatuto'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', badge: 'MO', name: 'Brumale Moscato (T. brumale moschatum)', keys: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', badge: 'SE', name: 'Scorzone Estivo (T. aestivum)', keys: ['aestivum', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', badge: 'UN', name: 'Uncinato (T. uncinatum)', keys: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', badge: 'BM', name: 'Bianchetto / Marzuolo (T. borchii)', keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', badge: 'NM', name: 'Nero Ordinario / Bagnolese (T. mesentericum)', keys: ['mesentericum', 'bagnolese', 'bagnoli', 'nero ordinario'] }
  ];

  const PROV_TO_REGION = {
    AG: 'Sicilia', AL: 'Piemonte', AN: 'Marche', AO: "Valle d'Aosta", AP: 'Marche', AQ: 'Abruzzo',
    AR: 'Toscana', AT: 'Piemonte', AV: 'Campania', BA: 'Puglia', BG: 'Lombardia', BI: 'Piemonte',
    BL: 'Veneto', BN: 'Campania', BO: 'Emilia-Romagna', BR: 'Puglia', BS: 'Lombardia', BT: 'Puglia',
    BZ: 'Trentino-Alto Adige', CA: 'Sardegna', CB: 'Molise', CE: 'Campania', CH: 'Abruzzo',
    CL: 'Sicilia', CN: 'Piemonte', CO: 'Lombardia', CR: 'Lombardia', CS: 'Calabria', CT: 'Sicilia',
    CZ: 'Calabria', EN: 'Sicilia', FC: 'Emilia-Romagna', FE: 'Emilia-Romagna', FG: 'Puglia',
    FI: 'Toscana', FM: 'Marche', FR: 'Lazio', GE: 'Liguria', GO: 'Friuli-Venezia Giulia',
    GR: 'Toscana', IM: 'Liguria', IS: 'Molise', KR: 'Calabria', LC: 'Lombardia', LE: 'Puglia',
    LI: 'Toscana', LO: 'Lombardia', LT: 'Lazio', LU: 'Toscana', MB: 'Lombardia', MC: 'Marche',
    ME: 'Sicilia', MI: 'Lombardia', MN: 'Lombardia', MO: 'Emilia-Romagna', MS: 'Toscana',
    MT: 'Basilicata', NA: 'Campania', NO: 'Piemonte', NU: 'Sardegna', OR: 'Sardegna',
    PA: 'Sicilia', PC: 'Emilia-Romagna', PD: 'Veneto', PE: 'Abruzzo', PG: 'Umbria', PI: 'Toscana',
    PN: 'Friuli-Venezia Giulia', PO: 'Toscana', PR: 'Emilia-Romagna', PT: 'Toscana', PU: 'Marche',
    PV: 'Lombardia', PZ: 'Basilicata', RA: 'Emilia-Romagna', RC: 'Calabria', RE: 'Emilia-Romagna',
    RG: 'Sicilia', RI: 'Lazio', RM: 'Lazio', RN: 'Emilia-Romagna', RO: 'Veneto', SA: 'Campania',
    SI: 'Toscana', SO: 'Lombardia', SP: 'Liguria', SR: 'Sicilia', SS: 'Sardegna', SU: 'Sardegna',
    SV: 'Liguria', TA: 'Puglia', TE: 'Abruzzo', TN: 'Trentino-Alto Adige', TO: 'Piemonte',
    TP: 'Sicilia', TR: 'Umbria', TS: 'Friuli-Venezia Giulia', TV: 'Veneto', UD: 'Friuli-Venezia Giulia',
    VA: 'Lombardia', VB: 'Piemonte', VC: 'Piemonte', VE: 'Veneto', VI: 'Veneto', VR: 'Veneto',
    VT: 'Lazio', VV: 'Calabria'
  };

  const MESI_IT = {
    gennaio: 1, gen: 1, febbraio: 2, feb: 2, marzo: 3, mar: 3, aprile: 4, apr: 4,
    maggio: 5, mag: 5, giugno: 6, giu: 6, luglio: 7, lug: 7, agosto: 8, ago: 8,
    settembre: 9, set: 9, ottobre: 10, ott: 10, novembre: 11, nov: 11, dicembre: 12, dic: 12
  };

  let isProcessing = false;
  let debounceTimer = null;
  let observer = null;

  function injectStyle() {
    if (document.getElementById(BRIDGE_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = BRIDGE_STYLE_ID;
    style.textContent = `
      .st-bridge-icon-slot {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        vertical-align: middle;
      }
      .st-bridge-title-text {
        color: #f3f6f3;
        font-size: 0.95rem;
        font-weight: 700;
        line-height: 1.3;
      }
    `;
    document.head.appendChild(style);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9àèéìòù]+/gi, ' ').trim();
  }

  function detectSpecies(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    for (const sp of SPECIES_DEF) {
      if (s === sp.token || s.includes(sp.token) || s === sp.badge) return sp;
    }
    const low = s.toLowerCase();
    if (low.includes('mesentericum')) return SPECIES_DEF[8];
    if (low.includes('magnatum')) return SPECIES_DEF[0];
    if (low.includes('melanosporum')) return SPECIES_DEF[1];
    if (low.includes('macrosporum')) return SPECIES_DEF[2];
    if (low.includes('moschatum')) return SPECIES_DEF[4];
    if (low.includes('brumale')) return SPECIES_DEF[3];
    if (low.includes('aestivum')) return SPECIES_DEF[5];
    if (low.includes('uncinatum')) return SPECIES_DEF[6];
    if (low.includes('borchii') || low.includes('albidum')) return SPECIES_DEF[7];

    const n = norm(s);
    for (const sp of SPECIES_DEF) {
      if (sp.keys.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function extractProv(text) {
    const m = String(text || '').match(/\(([A-Za-z]{2})\)/);
    if (m) {
      const code = m[1].toUpperCase();
      if (PROV_TO_REGION[code]) return code;
    }
    return null;
  }

  function isDateInPeriod(periodStr, dateObj) {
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

  function getHarvestPlace(h) {
    if (!h || typeof h !== 'object') return '';
    return String(h.luogo || h.zona || h.localita || h.area || h.comune || '').trim();
  }

  function getHarvestAltitude(h, altMap) {
    if (Number.isFinite(Number(h?.altitude))) return Math.round(Number(h.altitude));
    const noteMatch = String(h?.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return parseInt(noteMatch[1], 10);
    const place = getHarvestPlace(h);
    if (place && Number.isFinite(Number(altMap[place]))) return Math.round(Number(altMap[place]));
    return null;
  }

  function applyDoveAndareBridge() {
    if (isProcessing) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    const existingCards = Array.from(bodyContent.querySelectorAll('.module-card'));
    if (existingCards.some((c) => (c.textContent || '').includes('Analisi meteo') || (c.textContent || '').includes('Incrocio ritrovamenti reali'))) return;
    if (bodyContent.dataset.doveBridgeDone === '1') return;

    isProcessing = true;
    if (observer) observer.disconnect();

    try {
      injectStyle();
      const today = new Date();
      const calendari = readJSON('calendari_tartufi_custom', {});
      const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
      const altMap = readJSON(ALTITUDE_MAP_KEY, {});

      // 1. Filtra le card POI esistenti mantenendo SOLO quelle legalmente aperte E con ritrovamento reale
      existingCards.forEach((card) => {
        if (card.dataset.stHarvestBridgeCard === '1') return;
        const txt = card.textContent || '';
        if (txt.includes("Come si calcola l'indice")) return;

        const isClosed = /fuori periodo|specie non specificata|calendario .* non compilato/i.test(txt);
        const isOpen = /raccolta aperta in/i.test(txt);
        const hasNoHarvest = /nessun ritrovamento (recente )?registrato/i.test(txt);
        if (isClosed || !isOpen || hasNoHarvest) {
          card.remove();
        }
      });

      // 2. Raggruppa le localita' produttive dal Registro Ritrovamenti (solo peso > 0 e specie aperta)
      const groups = new Map();
      harvestHistory.forEach((h) => {
        if (!h) return;
        const peso = parseFloat(h.peso) || 0;
        if (peso <= 0) return;

        const place = getHarvestPlace(h);
        if (!place) return;
        const sp = detectSpecies(h.specie || '');
        if (!sp) return;

        const prov = extractProv(place);
        const region = (prov && PROV_TO_REGION[prov]) || 'Campania';
        const periodStr = calendari[region]?.[sp.id] || '';
        if (!isDateInPeriod(periodStr, today)) return;

        const key = `${norm(place)}_${sp.id}`;
        if (!groups.has(key)) {
          groups.set(key, {
            place,
            prov,
            region,
            periodStr,
            species: sp,
            totalGrams: 0,
            count: 0,
            latestDate: '',
            altitude: null
          });
        }
        const g = groups.get(key);
        g.totalGrams += peso;
        g.count += 1;
        if (h.data && h.data > g.latestDate) g.latestDate = h.data;
        const alt = getHarvestAltitude(h, altMap);
        if (Number.isFinite(alt)) g.altitude = alt;
      });

      const remainingCards = Array.from(bodyContent.querySelectorAll('.module-card')).filter(
        (c) => !(c.textContent || '').includes("Come si calcola l'indice")
      );
      const remainingTextNorm = norm(remainingCards.map((c) => c.textContent || '').join(' '));

      const bridgeCardsData = [];
      groups.forEach((g) => {
        if (g.totalGrams <= 0) return;
        const coreNorm = norm(g.place.replace(/\([A-Za-z]{2}\)/g, ''));
        const alreadyShown = coreNorm && remainingTextNorm.includes(coreNorm) && remainingTextNorm.includes(norm(g.species.name.split('(')[0]));
        if (alreadyShown) return;

        let daysAgo = null;
        if (g.latestDate) {
          const d = new Date(`${g.latestDate}T12:00:00`);
          daysAgo = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
        }

        const yieldBonus = g.totalGrams >= 500 ? 5 : g.totalGrams >= 150 ? 3 : 1;
        const countBonus = Math.min(4, Math.max(0, (g.count - 1) * 2));
        const baseScore = daysAgo !== null && daysAgo <= 5 ? 79 : 70;
        const score = Math.min(96, baseScore + yieldBonus + countBonus);
        const level = score >= 65 ? 'alta' : 'media';
        const emoji = score >= 65 ? '🟢' : '🟡';
        const borderColor = score >= 65 ? '#22c55e' : '#f59e0b';

        const whenLabel = daysAgo === 0 ? 'oggi' : daysAgo === 1 ? 'ieri' : daysAgo !== null ? `${daysAgo} giorni fa` : 'di recente';
        const altLabel = Number.isFinite(g.altitude) ? ` · ⛰️ ${g.altitude} m s.l.m.` : '';
        const provLabel = g.prov ? ` (${g.prov})` : '';

        bridgeCardsData.push({
          score,
          html: `
            <div class="module-card card-gap" data-st-harvest-bridge-card="1" data-st-score="${score}" style="border-left:4px solid ${borderColor}; margin-bottom:12px;">
              <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
                <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                  <span style="font-size:1.25rem; flex-shrink:0;">${emoji}</span>
                  <span class="st-bridge-icon-slot">${g.species.token}</span>
                  <span class="st-bridge-title-text">${g.place}</span>
                </div>
                <span style="font-weight:700; color:${borderColor}; font-size:0.92rem; white-space:nowrap;">
                  ${score}/100 · ${level}
                </span>
              </div>
              <p style="font-size:0.76rem; color:#9cb39e; margin:5px 0;">
                📒 Area produttiva dal Registro Ritrovamenti${altLabel}
              </p>
              <div style="display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#e6b83a; margin:5px 0;">
                <span class="st-bridge-icon-slot">${g.species.token}</span>
                <span>${g.species.name} · <strong>${g.region}${provLabel}</strong></span>
              </div>
              <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
                <li>Raccolta aperta in ${g.region} (${g.periodStr})</li>
                <li>Zona in produzione (visitata ${whenLabel} · ${Math.round(g.totalGrams)}g registrati su ${g.count} ${g.count === 1 ? 'uscita' : 'uscite'})</li>
                <li>Area riservata: punto GPS esatto non esposto</li>
              </ul>
            </div>
          `
        });
      });

      const legendCard = Array.from(bodyContent.querySelectorAll('.module-card')).find((c) =>
        (c.textContent || '').includes("Come si calcola l'indice")
      );

      if (bridgeCardsData.length > 0) {
        const temp = document.createElement('div');
        temp.innerHTML = bridgeCardsData.map((b) => b.html).join('');
        const newNodes = Array.from(temp.children);
        let anchor = legendCard || bodyContent.querySelector('p');
        newNodes.forEach((node) => {
          if (anchor && anchor.parentNode === bodyContent) {
            anchor.insertAdjacentElement('afterend', node);
            anchor = node;
          } else {
            bodyContent.appendChild(node);
          }
        });
      }

      // 3. Ordina tutte le card valide dal punteggio piu' alto al piu' basso
      const allOpenCards = Array.from(bodyContent.querySelectorAll('.module-card')).filter(
        (c) => !(c.textContent || '').includes("Come si calcola l'indice") && !c.dataset.stEmptyNotice
      );

      if (allOpenCards.length > 1) {
        const getScore = (el) => {
          if (el.dataset.stScore) return parseInt(el.dataset.stScore, 10) || 0;
          const m = (el.textContent || '').match(/(\d{1,3})\s*\/\s*100/);
          return m ? parseInt(m[1], 10) : 0;
        };
        allOpenCards.sort((a, b) => getScore(b) - getScore(a));
        let anchor = legendCard || bodyContent.querySelector('p');
        allOpenCards.forEach((card) => {
          if (anchor && anchor.parentNode === bodyContent) {
            anchor.insertAdjacentElement('afterend', card);
            anchor = card;
          }
        });
      } else if (allOpenCards.length === 0 && !bodyContent.querySelector('[data-st-empty-notice="1"]')) {
        const emptyBox = document.createElement('div');
        emptyBox.className = 'module-card';
        emptyBox.dataset.stEmptyNotice = '1';
        emptyBox.innerHTML = `
          <p style="margin:0; color:#e6b83a; font-weight:700;">⚠️ Nessun punto con ritrovamenti attivi oggi</p>
          <p style="margin:6px 0 0 0; font-size:0.82rem; color:#cbd5cb;">
            In <strong>Dove Andare Oggi</strong> compaiono solo le tartufaie e le aree che hanno almeno un ritrovamento positivo nel <strong>Registro Ritrovamenti</strong> per una specie legalmente aperta oggi nella relativa regione.
          </p>
        `;
        bodyContent.appendChild(emptyBox);
      }

      bodyContent.dataset.doveBridgeDone = '1';
    } finally {
      isProcessing = false;
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
    }
  }

  function scheduleRun() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(applyDoveAndareBridge, 180);
  }

  function init() {
    scheduleRun();
    document.addEventListener('click', scheduleRun, true);
    document.addEventListener('change', scheduleRun, true);

    observer = new MutationObserver((mutations) => {
      if (isProcessing) return;
      const activeView = document.getElementById('active-module-view');
      if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;
      const hasAddedElements = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);
      if (hasAddedElements) scheduleRun();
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
