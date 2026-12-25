/**
 * SmartTrufflePath - Potenziamento Previsione Uscita Tartufi & Registro Ritrovamenti
 * 1. Sincronizzazione automatica dal Registro Giornaliero verso le card di Previsione Uscita
 *    (somma i grammi raccolti per data/specie ed evidenzia automaticamente < 500g o >= 500g).
 * 2. Campo Quota reale (m s.l.m.) modificabile a mano e memorizzata per ogni Zona / Luogo,
 *    sia in Previsione Uscita Tartufi sia nel Registro Giornaliero Ritrovamenti.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const STYLE_ID = 'smarttruffle-forecast-sync-style';

  const CSS = `
    .st-altitude-box {
      margin-top: 10px;
      padding: 10px 12px;
      background: rgba(20, 28, 21, 0.85);
      border: 1px solid #344636;
      border-radius: 12px;
    }

    .st-altitude-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
    }

    .st-altitude-row input {
      flex: 1;
      min-width: 0;
      margin: 0 !important;
    }

    .st-altitude-save-btn {
      background: linear-gradient(180deg, #5c7c54 0%, #4a6643 100%);
      border: 1px solid rgba(230, 184, 58, 0.45);
      border-radius: 11px;
      color: #ffffff;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 8px 12px;
      white-space: nowrap;
      cursor: pointer;
    }

    .st-auto-harvest-badge {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 10px;
      padding: 8px 11px;
      border-radius: 10px;
      background: rgba(75, 110, 66, 0.24);
      border: 1px solid rgba(230, 184, 58, 0.45);
      color: #f3f6f3;
      font-size: 0.8rem;
    }

    .st-auto-harvest-badge strong {
      color: #e6b83a;
    }

    .st-feedback-btn-active {
      outline: 2px solid #e6b83a !important;
      box-shadow: 0 0 0 2px rgba(230, 184, 58, 0.35), 0 4px 12px rgba(0, 0, 0, 0.35) !important;
      font-weight: 700 !important;
    }
  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function extractSpeciesScientificPrefix(speciesLabel) {
    const clean = String(speciesLabel || '').split('(')[0].trim().toLowerCase();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[1]}`;
    }
    return clean;
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function getSavedAltitudeForLocation(locationId, locationLabel) {
    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (locationId && Number.isFinite(Number(customMap[locationId]))) {
      return Number(customMap[locationId]);
    }

    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const cleanLabel = normalizeText(locationLabel);
    if (cleanLabel) {
      for (const [luogo, alt] of Object.entries(luoghiAltMap)) {
        if (Number.isFinite(Number(alt)) && cleanLabel.includes(normalizeText(luogo))) {
          return Number(alt);
        }
      }
    }

    if (locationId && locationId.startsWith('poi_')) {
      const idx = parseInt(locationId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      if (pois[idx] && Number.isFinite(Number(pois[idx].altitude))) {
        return Number(pois[idx].altitude);
      }
    }

    return null;
  }

  function saveAltitudeForLocation(locationId, locationLabel, altitudeVal) {
    const num = parseFloat(altitudeVal);
    if (!Number.isFinite(num) || num < -50 || num > 4800) return false;
    const rounded = Math.round(num);

    if (locationId) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[locationId] = rounded;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    if (locationId && locationId.startsWith('poi_')) {
      const idx = parseInt(locationId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      if (pois[idx]) {
        pois[idx].altitude = rounded;
        writeJSON('poi_list', pois);
      }
    }

    const cleanName = String(locationLabel || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
    if (cleanName && !cleanName.toLowerCase().includes('posizione attuale gps')) {
      const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
      luoghiAltMap[cleanName] = rounded;
      writeJSON(ALTITUDE_MAP_KEY, luoghiAltMap);
    }

    return true;
  }

  // ── 1. Campo Quota modificabile in Previsione Uscita Tartufi ─────────────────
  function enhanceTruffleForecastAltitudeUI() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    if (!locationSelect || !areaSelect || !hintEl) return;

    const selectedOpt = locationSelect.selectedOptions[0];
    const locId = locationSelect.value || 'current_gps';
    const locLabel = selectedOpt ? selectedOpt.textContent : '';

    let altBox = document.getElementById('st-forecast-altitude-box');
    if (!altBox) {
      altBox = document.createElement('div');
      altBox.id = 'st-forecast-altitude-box';
      altBox.className = 'st-altitude-box';
      altBox.innerHTML = `
        <label for="st-forecast-altitude-input" style="font-size:0.78rem; color:#e6b83a; font-weight:700; display:block;">
          ⛰️ Quota reale area di ricerca (m s.l.m.):
        </label>
        <div class="st-altitude-row">
          <input type="number" id="st-forecast-altitude-input" class="mod-input" min="0" max="4000" step="1" placeholder="Es. 650">
          <button type="button" id="st-forecast-altitude-apply" class="st-altitude-save-btn">Applica quota</button>
        </div>
        <p style="margin:6px 0 0 0; font-size:0.74rem; color:#9cb39e;">
          Se stai compilando da casa, inserisci l'altitudine reale del bosco: verrà memorizzata per questa zona.
        </p>
      `;
      hintEl.parentNode.insertBefore(altBox, hintEl);

      const applyBtn = document.getElementById('st-forecast-altitude-apply');
      const inputEl = document.getElementById('st-forecast-altitude-input');

      const applyManualAltitude = () => {
        const currentLocId = locationSelect.value || 'current_gps';
        const currentLocLabel = locationSelect.selectedOptions[0]?.textContent || '';
        const val = parseFloat(inputEl.value);
        if (!Number.isFinite(val)) return;

        saveAltitudeForLocation(currentLocId, currentLocLabel, val);
        const suggestedProfile = suggestProfileIdByAltitude(val);
        if (suggestedProfile && areaSelect.value !== suggestedProfile) {
          areaSelect.value = suggestedProfile;
          localStorage.setItem(`truffle_area_manual_${currentLocId}`, 'true');
        }
        areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      };

      applyBtn.addEventListener('click', applyManualAltitude);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyManualAltitude();
        }
      });
    }

    const inputEl = document.getElementById('st-forecast-altitude-input');
    const savedAlt = getSavedAltitudeForLocation(locId, locLabel);

    if (inputEl && document.activeElement !== inputEl && inputEl.dataset.boundLoc !== locId) {
      inputEl.dataset.boundLoc = locId;
      if (Number.isFinite(savedAlt)) {
        inputEl.value = String(Math.round(savedAlt));
      } else {
        const matchGps = (hintEl.textContent || '').match(/(\d+)\s*m\s*s\.l\.m\./i);
        inputEl.value = matchGps ? matchGps[1] : '';
      }
    }

    if (Number.isFinite(savedAlt) && hintEl.dataset.customAltApplied !== `${locId}:${savedAlt}`) {
      hintEl.dataset.customAltApplied = `${locId}:${savedAlt}`;
      const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
      hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${Math.round(savedAlt)} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
      hintEl.style.display = 'block';
    }
  }

  // ── 2. Sincronizzazione automatica dal Registro Ritrovamenti alle Card Previsione ─
  function syncForecastCardsWithHarvestHistory() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const resultsEl = document.getElementById('truffle-forecast-results');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!resultsEl || !speciesSelect || !locationSelect) return;

    const cards = resultsEl.querySelectorAll('.module-card');
    if (!cards.length) return;

    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const selectedSpeciesText = speciesSelect.selectedOptions[0]?.textContent || '';
    const speciesPrefix = extractSpeciesScientificPrefix(selectedSpeciesText);

    cards.forEach((card) => {
      if (card.dataset.harvestSynced === 'true') return;
      const heading = card.querySelector('h4');
      if (!heading) return;

      const dateMatch = (heading.textContent || '').match(/(\d{4}-\d{2}-\d{2})/);
      if (!dateMatch) return;
      const cardDate = dateMatch[1];

      const matchingHarvests = harvestHistory.filter((item) => {
        if (!item || item.data !== cardDate) return false;
        if (!speciesPrefix) return true;
        const itemSpeciesPrefix = extractSpeciesScientificPrefix(item.specie || '');
        return itemSpeciesPrefix === speciesPrefix;
      });

      const allHarvestsSameDate = harvestHistory.filter((item) => item && item.data === cardDate);
      const relevantList = matchingHarvests.length > 0 ? matchingHarvests : allHarvestsSameDate;

      if (relevantList.length > 0) {
        const totalGrams = relevantList.reduce((sum, item) => sum + (parseFloat(item.peso) || 0), 0);
        const places = [...new Set(relevantList.map((i) => i.luogo).filter(Boolean))];
        const isOver500 = totalGrams >= 500;
        const isZero = totalGrams <= 0;

        let badge = card.querySelector('.st-auto-harvest-badge');
        if (!badge) {
          badge = document.createElement('div');
          badge.className = 'st-auto-harvest-badge';
          card.appendChild(badge);
        }

        const placeText = places.length ? ` · ${places.join(', ')}` : '';
        badge.innerHTML = `
          <span>📒 Dal Registro Ritrovamenti: <strong>${Math.round(totalGrams)} g</strong>${placeText}</span>
          <span>${isZero ? '0g' : isOver500 ? '≥ 500g' : '< 500g'}</span>
        `;

        const actionBtns = Array.from(card.querySelectorAll('button[data-action="saveTruffleForecastFeedback"]'));
        actionBtns.forEach((btn) => {
          const btnText = (btn.textContent || '').toLowerCase();
          const matchesZero = isZero && btnText.includes('nessun');
          const matchesUnder500 = !isZero && !isOver500 && btnText.includes('< 500');
          const matchesOver500 = !isZero && isOver500 && (btnText.includes('500') && !btnText.includes('<'));
          if (matchesZero || matchesUnder500 || matchesOver500) {
            btn.classList.add('st-feedback-btn-active');
          }
        });
      }

      card.dataset.harvestSynced = 'true';
    });
  }

  // ── 3. Campo Quota modificabile anche nel Registro Giornaliero Ritrovamenti ───
  function enhanceRegistroGiornalieroAltitudeUI() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'registro_giornaliero') return;

    const luogoSelect = document.getElementById('reg-luogo');
    const noteInput = document.getElementById('reg-note');
    if (!luogoSelect || !noteInput) return;

    if (!document.getElementById('st-reg-altitude-wrapper')) {
      const wrapper = document.createElement('div');
      wrapper.id = 'st-reg-altitude-wrapper';
      wrapper.style.marginTop = '8px';
      wrapper.innerHTML = `
        <label for="st-reg-altitude">⛰️ Quota reale del ritrovamento (m s.l.m. - modificabile):</label>
        <input type="number" id="st-reg-altitude" class="mod-input" min="0" max="4000" step="1" placeholder="Es. 650 (non usare la quota di casa)">
      `;
      noteInput.parentNode.insertBefore(wrapper, noteInput);

      const altInput = document.getElementById('st-reg-altitude');
      const syncAltitudeFromSelectedLuogo = () => {
        const selectedLuogo = (luogoSelect.value || '').trim();
        if (!selectedLuogo || selectedLuogo === '__altro__') return;
        const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
        if (Number.isFinite(Number(luoghiAltMap[selectedLuogo]))) {
          altInput.value = String(Math.round(Number(luoghiAltMap[selectedLuogo])));
          return;
        }
        const pois = readJSON('poi_list', []);
        const matchingPoi = pois.find((p) => normalizeText(p.note).includes(normalizeText(selectedLuogo)));
        if (matchingPoi && Number.isFinite(Number(matchingPoi.altitude))) {
          altInput.value = String(Math.round(Number(matchingPoi.altitude)));
        }
      };

      luogoSelect.addEventListener('change', () => setTimeout(syncAltitudeFromSelectedLuogo, 60));

      const saveBtn = activeView.querySelector('button[data-action="saveRaccoltaGiornaliera"]');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          const selectedLuogo = (luogoSelect.value || '').trim();
          const altVal = parseFloat(altInput.value);
          if (selectedLuogo && selectedLuogo !== '__altro__' && Number.isFinite(altVal)) {
            const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
            luoghiAltMap[selectedLuogo] = Math.round(altVal);
            writeJSON(ALTITUDE_MAP_KEY, luoghiAltMap);
          }
          if (Number.isFinite(altVal)) {
            const noteVal = (noteInput.value || '').trim();
            if (!noteVal.includes('m s.l.m.')) {
              noteInput.value = noteVal
                ? `${noteVal} (${Math.round(altVal)} m s.l.m.)`
                : `Quota ${Math.round(altVal)} m s.l.m.`;
            }
          }
        }, true);
      }
    }
  }

  function runAll() {
    injectStyle();
    enhanceTruffleForecastAltitudeUI();
    syncForecastCardsWithHarvestHistory();
    enhanceRegistroGiornalieroAltitudeUI();
  }

  function init() {
    runAll();
    document.addEventListener('change', () => setTimeout(runAll, 60), true);
    document.addEventListener('click', () => setTimeout(runAll, 120), true);

    const observer = new MutationObserver(() => {
      runAll();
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
