/**
 * SmartTrufflePath - Estensione Ecologica, Altimetrica (± 500 m), Idrica e Termica Specie-Specifica
 * per "Previsione Uscita Tartufi"
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';

    const SPECIES_ECOLOGY = [
    { id: 0, short: 'Bianco Pregiato', minAlt: 80, optAlt: '150–650 m', maxAlt: 850, water: 'igrofilo', rainMin: 35, rainMax: 95, soilOpt: [0.22, 0.38], soilMax: 0.43, tempOptMin: 7, tempOptMax: 16, tempTolMin: 3, tempTolMax: 20, keys: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, short: 'Nero Pregiato', minAlt: 200, optAlt: '350–950 m', maxAlt: 1250, water: 'drenante', rainMin: 25, rainMax: 75, soilOpt: [0.13, 0.27], soilMax: 0.32, tempOptMin: 3, tempOptMax: 13, tempTolMin: 0, tempTolMax: 17, keys: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, short: 'Nero Liscio', minAlt: 100, optAlt: '200–750 m', maxAlt: 1000, water: 'igrofilo', rainMin: 35, rainMax: 90, soilOpt: [0.22, 0.39], soilMax: 0.44, tempOptMin: 8, tempOptMax: 18, tempTolMin: 4, tempTolMax: 22, keys: ['macrosporum', 'nero liscio'] },
    { id: 3, short: 'Nero Brumale', minAlt: 250, optAlt: '450–1200 m', maxAlt: 1600, water: 'mesofilo', rainMin: 30, rainMax: 85, soilOpt: [0.18, 0.35], soilMax: 0.41, tempOptMin: 2, tempOptMax: 12, tempTolMin: -1, tempTolMax: 17, keys: ['brumale', 'invernale', 'moscatuto'] },
    { id: 4, short: 'Brumale Moscato', minAlt: 250, optAlt: '450–1200 m', maxAlt: 1600, water: 'mesofilo', rainMin: 30, rainMax: 85, soilOpt: [0.18, 0.35], soilMax: 0.41, tempOptMin: 2, tempOptMax: 12, tempTolMin: -1, tempTolMax: 17, keys: ['moschatum', 'moscato'] },
    { id: 5, short: 'Scorzone Estivo', minAlt: 100, optAlt: '300–1100 m', maxAlt: 1500, water: 'xerotollerante', rainMin: 20, rainMax: 70, soilOpt: [0.11, 0.25], soilMax: 0.32, tempOptMin: 14, tempOptMax: 25, tempTolMin: 9, tempTolMax: 29, keys: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, short: 'Uncinato', minAlt: 300, optAlt: '500–1250 m', maxAlt: 1600, water: 'mesofilo', rainMin: 30, rainMax: 80, soilOpt: [0.18, 0.33], soilMax: 0.39, tempOptMin: 7, tempOptMax: 17, tempTolMin: 3, tempTolMax: 21, keys: ['uncinatum', 'uncinato'] },
    { id: 7, short: 'Bianchetto / Marzuolo', minAlt: 50, optAlt: '150–850 m', maxAlt: 1200, water: 'drenante', rainMin: 25, rainMax: 75, soilOpt: [0.13, 0.27], soilMax: 0.34, tempOptMin: 4, tempOptMax: 14, tempTolMin: 1, tempTolMax: 18, keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, short: 'Nero Ordinario', minAlt: 250, optAlt: '450–1050 m', maxAlt: 1300, water: 'mesofilo', rainMin: 30, rainMax: 85, soilOpt: [0.19, 0.37], soilMax: 0.43, tempOptMin: 6, tempOptMax: 16, tempTolMin: 2, tempTolMax: 20, keys: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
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
    if (/^\d+$/.test(s)) return SPECIES_ECOLOGY[parseInt(s, 10)] || null;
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
    return SPECIES_ECOLOGY.find((sp) => sp.keys.some((k) => n.includes(k))) || null;
  }

  function extractProv(text) {
    const matches = String(text || '').match(/\(([A-Za-z]{2})\)/g);
    return matches && matches.length ? matches[matches.length - 1].replace(/[()]/g, '').toUpperCase() : null;
  }

  function areProvsClose(p1, p2) {
    if (!p1 || !p2) return false;
    if (p1 === p2) return true;
    return (ADJACENT_PROVS[p1] || []).includes(p2) || (ADJACENT_PROVS[p2] || []).includes(p1);
  }
  function getActiveLocationContext() {
    const activeSel = document.getElementById(PROXY_SELECT_ID) || document.getElementById(NATIVE_SELECT_ID);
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
      if (pois[idx] && Number.isFinite(Number(pois[idx].altitude))) altitude = Math.round(Number(pois[idx].altitude));
    }

        if (altitude === null && label) {
      const altMatch = label.match(/(\d{2,4})\s*m\b/i);
      if (altMatch) {
        altitude = parseInt(altMatch[1], 10);
      } else {
        const cleanFull = label.split('·')[0].replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
        const cleanNoProv = cleanFull.replace(/\([A-Za-z]{2}\)/g, '').trim();
        if (cleanFull && Number.isFinite(Number(luoghiAltMap[cleanFull]))) {
          altitude = Math.round(Number(luoghiAltMap[cleanFull]));
        } else if (cleanNoProv && Number.isFinite(Number(luoghiAltMap[cleanNoProv]))) {
          altitude = Math.round(Number(luoghiAltMap[cleanNoProv]));
        }
      }
    }

      const isGenericArea = Boolean(val && !val.startsWith('poi_') && val !== 'current_gps');
    return { val, label, altitude, provCode: extractProv(label), isGenericArea };
    
  }

  function getHarvestAltitude(h, luoghiAltMap) {
    if (Number.isFinite(Number(h?.altitude))) return Math.round(Number(h.altitude));
    const noteMatch = String(h?.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return parseInt(noteMatch[1], 10);
    const place = String(h?.luogo || h?.zona || h?.localita || '').trim();
    return place && Number.isFinite(Number(luoghiAltMap[place])) ? Math.round(Number(luoghiAltMap[place])) : null;
  }

  function evaluateSpeciesHydricBalance(sp, soilVal, rain15Val) {
    if (!sp || !Number.isFinite(soilVal)) return { delta: 0, text: '' };
    const [minSoil, maxSoil] = sp.soilOpt;

    if (sp.water === 'igrofilo') {
      if (soilVal > sp.soilMax) return { delta: -8, text: `Rischio ristagno idrico (${soilVal}): anche ${sp.short} soffre asfissia oltre ${sp.soilMax}` };
      if (soilVal < minSoil) {
        const d = Number.isFinite(rain15Val) && rain15Val >= sp.rainMin ? -3 : -8;
        return { delta: d, text: `Deficit idrico nel suolo (${soilVal}): ${sp.short} richiede terreno fresco (${minSoil}–${maxSoil})` };
      }
      return { delta: 6, text: `Riserva idrica del suolo ottimale (${soilVal}) per specie igrofila (${sp.short})` };
    }

    if (sp.water === 'xerotollerante' || sp.water === 'drenante') {
      if (soilVal > sp.soilMax) {
        return { delta: sp.id === 1 ? -12 : -9, text: `Eccesso idrico (${soilVal}): ${sp.short} richiede suoli calcarei ben drenati e teme i ristagni` };
      }
      if (soilVal >= minSoil && soilVal <= maxSoil) return { delta: 8, text: `Suolo ben drenato e aerato (${soilVal}), ideale per ${sp.short} (${minSoil}–${maxSoil})` };
      if (soilVal < minSoil) return { delta: 2, text: `Suolo asciutto (${soilVal}): ben tollerato da ${sp.short}, non penalizzante` };
      return { delta: -3, text: `Umidità del suolo leggermente elevata (${soilVal}) per ${sp.short}` };
    }

    if (soilVal > sp.soilMax) return { delta: -6, text: `Umidità eccessiva (${soilVal}): rischio ristagno anche per ${sp.short}` };
    if (soilVal < minSoil) return { delta: -5, text: `Suolo troppo asciutto (${soilVal}) per l'equilibrio mesofilo di ${sp.short}` };
    if (Number.isFinite(rain15Val) && rain15Val > sp.rainMax + 35) return { delta: -3, text: `Piogge abbondanti (${rain15Val} mm): verificare drenaggio per ${sp.short}` };
    return { delta: 5, text: `Equilibrio idrico mesofilo ottimale (${soilVal}) per ${sp.short}` };
  }

  function evaluateSpeciesThermalBalance(sp, tempVal) {
    if (!sp || !Number.isFinite(tempVal)) return { delta: 0, text: '' };
    const optMin = sp.tempOptMin;
    const optMax = sp.tempOptMax;
    const tolMin = sp.tempTolMin;
    const tolMax = sp.tempTolMax;
    
    if (tempVal >= optMin && tempVal <= optMax) {
      return {
        delta: 6,
        text: `Temperatura ottimale (${tempVal.toFixed(1)}°C) per la maturazione di ${sp.short} (${optMin}–${optMax}°C)`
      };
    }
    if (tempVal >= tolMin && tempVal < optMin) {
      return {
        delta: 2,
        text: `Temperatura fresca tollerata (${tempVal.toFixed(1)}°C): preferire ore centrali e versanti esposti per ${sp.short}`
      };
    }
    if (tempVal > optMax && tempVal <= tolMax) {
      return {
        delta: 1,
        text: `Temperatura mite/alta (${tempVal.toFixed(1)}°C): preferire fondovalle o boschi ombrosi per ${sp.short}`
      };
    }
    if (tempVal < tolMin) {
      return {
        delta: -7,
        text: `Rischio freddo/gelo (${tempVal.toFixed(1)}°C < ${tolMin}°C): emissione profumo rallentata per ${sp.short}`
      };
    }
    return {
      delta: -6,
      text: `Caldo eccessivo (${tempVal.toFixed(1)}°C > ${tolMax}°C) per ${sp.short}`
    };
  }
  function evaluateEcoAdjustment(speciesObj, locCtx, rawHarvests, luoghiAltMap, soilVal, rain15Val, tempVal) {
    const reasons = [];
    let deltaScore = 0;

        if (Number.isFinite(locCtx.altitude)) {
      if (locCtx.altitude > speciesObj.maxAlt) {
        if (locCtx.isGenericArea) {
          reasons.push(
            `Comprensorio ampio (${locCtx.altitude} m in quota): per ${speciesObj.short} scendere nella fascia ${speciesObj.optAlt} (max ${speciesObj.maxAlt} m)`
          );
        } else {
          deltaScore -= 24;
          reasons.push(
            `Quota punto (${locCtx.altitude} m) oltre il limite ecologico di ${speciesObj.short} (max ${speciesObj.maxAlt} m)`
          );
        }
      } else if (locCtx.isGenericArea && locCtx.altitude < speciesObj.minAlt) {
        reasons.push(
          `Quota area (${locCtx.altitude} m) bassa per ${speciesObj.short}: salire nella fascia ${speciesObj.optAlt}`
        );
      } else {
        reasons.push(
          `Quota area (${locCtx.altitude} m) compatibile con ${speciesObj.short} (fascia ideale ${speciesObj.optAlt}, max ${speciesObj.maxAlt} m)`
        );
      }
    } else if (locCtx.isGenericArea) {
      reasons.push(
        `Fascia altimetrica consigliata nel comprensorio per ${speciesObj.short}: ${speciesObj.optAlt} (max ${speciesObj.maxAlt} m)`
      );
    }

    const hydric = evaluateSpeciesHydricBalance(speciesObj, soilVal, rain15Val);
    deltaScore += hydric.delta;

    const thermal = evaluateSpeciesThermalBalance(speciesObj, tempVal);
    deltaScore += thermal.delta;

    const sameSp = rawHarvests
      .filter((h) => h && (parseFloat(h.peso) || 0) > 0)
      .map((h) => ({
        sp: detectSpecies(h.specie || ''),
        place: String(h.luogo || h.zona || h.localita || '').trim(),
        prov: extractProv(h.luogo || h.zona || h.localita || ''),
        alt: getHarvestAltitude(h, luoghiAltMap)
      }))
      .filter((h) => h.sp && h.sp.id === speciesObj.id);

    if (sameSp.length > 0 && (!Number.isFinite(locCtx.altitude) || locCtx.altitude <= speciesObj.maxAlt)) {
      let bestBonus = 0;
      let bestText = '';
      sameSp.forEach((h) => {
        let deltaAlt = null;
        if (Number.isFinite(locCtx.altitude) && Number.isFinite(h.alt)) {
          deltaAlt = Math.abs(locCtx.altitude - h.alt);
          if (deltaAlt > 500) return;
        }
        const closeProv = areProvsClose(locCtx.provCode, h.prov);
        const tightAlt = deltaAlt === null || deltaAlt <= 300;
        const bonus = closeProv && tightAlt ? 10 : (closeProv || tightAlt ? 7 : 4);
        if (bonus > bestBonus) {
          bestBonus = bonus;
          const altInfo = deltaAlt !== null ? ` (scarto quota ${deltaAlt} m)` : '';
          const areaInfo = h.place ? ` in ${h.place}` : '';
          bestText = closeProv ? `Storico positivo stesso territorio/confinante${areaInfo}${altInfo}` : `Specie attiva in App (forbice ±500 m${areaInfo}${altInfo})`;
        }
      });
      if (bestBonus > 0) {
        deltaScore += bestBonus;
        reasons.push(bestText);
      }
    }

    return { deltaScore, reasons, hydricText: hydric.text, thermalText: thermal.text };
  }

  function applyLineReplacement(ulEl, regex, newText, attrName) {
    if (!ulEl || !newText) return;
    let replaced = false;
    Array.from(ulEl.querySelectorAll('li')).forEach((li) => {
      if (regex.test(li.textContent || '')) {
        li.textContent = newText;
        li.dataset[attrName] = '1';
        replaced = true;
      }
    });
    if (!replaced) {
      const existing = ulEl.querySelector(`li[data-${attrName.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}="1"]`);
      if (existing) {
        existing.textContent = newText;
      } else {
        const li = document.createElement('li');
        li.dataset[attrName] = '1';
        li.textContent = newText;
        ulEl.insertBefore(li, ulEl.firstChild);
      }
    }
  }

          function enhanceForecastCards() {
    if (isRunning) return;
    const activeView = document.getElementById('active-module-view') || document.body;
    if (!document.getElementById('truffle-forecast-species')) return;

    const cards = Array.from(activeView.querySelectorAll('.module-card')).filter(
      (c) => c.querySelector('h4') || (c.querySelector('h3')?.textContent || '').includes('Giorno più favorevole')
    );
    if (!cards.length) return;

    const speciesSelect = document.getElementById('truffle-forecast-species');
    const rawSp = speciesSelect ? (speciesSelect.selectedOptions?.[0]?.textContent || speciesSelect.value) : '';
    const speciesObj = detectSpecies(rawSp) || SPECIES_ECOLOGY[0];

    const locCtx = getActiveLocationContext();
    const firstDayCard = cards.find((c) => c.querySelector('h4'));
    const rawPills = (firstDayCard?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const sig = `${speciesObj.id}|${locCtx.val}|${locCtx.altitude ?? 'na'}|${cards.length}|${rawPills}`;
    if (activeView.dataset.stEcoSignature === sig && firstDayCard?.querySelector('li[data-st-eco-reason="1"]')) return;

    isRunning = true;
    if (observer) observer.disconnect();

    try {

      const rawHarvests = readJSON('storico_raccolta_giornaliera', []);
      const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
      let summaryCard = null;
      let bestDay = null;

      cards.forEach((card) => {
        const h3 = card.querySelector('h3');
        if (h3 && (h3.textContent || '').includes('Giorno più favorevole')) {
          summaryCard = card;
          return;
        }
        const h4 = card.querySelector('h4');
        if (!h4) return;
        const scoreP = Array.from(card.querySelectorAll('p')).find((p) => /Indice\s+\d+\/100/i.test(p.textContent || ''));
        const mScore = scoreP ? (scoreP.textContent || '').match(/Indice\s+(\d{1,3})\/100/i) : null;
        if (!mScore) return;

        const origScore = card.dataset.stOrigScore ? parseInt(card.dataset.stOrigScore, 10) : parseInt(mScore[1], 10);
        card.dataset.stOrigScore = String(origScore);

        const pillsText = Array.from(card.querySelectorAll('.wm-extra-pill')).map((el) => el.textContent || '').join(' ');
        const fullText = `${pillsText} ${card.textContent || ''}`;
        const soilM = fullText.match(/suolo\s+([0-9.]+)/i);
        const rainM = fullText.match(/15gg\s+([0-9.]+)/i);
        const tempM = fullText.match(/(-?[0-9.]+)\s*°/);

        const adj = evaluateEcoAdjustment(
          speciesObj,
          locCtx,
          rawHarvests,
          luoghiAltMap,
          soilM ? parseFloat(soilM[1]) : NaN,
          rainM ? parseFloat(rainM[1]) : NaN,
          tempM ? parseFloat(tempM[1]) : NaN
        );

        const newScore = Math.max(5, Math.min(98, origScore + adj.deltaScore));
        const level = newScore >= 70 ? 'alta' : newScore >= 45 ? 'media' : 'bassa';
        const color = newScore >= 70 ? '#22c55e' : newScore >= 45 ? '#f59e0b' : '#ef4444';

        card.style.borderLeftColor = color;
        scoreP.innerHTML = `Indice <strong>${newScore}/100</strong> · probabilità <strong>${level}</strong>`;

        const ulEl = card.querySelector('ul');
        applyLineReplacement(ulEl, /asciutt|secc|suolo\s+umid|umidit[aà]\s+del\s+suolo/i, adj.hydricText, 'stHydricLine');
        applyLineReplacement(ulEl, /temperatura/i, adj.thermalText, 'stThermalLine');
        if (ulEl) {
          Array.from(ulEl.querySelectorAll('li[data-st-eco-reason="1"]')).forEach((el) => el.remove());
          adj.reasons.forEach((txt) => {
            const li = document.createElement('li');
            li.dataset.stEcoReason = '1';
            li.textContent = txt;
            ulEl.appendChild(li);
          });
        }

        const dayTitle = (h4.textContent || '').trim();
        if (!bestDay || newScore > bestDay.score) bestDay = { dayTitle, score: newScore, level, color };
      });

      if (summaryCard && bestDay) {
        summaryCard.style.borderLeftColor = bestDay.color;
        const h3 = summaryCard.querySelector('h3');
        if (h3) h3.textContent = `📈 Giorno più favorevole: ${bestDay.dayTitle}`;
        const p1 = summaryCard.querySelector('p');
        if (p1) {
          p1.innerHTML = p1.innerHTML.replace(
            /Indice\s+<strong>\d+\/100<\/strong>\s*·\s*probabilità\s+<strong>[^<]+<\/strong>/i,
            `Indice <strong>${bestDay.score}/100</strong> · probabilità <strong>${bestDay.level}</strong>`
          );
        }
      }

            activeView.dataset.stEcoSignature = sig;
    } finally {
      isRunning = false;
      if (observer && document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function scheduleRun() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(enhanceForecastCards, 240);
  }

    function init() {
    scheduleRun();
    setInterval(enhanceForecastCards, 1200);
    document.addEventListener('change', () => {
      const el = document.getElementById('active-module-view');
      if (el) delete el.dataset.stEcoSignature;
      scheduleRun();
    }, true);
    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'st-forecast-altitude-apply') {
        const el = document.getElementById('active-module-view');
        if (el) delete el.dataset.stEcoSignature;
        scheduleRun();
      }
    }, true);
            observer = new MutationObserver((mutations) => {
      if (isRunning) return;
      if (!document.getElementById('truffle-forecast-species')) return;
      if (mutations.some((m) => (m.addedNodes && m.addedNodes.length > 0) || m.type === 'characterData')) {
        scheduleRun();
      }
    });
    if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

    

