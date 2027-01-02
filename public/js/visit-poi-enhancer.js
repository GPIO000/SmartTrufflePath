/* ==========================================================================
   SmartTrufflePath — Visit POI Enhancer (visit-poi-enhancer.js)
   - Numerazione progressiva (#1, #2, #3...) per tutti i punti "Da visitare"
     visibile sia dentro il pin SVG su entrambe le mappe sia nell'elenco POI
   - Recupero automatico Comune e Provincia (da funzioni globali app, cache,
     POI vicini o geocoding inverso)
   - Promozione completa a tartufaia accertata quando si preme "Modifica" e si
     salva una specie (rimuove "Da visitare" e il numero, assegna Comune (PR)
     delle coordinate e ripristina l'icona originale della specie)
   ========================================================================== */
(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const GEO_CACHE_KEY = 'st_visit_geo_cache_v1';

  const SPECIES_BY_MARKER = {
    'Bianco Pregiato (T. magnatum)': { code: 'BP', label: 'Bianco Pregiato (T. magnatum)', bg: '#f5f0e1', fg: '#5a4326', border: '#c4a46b' },
    'Nero Pregiato (T. melanosporum)': { code: 'NP', label: 'Nero Pregiato (T. melanosporum)', bg: '#2c2523', fg: '#ffffff', border: '#8c6d46' },
    'Nero Estivo / Scorzone (T. aestivum)': { code: 'SC', label: 'Nero Estivo / Scorzone (T. aestivum)', bg: '#3e352f', fg: '#f0e6d2', border: '#a38958' },
    'Nero Uncinato (T. uncinatum)': { code: 'UN', label: 'Nero Uncinato (T. uncinatum)', bg: '#323a2e', fg: '#e8f5e9', border: '#7cb342' },
    'Bianchetto / Marzuolo (T. borchii)': { code: 'BI', label: 'Bianchetto / Marzuolo (T. borchii)', bg: '#ead8b8', fg: '#4e342e', border: '#b89456' },
    'Nero Brumale (T. brumale)': { code: 'BR', label: 'Nero Brumale (T. brumale)', bg: '#3b3238', fg: '#f3e5f5', border: '#9c788c' },
    'Nero Liscio (T. macrosporum)': { code: 'NL', label: 'Nero Liscio (T. macrosporum)', bg: '#263238', fg: '#eceff1', border: '#607d8b' },
    'Nero Ordinario (T. mesentericum)': { code: 'NO', label: 'Nero Ordinario (T. mesentericum)', bg: '#423830', fg: '#efebe9', border: '#8d6e63' }
  };

  let isUpdating = false;
  const inflightGeoLookups = new Set();

  function cleanText(val) {
    return String(val || '').replace(/\s+/g, ' ').trim();
  }

  function stripVisitPrefixes(text) {
    let s = cleanText(text);
    let prev = '';
    while (s !== prev) {
      prev = s;
      s = s.replace(/^#\d+\s*/i, '');
      s = s.replace(/^da\s+visitare[\s—:-]*/i, '');
      s = s.replace(/^segnaposto(?:\s+generico)?[\s—:-]*/i, '');
    }
    return cleanText(s);
  }

  function stripSpeciesSuffix(text) {
    let s = cleanText(text);
    const keys = Object.keys(SPECIES_BY_MARKER);
    for (let i = 0; i < keys.length; i += 1) {
      const sp = keys[i];
      const idx = s.indexOf(sp);
      if (idx > 0) {
        s = s.slice(0, idx).replace(/[\s—:-]+$/, '').trim();
      }
    }
    return s;
  }

  function extractMunicipalityAndProvince(text) {
    const s = cleanText(text);
    const m = s.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
    return m ? cleanText(m[1]) : '';
  }

  function stripMunicipalityPrefix(text, muni) {
    let s = cleanText(text);
    if (!muni) return s;
    const escaped = muni.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp('^' + escaped + '[\\s—:-]*', 'i'), '');
    return cleanText(s);
  }

  function isSpeciesMarker(marker) {
    const m = cleanText(marker);
    return Boolean(SPECIES_BY_MARKER[m]);
  }

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (isSpeciesMarker(poi.marker)) return false;
    if (poi.type === 'to_visit') return true;
    const note = cleanText(poi.note).toLowerCase();
    return note.includes('da visitare');
  }

  function readPoiList() {
    try {
      const raw = localStorage.getItem(POI_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writePoiList(list) {
    try {
      isUpdating = true;
      localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
      if (Array.isArray(window.poiList)) {
        window.poiList.length = 0;
        list.forEach((item) => window.poiList.push(item));
      }
      if (window.appState && Array.isArray(window.appState.poiList)) {
        window.appState.poiList.length = 0;
        list.forEach((item) => window.appState.poiList.push(item));
      }
    } finally {
      isUpdating = false;
    }
  }

  function readGeoCache() {
    try {
      const raw = localStorage.getItem(GEO_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeGeoCache(cacheObj) {
    try {
      localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cacheObj));
    } catch {
      // Ignore storage quota errors
    }
  }

  function coordCacheKey(lat, lng) {
    return Number(lat).toFixed(4) + '_' + Number(lng).toFixed(4);
  }

  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findNearestMunicipalityFromPois(lat, lng, list) {
    let bestMuni = '';
    let bestDist = 12000;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || !Number.isFinite(Number(item.lat)) || !Number.isFinite(Number(item.lng))) continue;
      const muni = cleanText(item.municipality) || extractMunicipalityAndProvince(item.note);
      if (!muni) continue;
      const d = haversineMeters(lat, lng, Number(item.lat), Number(item.lng));
      if (d < bestDist) {
        bestDist = d;
        bestMuni = muni;
      }
    }
    return bestMuni;
  }

  function buildNumberedVisitSvg(num) {
    const label = num ? String(num) : '•';
    const fontSize = label.length >= 2 ? '11.5' : '13';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" style="display:block;overflow:visible;">' +
      '<defs>' +
      '<linearGradient id="stVisitGradNum" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 1C9.2 1 2 8.1 2 16.9C2 28.4 18 43 18 43C18 43 34 28.4 34 16.9C34 8.1 26.8 1 18 1Z" fill="url(#stVisitGradNum)" stroke="#ffd54f" stroke-width="2.4"/>' +
      '<circle cx="18" cy="16.5" r="10.5" fill="#0b253a" stroke="#ffd54f" stroke-width="1.5"/>' +
      '<text x="18" y="21" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="' + fontSize + '" font-weight="900" fill="#ffd54f">' + label + '</text>' +
      '</svg>'
    );
  }

  function buildVisitNoteWithNumberAndMuni(num, muni, userNote) {
    const cleanMuni = cleanText(muni);
    let cleanUser = stripSpeciesSuffix(stripVisitPrefixes(userNote));
    if (cleanMuni) {
      cleanUser = stripMunicipalityPrefix(cleanUser, cleanMuni);
    }
    const parts = ['#' + num + ' Da visitare'];
    if (cleanMuni) parts.push(cleanMuni);
    if (cleanUser) parts.push(cleanUser);
    return parts.join(' — ');
  }

  function buildPromotedTruffleNote(muni, userNote, marker) {
    const cleanMuni = cleanText(muni);
    let cleanUser = stripSpeciesSuffix(stripVisitPrefixes(userNote));
    if (cleanMuni) {
      cleanUser = stripMunicipalityPrefix(cleanUser, cleanMuni);
    }
    const base = cleanMuni
      ? (cleanUser ? cleanMuni + ' - ' + cleanUser : cleanMuni)
      : cleanUser;
    const speciesLabel = cleanText(marker);
    if (speciesLabel && isSpeciesMarker(speciesLabel)) {
      return base ? base + ' — ' + speciesLabel : speciesLabel;
    }
    return base;
  }

  function normalizePoiCollection() {
    const list = readPoiList();
    if (!list.length) return { list: [], changed: false, visitMap: new Map() };

    const geoCache = readGeoCache();
    let changed = false;
    let visitCounter = 0;
    const visitMap = new Map();

    for (let i = 0; i < list.length; i += 1) {
      const poi = list[i];
      if (!poi || typeof poi !== 'object') continue;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      const key = Number.isFinite(lat) && Number.isFinite(lng) ? coordCacheKey(lat, lng) : '';

      let muni = cleanText(poi.municipality) || extractMunicipalityAndProvince(poi.note);
      if (!muni && key && geoCache[key]) {
        muni = cleanText(geoCache[key]);
      }
      if (!muni && Number.isFinite(lat) && Number.isFinite(lng)) {
        muni = findNearestMunicipalityFromPois(lat, lng, list);
      }

      if (isFutureVisitPoi(poi)) {
        visitCounter += 1;
        const expectedNote = buildVisitNoteWithNumberAndMuni(visitCounter, muni, poi.note);
        if (poi.type !== 'to_visit') {
          poi.type = 'to_visit';
          changed = true;
        }
        if (poi.visitNumber !== visitCounter) {
          poi.visitNumber = visitCounter;
          changed = true;
        }
        if (muni && poi.municipality !== muni) {
          poi.municipality = muni;
          changed = true;
        }
        if (poi.note !== expectedNote) {
          poi.note = expectedNote;
          changed = true;
        }
        if (key) {
          visitMap.set(key, { number: visitCounter, poi });
        }
      } else {
        const wasVisit =
          poi.type === 'to_visit' ||
          typeof poi.visitNumber === 'number' ||
          /^#\d+\s*/i.test(cleanText(poi.note)) ||
          /da\s+visitare/i.test(cleanText(poi.note));

        if (wasVisit) {
          delete poi.type;
          delete poi.visitNumber;
          if (muni) poi.municipality = muni;
          poi.note = buildPromotedTruffleNote(muni, poi.note, poi.marker);
          changed = true;
        } else if (muni && !poi.municipality) {
          poi.municipality = muni;
          changed = true;
        }
      }
    }

    if (changed) {
      writePoiList(list);
    }
    return { list, changed, visitMap };
  }

  function resolveProvinceAbbr(addr) {
    if (!addr || typeof addr !== 'object') return '';
    const iso = cleanText(addr['ISO3166-2-lvl6'] || addr['ISO3166-2-lvl4']);
    if (iso && iso.indexOf('IT-') === 0 && iso.length >= 5) {
      return iso.slice(3, 5).toUpperCase();
    }
    const code = cleanText(addr.county_code || addr.state_district_code);
    if (/^[A-Za-z]{2}$/.test(code)) return code.toUpperCase();
    return '';
  }

  async function lookupMunicipalityOnlineOrApp(lat, lng) {
    try {
      const fns = [window.reverseGeocode, window.getMunicipalityName, window.getLocationName];
      for (let i = 0; i < fns.length; i += 1) {
        if (typeof fns[i] === 'function') {
          const res = await fns[i](lat, lng);
          const extracted = extractMunicipalityAndProvince(typeof res === 'string' ? res : JSON.stringify(res || ''));
          if (extracted) return extracted;
        }
      }
    } catch {
      // Fallback to Nominatim if online
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';

    try {
      const url =
        'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
        encodeURIComponent(lat) +
        '&lon=' +
        encodeURIComponent(lng) +
        '&zoom=12&addressdetails=1';
      const resp = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!resp.ok) return '';
      const data = await resp.json();
      const addr = (data && data.address) || {};
      const city = cleanText(addr.city || addr.town || addr.village || addr.municipality || addr.hamlet);
      const prov = resolveProvinceAbbr(addr);
      if (city && prov) return city + ' (' + prov + ')';
      if (city) return city;
    } catch {
      // Offline or blocked
    }
    return '';
  }

  function enrichMissingMunicipalitiesAsync() {
    const list = readPoiList();
    const geoCache = readGeoCache();

    for (let i = 0; i < list.length; i += 1) {
      const poi = list[i];
      if (!poi || typeof poi !== 'object') continue;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const existingMuni = cleanText(poi.municipality) || extractMunicipalityAndProvince(poi.note);
      if (existingMuni) continue;

      const key = coordCacheKey(lat, lng);
      if (geoCache[key]) continue;
      if (inflightGeoLookups.has(key)) continue;

      inflightGeoLookups.add(key);
      lookupMunicipalityOnlineOrApp(lat, lng)
        .then((muni) => {
          inflightGeoLookups.delete(key);
          if (!muni) return;
          const cache = readGeoCache();
          cache[key] = muni;
          writeGeoCache(cache);
          runAllEnhancements();
        })
        .catch(() => {
          inflightGeoLookups.delete(key);
        });
    }
  }

  function updateNumberedPinsOnMap(map, visitMap) {
    if (!map || typeof map.eachLayer !== 'function') return;
    map.eachLayer((layer) => {
      if (!layer || typeof layer.getLatLng !== 'function' || typeof layer.setIcon !== 'function') return;
      const ll = layer.getLatLng();
      if (!ll) return;
      const key = coordCacheKey(ll.lat, ll.lng);
      const entry = visitMap.get(key);
      if (!entry) return;

      const iconHtml = layer.options && layer.options.icon && layer.options.icon.options
        ? String(layer.options.icon.options.html || '')
        : '';
      const isVisitPin =
        iconHtml.includes('stVisitGrad') ||
        iconHtml.includes('stVisitGradNum') ||
        (layer.options && layer.options.stFutureVisit === true);

      if (!isVisitPin) return;

      const markerTag = 'st-num-' + entry.number;
      if (layer._stAppliedNumberTag === markerTag) return;

      if (window.L && typeof window.L.divIcon === 'function') {
        layer.setIcon(
          window.L.divIcon({
            className: 'st-future-visit-div-icon',
            html: buildNumberedVisitSvg(entry.number),
            iconSize: [36, 44],
            iconAnchor: [18, 43],
            popupAnchor: [0, -38]
          })
        );
        layer._stAppliedNumberTag = markerTag;
      }

      if (typeof layer.getPopup === 'function' && layer.getPopup()) {
        const popupHtml =
          '<div style="font-family:system-ui,sans-serif;font-size:12px;line-height:1.4;min-width:170px;">' +
          '<strong style="color:#0277bd;">#' + entry.number + ' Da visitare</strong><br/>' +
          '<span>' + cleanText(entry.poi.note) + '</span>' +
          '</div>';
        layer.setPopupContent(popupHtml);
      }
    });
  }

  function getActiveLeafletMaps() {
    const maps = [];
    const seen = new Set();
    const add = (m) => {
      if (!m || seen.has(m)) return;
      if (typeof m.eachLayer !== 'function') return;
      seen.add(m);
      maps.push(m);
    };

    if (window.map) add(window.map);
    if (window.mainMap) add(window.mainMap);
    if (window.stGeologyMap) add(window.stGeologyMap);
    if (window.appState && window.appState.map) add(window.appState.map);

    const containers = document.querySelectorAll('.leaflet-container');
    for (let i = 0; i < containers.length; i += 1) {
      const el = containers[i];
      if (el._leaflet_map) add(el._leaflet_map);
    }
    return maps;
  }

  function getSpeciesVisual(marker) {
    return SPECIES_BY_MARKER[cleanText(marker)] || null;
  }

  function buildSpeciesBadgeSvg(sp) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" style="display:block;">' +
      '<circle cx="16" cy="16" r="14" fill="' + sp.bg + '" stroke="' + sp.border + '" stroke-width="2.5"/>' +
      '<text x="16" y="20.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="900" fill="' + sp.fg + '">' + sp.code + '</text>' +
      '</svg>'
    );
  }

  function updatePoiListCards(list) {
    const buttons = document.querySelectorAll('button');
    for (let i = 0; i < buttons.length; i += 1) {
      const btn = buttons[i];
      if (!cleanText(btn.textContent).includes('Elimina')) continue;
      let card = btn.parentElement;
      for (let d = 0; d < 4 && card; d += 1) {
        if ((card.textContent || '').includes('Lat:')) break;
        card = card.parentElement;
      }
      if (!card) continue;

      const text = card.textContent || '';
      const coordMatch = text.match(/Lat:\s*([-0-9.]+)\s*,\s*Lng:\s*([-0-9.]+)/i);
      if (!coordMatch) continue;

      const cLat = Number(coordMatch[1]);
      const cLng = Number(coordMatch[2]);
      const matched = list.find(
        (p) =>
          p &&
          Number.isFinite(Number(p.lat)) &&
          Number.isFinite(Number(p.lng)) &&
          haversineMeters(cLat, cLng, Number(p.lat), Number(p.lng)) < 25
      );
      if (!matched) continue;

      const titleEl = card.querySelector('h3, h4, strong, .poi-title');
      if (titleEl) {
        const currentTitle = cleanText(titleEl.textContent);
        if (currentTitle !== matched.note) {
          titleEl.textContent = matched.note;
        }
      }

      const iconBox = card.querySelector('.st-visit-svg-badge, .poi-icon, svg');
      if (isFutureVisitPoi(matched)) {
        const num = matched.visitNumber || 1;
        if (iconBox && iconBox.classList && iconBox.classList.contains('st-visit-svg-badge')) {
          if (iconBox.dataset.stNum !== String(num)) {
            iconBox.innerHTML = buildNumberedVisitSvg(num);
            iconBox.dataset.stNum = String(num);
          }
        }
      } else {
        const sp = getSpeciesVisual(matched.marker);
        if (sp && iconBox && iconBox.classList && iconBox.classList.contains('st-visit-svg-badge')) {
          iconBox.innerHTML = buildSpeciesBadgeSvg(sp);
          iconBox.classList.remove('st-visit-svg-badge');
        }
      }
    }
  }

  function enhanceVisitSaveDialog() {
    const dialogs = document.querySelectorAll('div');
    for (let i = 0; i < dialogs.length; i += 1) {
      const box = dialogs[i];
      if (!box || box.dataset.stMuniFieldAttached === '1') continue;
      const txt = box.textContent || '';
      if (!txt.includes('Nuovo Posto da Visitare') && !txt.includes('Salva in Elenco')) continue;
      const input = box.querySelector('input[type="text"], textarea');
      if (!input) continue;

      const coordMatch = txt.match(/([-0-9]{1,2}\.[0-9]{3,})\s*,\s*([-0-9]{1,3}\.[0-9]{3,})/);
      if (!coordMatch) continue;

      box.dataset.stMuniFieldAttached = '1';
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);

      const muniWrap = document.createElement('div');
      muniWrap.style.cssText = 'margin-top:8px;margin-bottom:4px;';
      const lbl = document.createElement('label');
      lbl.textContent = 'Comune e Provincia (automatico o modificabile)';
      lbl.style.cssText = 'display:block;font-size:11px;color:#90caf9;margin-bottom:4px;font-weight:700;';
      const muniInput = document.createElement('input');
      muniInput.type = 'text';
      muniInput.placeholder = 'Rilevamento Comune (PR)...';
      muniInput.style.cssText =
        'width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(144,202,249,0.4);background:rgba(10,25,41,0.85);color:#fff;font-size:13px;';

      muniWrap.appendChild(lbl);
      muniWrap.appendChild(muniInput);
      input.parentElement.insertBefore(muniWrap, input.nextSibling);

      const list = readPoiList();
      const nearest = findNearestMunicipalityFromPois(lat, lng, list);
      if (nearest) {
        muniInput.value = nearest;
      }

      lookupMunicipalityOnlineOrApp(lat, lng).then((resolved) => {
        if (resolved && !muniInput.dataset.userEdited) {
          muniInput.value = resolved;
        }
      });

      muniInput.addEventListener('input', () => {
        muniInput.dataset.userEdited = '1';
      });

      const saveBtn = Array.from(box.querySelectorAll('button')).find((b) =>
        cleanText(b.textContent).includes('Salva')
      );
      if (saveBtn) {
        saveBtn.addEventListener(
          'click',
          () => {
            const customMuni = cleanText(muniInput.value);
            if (customMuni) {
              const cache = readGeoCache();
              cache[coordCacheKey(lat, lng)] = customMuni;
              writeGeoCache(cache);
            }
            setTimeout(runAllEnhancements, 120);
          },
          true
        );
      }
    }
  }

  function runAllEnhancements() {
    if (isUpdating) return;
    const { list, visitMap } = normalizePoiCollection();
    const maps = getActiveLeafletMaps();
    for (let i = 0; i < maps.length; i += 1) {
      updateNumberedPinsOnMap(maps[i], visitMap);
    }
    updatePoiListCards(list);
    enhanceVisitSaveDialog();
    enrichMissingMunicipalitiesAsync();
  }

  function installHooks() {
    const origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (key) {
      origSetItem.apply(localStorage, arguments);
      if (key === POI_STORAGE_KEY && !isUpdating) {
        setTimeout(runAllEnhancements, 60);
      }
    };

    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const label = cleanText(btn.textContent);
        if (label.includes('Salva') || label.includes('Elimina') || label.includes('Modifica')) {
          setTimeout(runAllEnhancements, 120);
          setTimeout(runAllEnhancements, 450);
        }
      },
      true
    );

    const observer = new MutationObserver(() => {
      if (!isUpdating) {
        runAllEnhancements();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    setInterval(runAllEnhancements, 1800);
    runAllEnhancements();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }
})();
