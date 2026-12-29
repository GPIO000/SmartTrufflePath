/**
 * SmartTrufflePath - Estensione Ecologica, Altimetrica (± 500 m) e Inter-Regionale per "Previsione Uscita Tartufi"
 * Si integra in coda a truffle-forecast.js, forecast-harvest-sync.js e forecast-truffle-poi-filter.js
 * senza alterare i moduli ES esistenti.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';
  const EXT_STYLE_ID = 'st-forecast-ecology-ext-style';

  const SPECIES_ECOLOGY = [
    {
      id: 0,
      name: 'Bianco Pregiato (T. magnatum)',
      short: 'Bianco Pregiato',
      maxAlt: 850,
      waterProfile: 'igrofilo',
      rainOpt: [35, 95],
      soilOpt: [0.22, 0.38],
      keys: ['magnatum', 'bianco pregiato', 'tartufo bianco']
    },
    {
      id: 1,
      name: 'Nero Pregiato (T. melanosporum)',
      short: 'Nero Pregiato',
      maxAlt: 1250,
      waterProfile: 'drenante',
      rainOpt: [25, 75],
      soilOpt: [0.15, 0.29],
      keys: ['melanosporum', 'nero pregiato', 'norcia']
    },
    {
      id: 2,
      name: 'Nero Liscio (T. macrosporum)',
      short: 'Nero Liscio',
      maxAlt: 1000,
      waterProfile: 'igrofilo',
      rainOpt: [35, 90],
      soilOpt: [0.22, 0.37],
      keys: ['macrosporum', 'nero liscio']
    },
    {
      id: 3,
      name: 'Nero Brumale (T. brumale)',
      short: 'Nero Brumale',
      maxAlt: 1600,
      waterProfile: 'mesofilo',
      rainOpt: [30, 85],
      soilOpt: [0.18, 0.34],
      keys: ['brumale', 'invernale', 'moscatuto']
    },
    {
      id: 4,
      name: 'Brumale Moscato (T. brumale moschatum)',
      short: 'Brumale Moscato',
      maxAlt: 1600,
      waterProfile: 'mesofilo',
      rainOpt: [30, 85],
      soilOpt: [0.18, 0.34],
      keys: ['moschatum', 'moscato']
    },
    {
      id: 5,
      name: 'Scorzone Estivo (T. aestivum)',
      short: 'Scorzone Estivo',
      maxAlt: 1500,
      waterProfile: 'xerotollerante',
      rainOpt: [20, 70],
      soilOpt: [0.13, 0.27],
      keys: ['aestivum', 'scorzone estivo', 'scorzone']
    },
    {
      id: 6,
      name: 'Uncinato (T. uncinatum)',
      short: 'Uncinato',
      maxAlt: 1600,
      waterProfile: 'mesofilo',
      rainOpt: [30, 80],
      soilOpt: [0.18, 0.32],
      keys: ['uncinatum', 'uncinato']
    },
    {
      id: 7,
      name: 'Bianchetto / Marzuolo (T. borchii)',
      short: 'Bianchetto / Marzuolo',
      maxAlt: 1200,
      waterProfile: 'drenante',
      rainOpt: [25, 75],
      soilOpt: [0.15, 0.29],
      keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      id: 8,
      name: 'Nero Ordinario / Bagnolese (T. mesentericum)',
      short: 'Nero Ordinario',
      maxAlt: 1300,
      waterProfile: 'mesofilo',
      rainOpt: [30, 85],
      soilOpt: [0.19, 0.35],
      keys: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario']
    }
  ];

  const ADJACENT_PROVS = {
    CE: ['IS', 'CB', 'BN', 'AV', 'NA', 'FR', 'LT'],
    IS: ['CE', 'CB', 'AQ', 'CH', 'FR'],
    CB: ['IS', 'CE', 'BN', 'FG', 'CH'],
    BN: ['CE', 'CB', 'AV', 'FG', 'NA'],
    AV: ['CE', 'BN', 'NA', 'SA', 'FG', 'PZ'],
    NA: ['CE', 'BN', 'AV', 'SA'],
    SA: ['NA', 'AV', 'PZ'],
    AQ: ['RI', 'TE', 'PE', 'CH', 'IS', 'FR', 'RM'],
    CH: ['PE', 'AQ', 'IS', 'CB'],
    PE: ['TE', 'AQ', 'CH'],
    TE: ['AP', 'RI', 'AQ', 'PE'],
    FR: ['RM', 'LT', 'CE', 'IS', 'AQ'],
    LT: ['RM', 'FR', 'CE'],
    RI: ['TR', 'PG', 'AP', 'TE', 'AQ', 'RM'],
    PG: ['AR', 'SI', 'VT', 'TR', 'RI', 'AP', 'MC', 'AN', 'PU'],
    TR: ['SI', 'VT', 'RI', 'PG'],
    AR: ['FI', 'SI', 'PG', 'PU', 'FC'],
    SI: ['FI', 'PI', 'GR', 'VT', 'TR', 'PG', 'AR'],
    CN: ['TO', 'AT', 'AL', 'SV', 'IM'],
    AT: ['TO', 'CN', 'AL'],
    AL: ['AT', 'CN', 'SV', 'GE', 'PC', 'PV', 'VC']
  };

  let isRunning = false;
  let debounceTimer = null;
  let observer = null;

  function injectStyle() {
    if (document.getElementById(EXT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = EXT_STYLE_ID;
    style.textContent = `
      .st-forecast-eco-pill {
        display: inline-block;
        margin-top: 6px;
        padding: 3px 8px;
        border-radius: 7px;
        font-size: 0.75rem;
        background: rgba(230, 184, 58, 0.13);
        border: 1px solid rgba(230, 184, 58, 0.38);
        color: #e6b83a;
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
    if (/^\d+$/.test(s)) {
      const idx = parseInt(s, 10);
      return SPECIES_ECOLOGY[idx] || null;
    }
    const low = s.toLowerCase();
    if (low.includes('mesentericum')) return SPECIES_ECOLOGY[8];
    if (low.includes('magnatum')) return SPECIES_ECOLOGY[0];
    if (low.includes('melanosporum')) return SPECIES_ECOLOGY[1];
    if (low.includes('macrosporum')) return SPECIES_ECOLOGY[2];
    if (low.includes('moschatum')) return SPECIES_ECOLOGY[4];
    if (low.includes('brumale')) return SPECIES_ECOLOGY[3];
    if (low.includes('aestivum')) return SPECIES_ECOLOGY[5];
    if (low.includes('uncinatum')) return SPECIES_ECOLOGY[6];
    if (low.includes('borchii') || low.includes('albidum')) return SPECIES_ECOLOGY[7];

    const n = norm(s);
    for (const sp of SPECIES_ECOLOGY) {
      if (sp.keys.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function extractProv(text) {
    const matches = String(text || '').match(/\(([A-Za-z]{2})\)/g);
    if (!matches || !matches.length) return null;
    return matches[matches.length - 1].replace(/[()]/g, '').toUpperCase();
  }

  function areProvsClose(p1, p2) {
    if (!p1 || !p2) return false;
    if (p1 === p2) return true;
    const list1 = ADJACENT_PROVS[p1] || [];
    const list2 = ADJACENT_PROVS[p2] || [];
    return list1.includes(p2) || list2.includes(p1);
  }

  function getActiveLocationContext() {
    const proxySelect = document.getElementById(PROXY_SELECT_ID);
    const nativeSelect = document.getElementById(NATIVE_SELECT_ID);
    const activeSel = proxySelect || nativeSelect;
    const val = activeSel ? activeSel.value : 'current_gps';
    const label = activeSel?.selectedOptions?.[0]?.textContent || '';

    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const pois = readJSON('poi_list', []);

    let altitude = null;
    const manualInput = document.getElementById('st-forecast-altitude-input');
    if (manualInput && manualInput.value !== '' && Number.isFinite(Number(manualInput.value))) {
      altitude = Math.round(Number(manualInput.value));
    } else if (val && Number.isFinite(Number(customAltMap[val]))) {
      altitude = Math.round(Number(customAltMap[val]));
    } else if (val && val.startsWith('poi_')) {
      const idx = parseInt(val.split('_')[1], 10);
      if (pois[idx] && Number.isFinite(Number(pois[idx].altitude))) {
        altitude = Math.round(Number(pois[idx].altitude));
      }
    }

    if (altitude === null && label) {
      const altMatch = label.match(/(\d{2,4})\s*m\b/i);
      if (altMatch) {
        altitude = parseInt(altMatch[1], 10);
      } else {
        const cleanPlace = label.split('·')[0].replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
        if (cleanPlace && Number.isFinite(Number(luoghiAltMap[cleanPlace]))) {
          altitude = Math.round(Number(luoghiAltMap[cleanPlace]));
        }
      }
    }

    const provCode = extractProv(label);
    return { val, label, altitude, provCode };
  }

  function getHarvestAltitude(h, luoghiAltMap) {
    if (Number.isFinite(Number(h?.altitude))) return Math.round(Number(h.altitude));
    const noteMatch = String(h?.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return parseInt(noteMatch[1], 10);
    const place = String(h?.luogo || h?.zona || h?.localita || '').trim();
    if (place && Number.isFinite(Number(luoghiAltMap[place]))) return Math.round(Number(luoghiAltMap[place]));
    return null;
  }

  function evaluateHistoricalEcoAdjustment(speciesObj, locCtx, rawHarvests, luoghiAltMap) {
    const reasons = [];
    let deltaScore = 0;

    if (Number.isFinite(locCtx.altitude)) {
      if (locCtx.altitude > speciesObj.maxAlt) {
        deltaScore -= 24;
        reasons.push(
          `Quota area (${locCtx.altitude} m) oltre il limite ecologico di ${speciesObj.short} (max ${speciesObj.maxAlt} m)`
        );
      } else {
        reasons.push(
          `Quota area (${locCtx.altitude} m) compatibile con ${speciesObj.short} (limite ${speciesObj.maxAlt} m)`
        );
      }
    }

    const positiveSameSpecies = rawHarvests
      .filter((h) => h && (parseFloat(h.peso) || 0) > 0)
      .map((h) => {
        const sp = detectSpecies(h.specie || '');
        const place = String(h.luogo || h.zona || h.localita || '').trim();
        const prov = extractProv(place);
        const alt = getHarvestAltitude(h, luoghiAltMap);
        return { sp, place, prov, alt, grams: parseFloat(h.peso) || 0 };
      })
      .filter((h) => h.sp && h.sp.id === speciesObj.id);

    if (positiveSameSpecies.length > 0 && (!Number.isFinite(locCtx.altitude) || locCtx.altitude <= speciesObj.maxAlt)) {
      let bestBonus = 0;
      let bestText = '';

      positiveSameSpecies.forEach((h) => {
        let deltaAlt = null;
        if (Number.isFinite(locCtx.altitude) && Number.isFinite(h.alt)) {
          deltaAlt = Math.abs(locCtx.altitude - h.alt);
          if (deltaAlt > 500) return;
        }

        const isLocalOrNeighbor = areProvsClose(locCtx.provCode, h.prov);
        const isTightAlt = deltaAlt === null || deltaAlt <= 300;

        let bonus = 4;
        if (isLocalOrNeighbor && isTightAlt) {
          bonus = 10;
        } else if (isLocalOrNeighbor || isTightAlt) {
          bonus = 7;
        }

        if (bonus > bestBonus) {
          bestBonus = bonus;
          const altInfo = deltaAlt !== null ? ` (scarto quota ${deltaAlt} m)` : '';
          const areaInfo = h.place ? ` in ${h.place}` : '';
          bestText = isLocalOrNeighbor
            ? `Storico positivo stesso territorio/confinante${areaInfo}${altInfo}`
            : `Specie attiva in App (forbice ±500 m${areaInfo}${altInfo})`;
        }
      });

      if (bestBonus > 0) {
        deltaScore += bestBonus;
        reasons.push(bestText);
      }
    }

    return { deltaScore, reasons };
  }

  function refineWaterTextInList(ulEl, soilVal, speciesObj) {
    if (!ulEl || !speciesObj) return;
    const items = Array.from(ulEl.querySelectorAll('li'));
    items.forEach((li) => {
      const txt = li.textContent || '';
      if (!/asciutt|secc|umidit[aà]\s+del\s+suolo/i.test(txt)) return;

      if (speciesObj.waterProfile === 'xerotollerante' || speciesObj.waterProfile === 'drenante') {
        if (Number.isFinite(soilVal) && soilVal >= 0.12 && soilVal <= speciesObj.soilOpt[1]) {
          li.textContent = `Suolo ben drenato (${soilVal}), condizione favorevole per ${speciesObj.short}`;
        } else if (Number.isFinite(soilVal) && soilVal > speciesObj.soilOpt[1] + 0.06) {
          li.textContent = `Umidità del suolo elevata (${soilVal}): ${speciesObj.short} predilige terreni più drenanti`;
        } else {
          li.textContent = `Profilo idrico drenante compatibile con ${speciesObj.short}`;
        }
      } else if (Number.isFinite(soilVal) && soilVal < speciesObj.soilOpt[0]) {
        li.textContent = `Deficit idrico del suolo (${soilVal}): ${speciesObj.short} necessita di terreno più fresco`;
      } else if (Number.isFinite(soilVal) && soilVal <= speciesObj.soilOpt[1]) {
        li.textContent = `Umidità del suolo (${soilVal}) nella fascia fresca ottimale per ${speciesObj.short}`;
      }
    });
  }

  function enhanceForecastCards() {
    if (isRunning) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const resultsEl = document.getElementById('truffle-forecast-results');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    if (!resultsEl || !speciesSelect) return;

    const cards = Array.from(resultsEl.querySelectorAll('.module-card'));
    if (cards.length === 0) return;

    const speciesObj = detectSpecies(speciesSelect.value) || detectSpecies(speciesSelect.selectedOptions?.[0]?.textContent || '');
    if (!speciesObj) return;

    const locCtx = getActiveLocationContext();
    const signature = `${speciesObj.id}|${locCtx.val}|${locCtx.altitude ?? 'na'}|${cards.length}`;
    if (resultsEl.dataset.stEcoSignature === signature) return;

    isRunning = true;
    if (observer) observer.disconnect();

    try {
      injectStyle();
      const rawHarvests = readJSON('storico_raccolta_giornaliera', []);
      const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
      const ecoAdj = evaluateHistoricalEcoAdjustment(speciesObj, locCtx, rawHarvests, luoghiAltMap);

      let summaryCard = null;
      let bestDayInfo = null;

      cards.forEach((card) => {
        const headingH3 = card.querySelector('h3');
        if (headingH3 && (headingH3.textContent || '').includes('Giorno più favorevole')) {
          summaryCard = card;
          return;
        }

        const headingH4 = card.querySelector('h4');
        if (!headingH4) return;

        const scoreParagraph = Array.from(card.querySelectorAll('p')).find((p) =>
          /Indice\s+\d+\/100/i.test(p.textContent || '')
        );
        if (!scoreParagraph) return;

        const baseScoreMatch = (scoreParagraph.textContent || '').match(/Indice\s+(\d{1,3})\/100/i);
        if (!baseScoreMatch) return;

        const origScore = card.dataset.stOrigScore
          ? parseInt(card.dataset.stOrigScore, 10)
          : parseInt(baseScoreMatch[1], 10);
        card.dataset.stOrigScore = String(origScore);

        const newScore = Math.max(5, Math.min(98, origScore + ecoAdj.deltaScore));
        const level = newScore >= 70 ? 'alta' : newScore >= 45 ? 'media' : 'bassa';
        const color = newScore >= 70 ? '#22c55e' : newScore >= 45 ? '#f59e0b' : '#ef4444';

        card.style.borderLeftColor = color;
        scoreParagraph.innerHTML = `Indice <strong>${newScore}/100</strong> · probabilità <strong>${level}</strong>`;

        const soilPill = Array.from(card.querySelectorAll('.wm-extra-pill')).find((el) =>
          (el.textContent || '').includes('suolo')
        );
        const soilMatch = soilPill ? (soilPill.textContent || '').match(/suolo\s+([0-9.]+)/i) : null;
        const soilVal = soilMatch ? parseFloat(soilMatch[1]) : NaN;

        const ulEl = card.querySelector('ul');
        refineWaterTextInList(ulEl, soilVal, speciesObj);

        if (ulEl) {
          Array.from(ulEl.querySelectorAll('li[data-st-eco-reason="1"]')).forEach((el) => el.remove());
          ecoAdj.reasons.forEach((reasonText) => {
            const li = document.createElement('li');
            li.dataset.stEcoReason = '1';
            li.textContent = reasonText;
            ulEl.appendChild(li);
          });
        }

        const dayTitle = (headingH4.textContent || '').trim();
        if (!bestDayInfo || newScore > bestDayInfo.score) {
          bestDayInfo = { dayTitle, score: newScore, level, color };
        }
      });

      if (summaryCard && bestDayInfo) {
        summaryCard.style.borderLeftColor = bestDayInfo.color;
        const h3 = summaryCard.querySelector('h3');
        if (h3) {
          h3.textContent = `📈 Giorno più favorevole: ${bestDayInfo.dayTitle}`;
        }
        const firstP = summaryCard.querySelector('p');
        if (firstP) {
          firstP.innerHTML = firstP.innerHTML.replace(
            /Indice\s+<strong>\d+\/100<\/strong>\s*·\s*probabilità\s+<strong>[^<]+<\/strong>/i,
            `Indice <strong>${bestDayInfo.score}/100</strong> · probabilità <strong>${bestDayInfo.level}</strong>`
          );
        }
      }

      resultsEl.dataset.stEcoSignature = signature;
    } finally {
      isRunning = false;
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
    }
  }

  function scheduleRun() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(enhanceForecastCards, 240);
  }

  function init() {
    scheduleRun();
    document.addEventListener('change', () => {
      const resultsEl = document.getElementById('truffle-forecast-results');
      if (resultsEl) delete resultsEl.dataset.stEcoSignature;
      scheduleRun();
    }, true);

    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'st-forecast-altitude-apply') {
        const resultsEl = document.getElementById('truffle-forecast-results');
        if (resultsEl) delete resultsEl.dataset.stEcoSignature;
        scheduleRun();
      }
    }, true);

    observer = new MutationObserver((mutations) => {
      if (isRunning) return;
      const activeView = document.getElementById('active-module-view');
      if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;
      const hasAdded = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);
      if (hasAdded) scheduleRun();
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
