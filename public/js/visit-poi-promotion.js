/**
 * SmartTrufflePath - Visit POI Promotion & Edit Manager (ESLint Clean)
 * Gestisce il tasto Modifica sui punti "Da visitare", conserva le icone native
 * dell'elenco POI, formatta il comune come "Comune, Provincia di ..." e promuove
 * il punto a tartufaia ordinaria al salvataggio.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  let isApplyingDom = false;
  let scheduledTimer = null;

  const SPECIES_OPTIONS = [
    { value: '__KEEP_VISIT__', label: '🧭 Mantieni "Da visitare"' },
    { value: 'Bianco Pregiato (T. magnatum)', label: '🥔 Bianco Pregiato (T. magnatum)' },
    { value: 'Nero Pregiato (T. melanosporum)', label: '⚫ Nero Pregiato (T. melanosporum)' },
    { value: 'Scorzone Estivo (T. aestivum)', label: '🟤 Scorzone Estivo (T. aestivum)' },
    { value: 'Uncinato (T. uncinatum)', label: '🍂 Uncinato (T. uncinatum)' },
    { value: 'Bianchetto (T. borchii)', label: '⚪ Bianchetto (T. borchii)' },
    { value: 'Brumale (T. brumale)', label: '🌑 Brumale (T. brumale)' },
    { value: 'Nero Liscio (T. macrosporum)', label: '🟣 Nero Liscio (T. macrosporum)' },
    { value: 'Nero Ordinario (T. mesentericum)', label: '🔘 Nero Ordinario (T. mesentericum)' }
  ];

  function safeReadPoiList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function safeWritePoiList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora errori storage
    }
    try {
      if (Array.isArray(window.poiList)) {
        window.poiList.length = 0;
        Array.prototype.push.apply(window.poiList, list);
      }
      if (window.appState && Array.isArray(window.appState.poiList)) {
        window.appState.poiList.length = 0;
        Array.prototype.push.apply(window.appState.poiList, list);
      }
    } catch {
      // Ignora
    }
  }

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'to_visit' || poi.category === 'to_visit') return true;
    const note = String(poi.note || poi.name || '').toLowerCase();
    return note.includes('da visitare');
  }

  function createNumberedVisitSvgHtml(visitNumber, sizePx) {
    const size = sizePx || 30;
    const label = String(visitNumber || '1');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block;flex-shrink:0;overflow:visible;">` +
      '<defs>' +
      '<linearGradient id="stVisitGradPromo" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 2C10.82 2 5 7.82 5 15c0 9.25 13 19 13 19s13-9.75 13-19c0-7.18-5.82-13-13-13z" ' +
      'fill="url(#stVisitGradPromo)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="18" cy="14.5" r="8.2" fill="#0b2239" stroke="#ffd54f" stroke-width="1.2"/>' +
      `<text x="18" y="18.3" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text>` +
      '</svg>'
    );
  }

  function formatItalianMunicipality(rawPlace) {
    const text = String(rawPlace || '').trim();
    if (!text) return '';
    if (/provincia di/i.test(text)) return text;
    const parts = text.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const city = parts[0];
      const prov = parts[1].replace(/^provincia di\s+/i, '').trim();
      if (prov.length > 2) {
        return `${city}, Provincia di ${prov}`;
      }
      return `${city}, ${prov}`;
    }
    return text;
  }

  function parseVisitNoteParts(rawNote) {
    let text = String(rawNote || '').trim();
    text = text.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(text)) {
      text = text.slice('da visitare'.length).replace(/^[\s—:-]+/, '').trim();
    }
    const parts = text
      .split(/\s+[—-]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let place = '';
    let userNote = '';

    if (parts.length >= 2) {
      place = parts[0];
      userNote = parts.slice(1).join(' — ');
    } else if (parts.length === 1) {
      if (/provincia di|\([A-Z]{2}\)|,/.test(parts[0])) {
        place = parts[0];
      } else {
        userNote = parts[0];
      }
    }
    return { place, userNote };
  }

  function findNearbyMunicipalityFromStorage(lat, lng, list) {
    let bestDist = Infinity;
    let bestPlace = '';

    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
      const pLat = Number(p.lat);
      const pLng = Number(p.lng);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;

      const dLat = pLat - lat;
      const dLng = pLng - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < 1e-10 || distSq > 0.015) continue;

      const noteStr = String(p.note || p.name || '').trim();
      const firstSegment = noteStr.split(/\s+[—-]\s+/)[0].trim();
      if (firstSegment && !firstSegment.toLowerCase().includes('da visitare') && !firstSegment.includes('(')) {
        if (distSq < bestDist) {
          bestDist = distSq;
          bestPlace = formatItalianMunicipality(firstSegment);
        }
      }
    }
    return bestPlace;
  }

  function lookupMunicipalityOnline(lat, lng) {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=12&addressdetails=1`;
    return fetch(url, {
      headers: { 'Accept-Language': 'it' }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.address) return '';
        const addr = data.address;
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
        const county = addr.county || addr.province || addr.state_district || '';
        if (city && county) {
          return formatItalianMunicipality(`${city}, ${county}`);
        }
        return city ? String(city).trim() : '';
      })
      .catch(() => '');
  }

  function findMatchingPoi(lat, lng, list) {
    let best = null;
    let bestIndex = -1;
    let bestDist = Infinity;

    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
      const dLat = Math.abs(Number(p.lat) - lat);
      const dLng = Math.abs(Number(p.lng) - lng);
      if (dLat < 0.0005 && dLng < 0.0005) {
        const dist = dLat * dLat + dLng * dLng;
        if (dist < bestDist) {
          bestDist = dist;
          best = p;
          bestIndex = i;
        }
      }
    }
    return { poi: best, index: bestIndex };
  }

  function restoreNativeIconsOnOrdinaryCards() {
    const injectedBadges = document.querySelectorAll('.st-promoted-species-badge');
    for (let i = 0; i < injectedBadges.length; i += 1) {
      injectedBadges[i].remove();
    }

    const cards = document.querySelectorAll('.poi-card, .card, [data-st-visit-card]');
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const text = card.textContent || '';
      if (text.toLowerCase().includes('da visitare')) continue;

      const hiddenIcons = card.querySelectorAll('[data-st-hidden-icon="1"]');
      for (let j = 0; j < hiddenIcons.length; j += 1) {
        hiddenIcons[j].style.display = '';
        hiddenIcons[j].removeAttribute('data-st-hidden-icon');
      }
    }
  }

  function syncVisitCardsVisuals() {
    if (isApplyingDom) return;
    isApplyingDom = true;

    try {
      restoreNativeIconsOnOrdinaryCards();

      const list = safeReadPoiList();
      const visitPois = list.filter((p) => isFutureVisitPoi(p));
      if (visitPois.length === 0) return;

      const cards = document.querySelectorAll('.poi-card, .card, [data-st-visit-card]');
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const text = card.textContent || '';
        const latMatch = text.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
        const lngMatch = text.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
        if (!latMatch || !lngMatch) continue;

        const lat = Number(latMatch[1]);
        const lng = Number(lngMatch[1]);
        const matched = findMatchingPoi(lat, lng, visitPois).poi;
        if (!matched) continue;

        const visitNum = matched.visitNumber || 1;
        const headerEl = card.querySelector('h3, h4, strong, .poi-title');
        if (headerEl) {
          headerEl.style.color = '#e8f5e9';
          if (matched.note && headerEl.textContent.trim() !== matched.note.trim()) {
            headerEl.textContent = matched.note;
          }

          let iconHolder = card.querySelector('.st-visit-card-svg');
          if (!iconHolder) {
            const parent = headerEl.parentElement;
            if (parent) {
              const row = document.createElement('div');
              row.style.display = 'flex';
              row.style.alignItems = 'center';
              row.style.gap = '10px';
              row.style.marginBottom = '6px';

              iconHolder = document.createElement('span');
              iconHolder.className = 'st-visit-card-svg';
              iconHolder.style.display = 'inline-flex';
              iconHolder.style.alignItems = 'center';
              iconHolder.style.flexShrink = '0';

              parent.insertBefore(row, headerEl);
              row.appendChild(iconHolder);
              row.appendChild(headerEl);
            }
          }

          if (iconHolder && iconHolder.getAttribute('data-rendered-num') !== String(visitNum)) {
            iconHolder.innerHTML = createNumberedVisitSvgHtml(visitNum, 30);
            iconHolder.setAttribute('data-rendered-num', String(visitNum));
          }
        }
      }
    } finally {
      isApplyingDom = false;
    }
  }

  function openVisitEditModal(poi, poiIndex) {
    const existing = document.getElementById('st-visit-promo-modal');
    if (existing) existing.remove();

    const parsed = parseVisitNoteParts(poi.note || poi.name || '');
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    const altText = Number.isFinite(Number(poi.altitude)) ? ` • Quota: ${Math.round(Number(poi.altitude))} m` : '';

    const overlay = document.createElement('div');
    overlay.id = 'st-visit-promo-modal';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '999999';
    overlay.style.background = 'rgba(7, 16, 12, 0.84)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.padding = '16px';

    const box = document.createElement('div');
    box.style.width = '100%';
    box.style.maxWidth = '420px';
    box.style.background = '#13261d';
    box.style.border = '1px solid #3c5a47';
    box.style.borderRadius = '16px';
    box.style.padding = '18px';
    box.style.color = '#e8f5e9';
    box.style.fontFamily = 'system-ui, -apple-system, sans-serif';
    box.style.boxShadow = '0 14px 36px rgba(0, 0, 0, 0.55)';

    const titleEl = document.createElement('div');
    titleEl.textContent = '✏️ Modifica Punto POI';
    titleEl.style.fontSize = '18px';
    titleEl.style.fontWeight = '700';
    titleEl.style.color = '#ffd54f';
    titleEl.style.marginBottom = '4px';

    const subEl = document.createElement('div');
    subEl.textContent = `Coordinate: ${lat.toFixed(5)}, ${lng.toFixed(5)}${altText}`;
    subEl.style.fontSize = '12.5px';
    subEl.style.color = '#9eb3a6';
    subEl.style.marginBottom = '14px';

    const lblSpecies = document.createElement('label');
    lblSpecies.textContent = 'Stato / Specie del punto';
    lblSpecies.style.display = 'block';
    lblSpecies.style.fontSize = '12.5px';
    lblSpecies.style.color = '#b8cabf';
    lblSpecies.style.marginBottom = '5px';

    const selectEl = document.createElement('select');
    selectEl.style.width = '100%';
    selectEl.style.boxSizing = 'border-box';
    selectEl.style.padding = '10px 12px';
    selectEl.style.borderRadius = '10px';
    selectEl.style.border = '1px solid #456652';
    selectEl.style.background = '#0d1b14';
    selectEl.style.color = '#ffffff';
    selectEl.style.fontSize = '14px';
    selectEl.style.marginBottom = '12px';

    for (let i = 0; i < SPECIES_OPTIONS.length; i += 1) {
      const optData = SPECIES_OPTIONS[i];
      const opt = document.createElement('option');
      opt.value = optData.value;
      opt.textContent = optData.label;
      opt.style.background = '#0d1b14';
      opt.style.color = '#ffffff';
      selectEl.appendChild(opt);
    }

    const lblPlace = document.createElement('label');
    lblPlace.textContent = 'Comune e Provincia (rilevamento automatico)';
    lblPlace.style.display = 'block';
    lblPlace.style.fontSize = '12.5px';
    lblPlace.style.color = '#b8cabf';
    lblPlace.style.marginBottom = '5px';

    const placeInput = document.createElement('input');
    placeInput.type = 'text';
    placeInput.placeholder = 'Rilevamento comune in corso...';
    placeInput.value = formatItalianMunicipality(poi.comuneProvincia || parsed.place || '');
    placeInput.style.width = '100%';
    placeInput.style.boxSizing = 'border-box';
    placeInput.style.padding = '10px 12px';
    placeInput.style.borderRadius = '10px';
    placeInput.style.border = '1px solid #456652';
    placeInput.style.background = '#0d1b14';
    placeInput.style.color = '#ffffff';
    placeInput.style.fontSize = '14px';
    placeInput.style.marginBottom = '12px';

    const lblNote = document.createElement('label');
    lblNote.textContent = 'Nota aggiuntiva (es. pianta simbionte, fosso, ecc.)';
    lblNote.style.display = 'block';
    lblNote.style.fontSize = '12.5px';
    lblNote.style.color = '#b8cabf';
    lblNote.style.marginBottom = '5px';

    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.placeholder = 'Es. Roverella vicino al fosso';
    noteInput.value = parsed.userNote || '';
    noteInput.style.width = '100%';
    noteInput.style.boxSizing = 'border-box';
    noteInput.style.padding = '10px 12px';
    noteInput.style.borderRadius = '10px';
    noteInput.style.border = '1px solid #456652';
    noteInput.style.background = '#0d1b14';
    noteInput.style.color = '#ffffff';
    noteInput.style.fontSize = '14px';
    noteInput.style.marginBottom = '16px';

    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.gap = '10px';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = '✕ Annulla';
    cancelBtn.style.flex = '1';
    cancelBtn.style.padding = '10px 12px';
    cancelBtn.style.borderRadius = '10px';
    cancelBtn.style.border = '1px solid #456652';
    cancelBtn.style.background = '#1b3327';
    cancelBtn.style.color = '#e8f5e9';
    cancelBtn.style.fontSize = '14px';
    cancelBtn.style.fontWeight = '600';
    cancelBtn.style.cursor = 'pointer';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = '✓ Salva Modifiche';
    saveBtn.style.flex = '1.3';
    saveBtn.style.padding = '10px 12px';
    saveBtn.style.borderRadius = '10px';
    saveBtn.style.border = 'none';
    saveBtn.style.background = '#6d8b4e';
    saveBtn.style.color = '#ffffff';
    saveBtn.style.fontSize = '14px';
    saveBtn.style.fontWeight = '700';
    saveBtn.style.cursor = 'pointer';

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(saveBtn);

    box.appendChild(titleEl);
    box.appendChild(subEl);
    box.appendChild(lblSpecies);
    box.appendChild(selectEl);
    box.appendChild(lblPlace);
    box.appendChild(placeInput);
    box.appendChild(lblNote);
    box.appendChild(noteInput);
    box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    if (!placeInput.value) {
      const list = safeReadPoiList();
      const localPlace = findNearbyMunicipalityFromStorage(lat, lng, list);
      if (localPlace) {
        placeInput.value = localPlace;
      }
      lookupMunicipalityOnline(lat, lng).then((onlinePlace) => {
        if (onlinePlace && document.body.contains(placeInput)) {
          placeInput.value = onlinePlace;
        }
      });
    }

    cancelBtn.addEventListener('click', () => {
      overlay.remove();
    });

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) {
        overlay.remove();
      }
    });

    saveBtn.addEventListener('click', () => {
      const chosenSpecies = selectEl.value;
      const formattedPlace = formatItalianMunicipality(placeInput.value);
      const extraNote = noteInput.value.trim();

      const list = safeReadPoiList();
      const targetIndex =
        poiIndex >= 0 && poiIndex < list.length
          ? poiIndex
          : findMatchingPoi(lat, lng, list).index;

      if (targetIndex < 0 || !list[targetIndex]) {
        overlay.remove();
        return;
      }

      const target = list[targetIndex];

      if (chosenSpecies === '__KEEP_VISIT__') {
        const num = target.visitNumber || 1;
        const chunks = [`#${num} Da visitare`];
        if (formattedPlace) chunks.push(formattedPlace);
        if (extraNote) chunks.push(extraNote);
        target.type = 'to_visit';
        target.comuneProvincia = formattedPlace;
        target.note = chunks.join(' — ');
      } else {
        delete target.type;
        delete target.category;
        delete target.visitNumber;
        target.marker = chosenSpecies;
        if (formattedPlace) {
          target.comuneProvincia = formattedPlace;
        }

        const titleParts = [];
        if (formattedPlace) {
          titleParts.push(formattedPlace);
        }
        if (extraNote) {
          titleParts.push(extraNote);
        }
        titleParts.push(chosenSpecies);
        target.note = titleParts.join(' — ');
      }

      // Rinumera eventuali punti "Da visitare" rimanenti
      let counter = 0;
      for (let i = 0; i < list.length; i += 1) {
        if (isFutureVisitPoi(list[i])) {
          counter += 1;
          list[i].visitNumber = counter;
          const pParts = parseVisitNoteParts(list[i].note || '');
          const pPlace = formatItalianMunicipality(list[i].comuneProvincia || pParts.place);
          const pChunks = [`#${counter} Da visitare`];
          if (pPlace) pChunks.push(pPlace);
          if (pParts.userNote) pChunks.push(pParts.userNote);
          list[i].note = pChunks.join(' — ');
        }
      }

      safeWritePoiList(list);
      overlay.remove();

      try {
        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
      } catch {
        // Ignora
      }

      if (typeof window.renderPoiList === 'function') {
        try {
          window.renderPoiList();
        } catch {
          // Ignora
        }
      }

      syncVisitCardsVisuals();
    });
  }

  function installGlobalEditButtonHandler() {
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;

        const btn = target.closest('button');
        if (!btn) return;

        const btnText = (btn.textContent || '').trim().toLowerCase();
        const actionAttr = (btn.getAttribute('data-action') || '').toLowerCase();
        if (!btnText.includes('modifica') && !actionAttr.includes('edit')) return;

        const card = btn.closest('.poi-card, .card, [data-st-visit-card]');
        if (!card) return;

        const cardText = card.textContent || '';
        if (!cardText.toLowerCase().includes('da visitare')) return;

        const latMatch = cardText.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
        const lngMatch = cardText.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
        if (!latMatch || !lngMatch) return;

        const lat = Number(latMatch[1]);
        const lng = Number(lngMatch[1]);
        const list = safeReadPoiList();
        const found = findMatchingPoi(lat, lng, list);
        if (!found.poi) return;

        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }

        openVisitEditModal(found.poi, found.index);
      },
      true
    );
  }

  function scheduleSync() {
    if (scheduledTimer) return;
    scheduledTimer = window.setTimeout(() => {
      scheduledTimer = null;
      syncVisitCardsVisuals();
    }, 120);
  }

  function init() {
    installGlobalEditButtonHandler();
    syncVisitCardsVisuals();

    const observer = new MutationObserver(() => {
      if (!isApplyingDom) {
        scheduleSync();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
