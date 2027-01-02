/* ============================================================================
   SmartTrufflePath - Visit POI Enhancer (v6 - ESLint Clean + Full Lifecycle)
   - Numerazione progressiva (#1, #2, #3...) per i punti "Da visitare"
   - Numero stampato dentro le icone SVG azzurre/oro su entrambe le mappe
   - Risoluzione automatica di Comune e Provincia via geocoding inverso e POI vicini
   - Promozione completa a tartufaia ordinaria al salvataggio di "Modifica":
     * rimuove prefisso "#N Da visitare", type="to_visit" e visitNumber
     * assegna Comune (PR) reale delle coordinate + specie scelta + icona originale
     * rinumera automaticamente i punti "Da visitare" rimanenti
   ============================================================================ */

(function () {
  'use strict';

  var POI_STORAGE_KEY = 'poi_list';
  var SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  var isApplyingEnhancement = false;
  var geocodeInFlight = {};
  var geocodeCache = {};

  function readPoiList() {
    try {
      var raw = localStorage.getItem(POI_STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function safeWritePoiList(list) {
    isApplyingEnhancement = true;
    try {
      localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota errors
    } finally {
      isApplyingEnhancement = false;
    }
    syncRuntimeArrays(list);
  }

  function syncRuntimeArrays(list) {
    if (!Array.isArray(list)) return;
    if (Array.isArray(window.poiList)) {
      window.poiList.length = 0;
      for (var i = 0; i < list.length; i += 1) {
        window.poiList.push(list[i]);
      }
    }
    if (window.appState && Array.isArray(window.appState.poiList)) {
      window.appState.poiList.length = 0;
      for (var j = 0; j < list.length; j += 1) {
        window.appState.poiList.push(list[j]);
      }
    }
  }

  function stripVisitPrefixes(text) {
    var clean = String(text || '').trim();
    clean = clean.replace(/^#\d+\s*/i, '');
    clean = clean.replace(/^Da visitare\b/i, '');
    clean = clean.replace(/^[\s—:-]+/, '');
    clean = clean.replace(/^Segnaposto(?:\s+generico)?$/i, '');
    return clean.trim();
  }

  function isRealTruffleSpeciesMarker(marker) {
    var m = String(marker || '').trim();
    if (!m) return false;
    if (m === '📍' || m === '🧭') return false;
    if (/T\.\s*[a-z]+/i.test(m)) return true;
    if (/(Bianco Pregiato|Nero Pregiato|Scorzone|Uncinato|Bianchetto|Brumale|Nero Liscio|Nero Ordinario)/i.test(m)) {
      return true;
    }
    return false;
  }

  function isVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'auto' || poi.type === 'sos') return false;
    if (isRealTruffleSpeciesMarker(poi.marker)) return false;
    if (poi.type === 'to_visit') return true;
    var note = String(poi.note || '');
    return /(?:^#\d+\s*)?Da visitare\b/i.test(note.trim());
  }

  function extractMunicipalityFromText(text) {
    var str = String(text || '');
    var match = str.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
    return match ? match[1].trim() : '';
  }

  function findNearestKnownMunicipality(lat, lng, allPois) {
    var bestMuni = '';
    var bestDist = Infinity;
    for (var i = 0; i < allPois.length; i += 1) {
      var p = allPois[i];
      if (!p) continue;
      var pLat = Number(p.lat);
      var pLng = Number(p.lng);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;
      var muni = String(p.municipality || '').trim() || extractMunicipalityFromText(p.note);
      if (!muni) continue;
      var d = Math.hypot(pLat - lat, pLng - lng);
      if (d < 0.045 && d < bestDist) {
        bestDist = d;
        bestMuni = muni;
      }
    }
    return bestMuni;
  }

  function formatProvinceAbbreviation(provinceName, provinceCode) {
    var code = String(provinceCode || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code)) return code;
    var clean = String(provinceName || '')
      .replace(/^Provincia di\s+/i, '')
      .replace(/^Città Metropolitana di\s+/i, '')
      .trim();
    if (!clean) return '';
    return clean.slice(0, 2).toUpperCase();
  }

  function resolveMunicipalityViaAppOrNetwork(lat, lng) {
    var key = Number(lat).toFixed(4) + ',' + Number(lng).toFixed(4);
    if (geocodeCache[key]) {
      return Promise.resolve(geocodeCache[key]);
    }
    if (geocodeInFlight[key]) {
      return geocodeInFlight[key];
    }

    var externalFn = window.reverseGeocode || window.getLocationName || window.fetchMunicipalityName;
    if (typeof externalFn === 'function') {
      try {
        var maybePromise = externalFn(lat, lng);
        if (maybePromise && typeof maybePromise.then === 'function') {
          geocodeInFlight[key] = maybePromise.then(function (res) {
            delete geocodeInFlight[key];
            var str = typeof res === 'string'
              ? res
              : (res && (res.municipality || res.city || res.town || res.name)) || '';
            if (str) geocodeCache[key] = str;
            return str;
          }).catch(function () {
            delete geocodeInFlight[key];
            return '';
          });
          return geocodeInFlight[key];
        }
      } catch {
        // fallback below
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.resolve('');
    }

    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
      encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&zoom=14&addressdetails=1';

    geocodeInFlight[key] = fetch(url, {
      headers: { 'Accept-Language': 'it' }
    })
      .then(function (resp) {
        if (!resp || !resp.ok) return null;
        return resp.json();
      })
      .then(function (data) {
        delete geocodeInFlight[key];
        if (!data || !data.address) return '';
        var addr = data.address;
        var city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
        var provCode = '';
        if (addr['ISO3166-2-lvl6'] && addr['ISO3166-2-lvl6'].indexOf('IT-') === 0) {
          provCode = addr['ISO3166-2-lvl6'].slice(3);
        }
        var prov = formatProvinceAbbreviation(addr.province || addr.county || addr.state_district, provCode);
        var formatted = city ? (prov ? city + ' (' + prov + ')' : city) : '';
        if (formatted) {
          geocodeCache[key] = formatted;
        }
        return formatted;
      })
      .catch(function () {
        delete geocodeInFlight[key];
        return '';
      });

    return geocodeInFlight[key];
  }

  function buildNumberedVisitNote(num, municipality, rawUserNote) {
    var cleanUser = stripVisitPrefixes(rawUserNote);
    var cleanMuni = String(municipality || '').trim();
    if (cleanMuni && cleanUser.toLowerCase().indexOf(cleanMuni.toLowerCase()) === 0) {
      cleanUser = cleanUser.slice(cleanMuni.length).replace(/^[\s—:-]+/, '').trim();
    }
    var parts = ['#' + num + ' Da visitare'];
    if (cleanMuni) parts.push(cleanMuni);
    if (cleanUser) parts.push(cleanUser);
    return parts.join(' — ');
  }

  function buildPromotedTruffleNote(municipality, rawUserNote, markerLabel) {
    var cleanUser = stripVisitPrefixes(rawUserNote);
    var cleanMarker = String(markerLabel || '').trim();
    if (cleanMarker) {
      var escapedMarker = cleanMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      cleanUser = cleanUser.replace(new RegExp('\\s*[—-]\\s*' + escapedMarker + '\\s*$', 'i'), '').trim();
    }
    var cleanMuni = String(municipality || '').trim();
    if (cleanMuni && cleanUser.toLowerCase().indexOf(cleanMuni.toLowerCase()) === 0) {
      cleanUser = cleanUser.slice(cleanMuni.length).replace(/^[\s—:-]+/, '').trim();
    }
    var base = '';
    if (cleanMuni && cleanUser) {
      base = cleanMuni + ' - ' + cleanUser;
    } else if (cleanMuni) {
      base = cleanMuni;
    } else {
      base = cleanUser;
    }
    if (cleanMarker) {
      return base ? (base + ' — ' + cleanMarker) : cleanMarker;
    }
    return base;
  }

  function normalizePoiCollection() {
    if (isApplyingEnhancement) return readPoiList();
    var list = readPoiList();
    if (!list.length) return list;

    var changed = false;
    var visitIndices = [];

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item || typeof item !== 'object') continue;
      var lat = Number(item.lat);
      var lng = Number(item.lng);

      if (isRealTruffleSpeciesMarker(item.marker)) {
        var wasVisit = item.type === 'to_visit' ||
          item.visitNumber !== undefined ||
          /(?:^#\d+\s*)?Da visitare\b/i.test(String(item.note || '').trim());
        if (wasVisit) {
          var muni = String(item.municipality || '').trim() ||
            extractMunicipalityFromText(item.note) ||
            (Number.isFinite(lat) && Number.isFinite(lng) ? findNearestKnownMunicipality(lat, lng, list) : '');
          delete item.type;
          delete item.visitNumber;
          if (muni) item.municipality = muni;
          item.note = buildPromotedTruffleNote(muni, item.note, item.marker);
          changed = true;
        }
      } else if (isVisitPoi(item)) {
        visitIndices.push(i);
      }
    }

    visitIndices.sort(function (idxA, idxB) {
      var tA = Number(list[idxA].savedAt) || 0;
      var tB = Number(list[idxB].savedAt) || 0;
      return tA - tB;
    });

    for (var k = 0; k < visitIndices.length; k += 1) {
      var targetIdx = visitIndices[k];
      var vPoi = list[targetIdx];
      var expectedNum = k + 1;
      var vLat = Number(vPoi.lat);
      var vLng = Number(vPoi.lng);
      var existingMuni = String(vPoi.municipality || '').trim() ||
        extractMunicipalityFromText(vPoi.note) ||
        (Number.isFinite(vLat) && Number.isFinite(vLng) ? findNearestKnownMunicipality(vLat, vLng, list) : '');

      var expectedNote = buildNumberedVisitNote(expectedNum, existingMuni, vPoi.note);

      if (vPoi.type !== 'to_visit') {
        vPoi.type = 'to_visit';
        changed = true;
      }
      if (vPoi.visitNumber !== expectedNum) {
        vPoi.visitNumber = expectedNum;
        changed = true;
      }
      if (existingMuni && vPoi.municipality !== existingMuni) {
        vPoi.municipality = existingMuni;
        changed = true;
      }
      if (vPoi.note !== expectedNote) {
        vPoi.note = expectedNote;
        changed = true;
      }
    }

    if (changed) {
      safeWritePoiList(list);
    }
    return list;
  }

  function enrichMissingMunicipalitiesAsync() {
    var list = readPoiList();
    var pending = [];

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'auto' || item.type === 'sos') continue;
      var lat = Number(item.lat);
      var lng = Number(item.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      var hasMuni = Boolean(String(item.municipality || '').trim() || extractMunicipalityFromText(item.note));
      if (!hasMuni && (isVisitPoi(item) || isRealTruffleSpeciesMarker(item.marker))) {
        pending.push({ id: item.id, lat: lat, lng: lng });
      }
    }

    if (!pending.length) return;

    var first = pending[0];
    resolveMunicipalityViaAppOrNetwork(first.lat, first.lng).then(function (resolvedMuni) {
      if (!resolvedMuni) return;
      var currentList = readPoiList();
      var updated = false;
      for (var idx = 0; idx < currentList.length; idx += 1) {
        var poi = currentList[idx];
        if (!poi) continue;
        var sameId = first.id !== undefined && poi.id === first.id;
        var sameCoords = Math.abs(Number(poi.lat) - first.lat) < 0.00015 &&
          Math.abs(Number(poi.lng) - first.lng) < 0.00015;
        if (sameId || sameCoords) {
          poi.municipality = resolvedMuni;
          if (isVisitPoi(poi)) {
            var num = Number(poi.visitNumber) || 1;
            poi.note = buildNumberedVisitNote(num, resolvedMuni, poi.note);
          } else if (isRealTruffleSpeciesMarker(poi.marker)) {
            poi.note = buildPromotedTruffleNote(resolvedMuni, poi.note, poi.marker);
          }
          updated = true;
        }
      }
      if (updated) {
        safeWritePoiList(currentList);
        refreshAllVisualLayers();
      }
    });
  }

  function createNumberedVisitPinSvg(numberLabel) {
    var numStr = String(numberLabel || '•');
    var fontSize = numStr.length >= 2 ? '11' : '12.5';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" style="display:block;overflow:visible;">' +
        '<defs>' +
          '<linearGradient id="stVisitNumGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#0288d1"/>' +
            '<stop offset="100%" stop-color="#01579b"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<ellipse cx="17" cy="41.5" rx="7" ry="2.3" fill="rgba(0,0,0,0.42)"/>' +
        '<path d="M17 1.5C8.9 1.5 2.5 7.9 2.5 16c0 10.6 14.5 24.5 14.5 24.5S31.5 26.6 31.5 16C31.5 7.9 25.1 1.5 17 1.5z" fill="url(#stVisitNumGrad)" stroke="#ffd54f" stroke-width="2.2"/>' +
        '<circle cx="17" cy="15.5" r="9.6" fill="#0d2233" stroke="#ffd54f" stroke-width="1.3"/>' +
        '<text x="17" y="19.6" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="' + fontSize + '" font-weight="800" fill="#ffd54f">' + numStr + '</text>' +
      '</svg>'
    );
  }

  function updateMarkerNumbersOnMaps(list) {
    if (!window.L) return;
    var visitPois = list.filter(isVisitPoi);
    if (!visitPois.length) return;

    var markerElements = document.querySelectorAll('.st-future-visit-leaflet-icon');
    for (var i = 0; i < markerElements.length; i += 1) {
      var el = markerElements[i];
      var markerWrapper = el.closest('.leaflet-marker-icon');
      if (!markerWrapper) continue;
      var svg = el.querySelector('svg');
      if (!svg) continue;

      var matchedNum = null;
      var titleAttr = markerWrapper.getAttribute('title') || '';
      var numMatch = titleAttr.match(/^#(\d+)/);
      if (numMatch) {
        matchedNum = numMatch[1];
      }

      if (!matchedNum && visitPois.length === 1) {
        matchedNum = String(visitPois[0].visitNumber || 1);
      }

      if (matchedNum) {
        var existingText = svg.querySelector('text');
        if (existingText) {
          if (existingText.textContent !== matchedNum) {
            existingText.textContent = matchedNum;
          }
        } else {
          el.innerHTML = createNumberedVisitPinSvg(matchedNum);
        }
      }
    }

    var mapInstances = collectLeafletMaps();
    for (var m = 0; m < mapInstances.length; m += 1) {
      var map = mapInstances[m];
      if (!map || typeof map.eachLayer !== 'function') continue;
      map.eachLayer(function (layer) {
        if (!layer || typeof layer.getLatLng !== 'function' || typeof layer.setIcon !== 'function') return;
        var iconHtml = layer.options && layer.options.icon && layer.options.icon.options && layer.options.icon.options.html;
        if (!iconHtml || String(iconHtml).indexOf('st-future-visit-leaflet-icon') === -1) return;
        var ll = layer.getLatLng();
        if (!ll) return;
        for (var v = 0; v < visitPois.length; v += 1) {
          var vp = visitPois[v];
          if (Math.abs(Number(vp.lat) - ll.lat) < 0.0002 && Math.abs(Number(vp.lng) - ll.lng) < 0.0002) {
            var numStr = String(vp.visitNumber || (v + 1));
            var newHtml = '<div class="st-future-visit-leaflet-icon" style="width:34px;height:44px;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.55));">' +
              createNumberedVisitPinSvg(numStr) + '</div>';
            if (iconHtml !== newHtml) {
              layer.setIcon(window.L.divIcon({
                className: 'st-future-visit-divicon',
                html: newHtml,
                iconSize: [34, 44],
                iconAnchor: [17, 42],
                popupAnchor: [0, -38]
              }));
            }
            if (typeof layer.setPopupContent === 'function') {
              layer.setPopupContent(
                '<div style="font-family:system-ui,sans-serif;min-width:170px;">' +
                  '<div style="font-weight:700;color:#0277bd;margin-bottom:4px;">' + escapeHtml(vp.note) + '</div>' +
                  '<div style="font-size:12px;color:#444;">Lat: ' + Number(vp.lat).toFixed(5) + ' | Lng: ' + Number(vp.lng).toFixed(5) + '</div>' +
                '</div>'
              );
            }
            break;
          }
        }
      });
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function collectLeafletMaps() {
    var found = [];
    function pushUnique(m) {
      if (m && typeof m.eachLayer === 'function' && found.indexOf(m) === -1) {
        found.push(m);
      }
    }
    var keys = Object.keys(window);
    for (var i = 0; i < keys.length; i += 1) {
      try {
        var val = window[keys[i]];
        if (val && typeof val === 'object' && val._container && typeof val.eachLayer === 'function') {
          pushUnique(val);
        }
      } catch {
        // skip restricted props
      }
    }
    var secBox = document.getElementById(SECONDARY_MAP_CONTAINER_ID);
    if (secBox && secBox._leaflet_map) {
      pushUnique(secBox._leaflet_map);
    }
    return found;
  }

  function syncCardTitlesInDom(list) {
    var cards = document.querySelectorAll('.poi-card, .st-visit-poi-card');
    for (var i = 0; i < cards.length; i += 1) {
      var card = cards[i];
      var text = card.textContent || '';
      var latMatch = text.match(/Lat:\s*(-?\d+(?:\.\d+)?)/i);
      var lngMatch = text.match(/Lng:\s*(-?\d+(?:\.\d+)?)/i);
      if (!latMatch || !lngMatch) continue;
      var cLat = Number(latMatch[1]);
      var cLng = Number(lngMatch[1]);

      for (var j = 0; j < list.length; j += 1) {
        var poi = list[j];
        if (!poi) continue;
        if (Math.abs(Number(poi.lat) - cLat) < 0.00035 && Math.abs(Number(poi.lng) - cLng) < 0.00035) {
          var titleEl = card.querySelector('strong, b, h3, h4, .poi-title');
          if (titleEl && poi.note && titleEl.textContent.trim() !== poi.note) {
            titleEl.textContent = poi.note;
          }
          if (!isVisitPoi(poi)) {
            var visitBadge = card.querySelector('.st-visit-svg-badge');
            if (visitBadge) {
              visitBadge.remove();
            }
          }
          break;
        }
      }
    }
  }

  function enhanceVisitSaveDialog() {
    var modal = document.getElementById('st-future-visit-modal');
    if (!modal || modal.dataset.stMuniEnhanced === 'true') return;
    modal.dataset.stMuniEnhanced = 'true';

    var input = modal.querySelector('#st-future-visit-note-input');
    var coordsBox = modal.querySelector('#st-future-visit-coords');
    if (!input || !coordsBox) return;

    var muniWrapper = document.createElement('div');
    muniWrapper.style.cssText = 'margin-bottom:10px;';
    muniWrapper.innerHTML =
      '<label style="display:block;font-size:12px;color:#b0bec5;margin-bottom:4px;">Comune e Provincia (automatico o manuale):</label>' +
      '<input id="st-future-visit-muni-input" type="text" placeholder="Rilevamento Comune (PR)..." ' +
      'style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid rgba(129,212,250,0.4);background:#0d1b24;color:#fff;font-size:13px;outline:none;">';

    input.parentNode.insertBefore(muniWrapper, input);
    var muniInput = muniWrapper.querySelector('#st-future-visit-muni-input');

    var coordMatch = (coordsBox.textContent || '').match(/(-?\d+\.\d+).*?(-?\d+\.\d+)/);
    if (coordMatch) {
      var lat = Number(coordMatch[1]);
      var lng = Number(coordMatch[2]);
      var allPois = readPoiList();
      var nearMuni = findNearestKnownMunicipality(lat, lng, allPois);
      if (nearMuni) {
        muniInput.value = nearMuni;
      }
      resolveMunicipalityViaAppOrNetwork(lat, lng).then(function (resolved) {
        if (resolved && (!muniInput.value || muniInput.value === nearMuni)) {
          muniInput.value = resolved;
        }
      });
    }

    var saveBtn = modal.querySelector('#st-future-visit-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var typedMuni = String(muniInput.value || '').trim();
        var rawNote = String(input.value || '').trim();
        if (typedMuni && rawNote.toLowerCase().indexOf(typedMuni.toLowerCase()) === -1) {
          input.value = rawNote ? (typedMuni + ' — ' + rawNote) : typedMuni;
        }
        setTimeout(function () {
          var updated = normalizePoiCollection();
          enrichMissingMunicipalitiesAsync();
          refreshAllVisualLayers(updated);
        }, 120);
      }, true);
    }
  }

  function refreshAllVisualLayers(optionalList) {
    var list = optionalList || normalizePoiCollection();
    updateMarkerNumbersOnMaps(list);
    syncCardTitlesInDom(list);
  }

  function hookStorageAndEvents() {
    var origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (key) {
      var result = origSetItem.apply(localStorage, arguments);
      if (key === POI_STORAGE_KEY && !isApplyingEnhancement) {
        setTimeout(function () {
          var updated = normalizePoiCollection();
          enrichMissingMunicipalitiesAsync();
          refreshAllVisualLayers(updated);
        }, 60);
      }
      return result;
    };

    window.addEventListener('storage', function (ev) {
      if (ev && ev.key === POI_STORAGE_KEY && !isApplyingEnhancement) {
        var updated = normalizePoiCollection();
        refreshAllVisualLayers(updated);
      }
    });

    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!btn) return;
      var label = (btn.textContent || '').trim().toLowerCase();
      if (label.indexOf('salva') !== -1 || label.indexOf('elimina') !== -1 || label.indexOf('modifica') !== -1) {
        setTimeout(function () {
          var updated = normalizePoiCollection();
          enrichMissingMunicipalitiesAsync();
          refreshAllVisualLayers(updated);
        }, 180);
      }
    }, true);
  }

  function initObserver() {
    var observer = new MutationObserver(function () {
      enhanceVisitSaveDialog();
      var list = readPoiList();
      updateMarkerNumbersOnMaps(list);
      syncCardTitlesInDom(list);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function bootstrap() {
    hookStorageAndEvents();
    var initial = normalizePoiCollection();
    enrichMissingMunicipalitiesAsync();
    refreshAllVisualLayers(initial);
    if (document.body) {
      initObserver();
    } else {
      window.addEventListener('DOMContentLoaded', initObserver);
    }
    setInterval(function () {
      refreshAllVisualLayers();
    }, 2500);
  }

  bootstrap();
})();
