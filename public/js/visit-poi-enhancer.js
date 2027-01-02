/**
 * SmartTrufflePath - Visit POI Enhancer (v5)
 * Modulo dedicato per arricchire i punti "Da visitare" con:
 * - Numerazione progressiva (#1, #2, #3...) visibile nell'elenco e dentro i pin SVG
 * - Comune e Provincia automatici (da geocoding dell'app o POI vicini in cache) + campo modificabile
 * - Promozione automatica a tartufaia accertata quando si preme Modifica e si salva con una specie
 */
(function () {
  'use strict';

  var POI_STORAGE_KEY = 'poi_list';
  var MUNICIPALITY_CACHE_KEY = 'smarttruffle_municipality_cache_v1';
  var isInternalUpdate = false;

  var TRUFFLE_SPECIES_MAP = [
    { key: 'magnatum', label: 'Bianco Pregiato (T. magnatum)', code: 'BP' },
    { key: 'bianco pregiato', label: 'Bianco Pregiato (T. magnatum)', code: 'BP' },
    { key: 'melanosporum', label: 'Nero Pregiato (T. melanosporum)', code: 'NP' },
    { key: 'nero pregiato', label: 'Nero Pregiato (T. melanosporum)', code: 'NP' },
    { key: 'aestivum', label: 'Scorzone Estivo (T. aestivum)', code: 'SC' },
    { key: 'scorzone', label: 'Scorzone Estivo (T. aestivum)', code: 'SC' },
    { key: 'uncinatum', label: 'Tartufo Uncinato (T. uncinatum)', code: 'UN' },
    { key: 'uncinato', label: 'Tartufo Uncinato (T. uncinatum)', code: 'UN' },
    { key: 'borchii', label: 'Bianchetto / Marzuolo (T. borchii)', code: 'BI' },
    { key: 'bianchetto', label: 'Bianchetto / Marzuolo (T. borchii)', code: 'BI' },
    { key: 'marzuolo', label: 'Bianchetto / Marzuolo (T. borchii)', code: 'BI' },
    { key: 'brumale', label: 'Nero Brumale (T. brumale)', code: 'BR' },
    { key: 'macrosporum', label: 'Nero Liscio (T. macrosporum)', code: 'NL' },
    { key: 'nero liscio', label: 'Nero Liscio (T. macrosporum)', code: 'NL' },
    { key: 'mesentericum', label: 'Nero Ordinario (T. mesentericum)', code: 'NO' },
    { key: 'nero ordinario', label: 'Nero Ordinario (T. mesentericum)', code: 'NO' }
  ];

  function readMunicipalityCache() {
    try {
      var raw = localStorage.getItem(MUNICIPALITY_CACHE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function writeMunicipalityCache(cacheObj) {
    try {
      localStorage.setItem(MUNICIPALITY_CACHE_KEY, JSON.stringify(cacheObj));
    } catch {
      // Ignore quota errors
    }
  }

  function getCoordBucketKey(lat, lng) {
    return Number(lat).toFixed(3) + ',' + Number(lng).toFixed(3);
  }

  function stripVisitPrefixes(text) {
    var clean = String(text || '').trim();
    clean = clean.replace(/^#\d+\s*/i, '');
    clean = clean.replace(/^da\s+visitare[\s—:-]*/i, '');
    clean = clean.replace(/^#\d+\s*/i, '');
    return clean.trim();
  }

  function extractMunicipalityFromText(text) {
    if (!text) return '';
    var str = String(text);
    var m = str.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
    if (m && m[1]) {
      return m[1].trim();
    }
    return '';
  }

  function detectSpeciesFromPoi(poi) {
    if (!poi) return null;
    var hay = (String(poi.marker || '') + ' ' + String(poi.species || '') + ' ' + String(poi.note || '')).toLowerCase();
    for (var i = 0; i < TRUFFLE_SPECIES_MAP.length; i += 1) {
      if (hay.indexOf(TRUFFLE_SPECIES_MAP[i].key) !== -1) {
        return TRUFFLE_SPECIES_MAP[i];
      }
    }
    return null;
  }

  function isFutureVisitPoi(poi) {
    if (!poi) return false;
    var t = String(poi.type || '').toLowerCase();
    if (t === 'auto' || t === 'sos') return false;
    if (detectSpeciesFromPoi(poi)) return false;
    if (t === 'to_visit' || t === 'future_visit' || t === 'visit') return true;
    var noteLower = String(poi.note || '').toLowerCase();
    return noteLower.indexOf('da visitare') !== -1;
  }

  function findNearbyMunicipalityFromPois(lat, lng, allPois) {
    var cache = readMunicipalityCache();
    var bucket = getCoordBucketKey(lat, lng);
    if (cache[bucket]) return cache[bucket];

    var bestDist = Infinity;
    var bestMuni = '';
    for (var i = 0; i < allPois.length; i += 1) {
      var p = allPois[i];
      if (!p) continue;
      var muni = p.municipality || extractMunicipalityFromText(p.note) || extractMunicipalityFromText(p.locationName);
      if (!muni) continue;
      var dLat = Number(p.lat) - Number(lat);
      var dLng = Number(p.lng) - Number(lng);
      var dist = Math.sqrt(dLat * dLat + dLng * dLng);
      if (dist < 0.045 && dist < bestDist) {
        bestDist = dist;
        bestMuni = muni;
      }
    }
    if (bestMuni) {
      cache[bucket] = bestMuni;
      writeMunicipalityCache(cache);
    }
    return bestMuni;
  }

  function resolveMunicipalityAsync(lat, lng, callback) {
    var cache = readMunicipalityCache();
    var bucket = getCoordBucketKey(lat, lng);
    if (cache[bucket]) {
      callback(cache[bucket]);
      return;
    }

    var globalFns = ['reverseGeocode', 'getLocationName', 'fetchMunicipalityName', 'getPlaceName'];
    for (var i = 0; i < globalFns.length; i += 1) {
      var fn = window[globalFns[i]];
      if (typeof fn === 'function') {
        try {
          var res = fn(lat, lng);
          if (res && typeof res.then === 'function') {
            res.then(function (val) {
              var parsed = typeof val === 'string' ? val : (val && (val.municipality || val.city || val.label || val.name));
              if (parsed) {
                var c = readMunicipalityCache();
                c[bucket] = parsed;
                writeMunicipalityCache(c);
                callback(parsed);
              }
            }).catch(function () {});
            return;
          }
          if (typeof res === 'string' && res.trim()) {
            cache[bucket] = res.trim();
            writeMunicipalityCache(cache);
            callback(res.trim());
            return;
          }
        } catch {
          // Ignore and fallback
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      callback('');
      return;
    }

    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
      encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&zoom=14&addressdetails=1';

    fetch(url, { headers: { 'Accept-Language': 'it' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.address) {
          callback('');
          return;
        }
        var addr = data.address;
        var city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
        var provCode = '';
        if (addr['ISO3166-2-lvl6'] && addr['ISO3166-2-lvl6'].indexOf('IT-') === 0) {
          provCode = addr['ISO3166-2-lvl6'].slice(3);
        } else if (addr.county) {
          provCode = addr.county.slice(0, 2).toUpperCase();
        }
        var formatted = city ? (provCode ? city + ' (' + provCode + ')' : city) : '';
        if (formatted) {
          var c = readMunicipalityCache();
          c[bucket] = formatted;
          writeMunicipalityCache(c);
        }
        callback(formatted);
      })
      .catch(function () {
        callback('');
      });
  }

  function formatVisitNote(num, municipality, rawNote) {
    var cleanNote = stripVisitPrefixes(rawNote);
    var extractedMuni = municipality || extractMunicipalityFromText(cleanNote);
    if (extractedMuni && cleanNote.indexOf(extractedMuni) === 0) {
      cleanNote = cleanNote.slice(extractedMuni.length).replace(/^[\s—:-]+/, '').trim();
    }
    var parts = ['#' + num + ' Da visitare'];
    if (extractedMuni) parts.push(extractedMuni);
    if (cleanNote) parts.push(cleanNote);
    return parts.join(' — ');
  }

  function formatPromotedTruffleNote(municipality, rawNote, speciesObj) {
    var clean = stripVisitPrefixes(rawNote);
    if (speciesObj) {
      var idxSpec = clean.toLowerCase().indexOf(speciesObj.label.toLowerCase());
      if (idxSpec !== -1) {
        clean = (clean.slice(0, idxSpec) + clean.slice(idxSpec + speciesObj.label.length))
          .replace(/^[\s—:-]+|[\s—:-]+$/g, '').trim();
      }
    }
    var extractedMuni = municipality || extractMunicipalityFromText(clean);
    if (extractedMuni && clean.indexOf(extractedMuni) === 0) {
      clean = clean.slice(extractedMuni.length).replace(/^[\s—:-]+/, '').trim();
    }
    var head = extractedMuni
      ? (clean ? extractedMuni + ' - ' + clean : extractedMuni)
      : clean;
    if (speciesObj) {
      return head ? head + ' — ' + speciesObj.label : speciesObj.label;
    }
    return head;
  }

  function readPoiList() {
    try {
      var raw = localStorage.getItem(POI_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function normalizePoiCollection(list) {
    var changed = false;
    var visitCounter = 0;

    for (var i = 0; i < list.length; i += 1) {
      var p = list[i];
      if (!p) continue;
      var speciesObj = detectSpeciesFromPoi(p);

      // Promozione automatica: se un punto "Da visitare" ha ricevuto una specie in Modifica
      if (speciesObj && (p.type === 'to_visit' || p.visitNumber || /da\s+visitare/i.test(String(p.note || '')))) {
        delete p.type;
        delete p.visitNumber;
        p.marker = speciesObj.label;
        var muniPromoted = p.municipality || extractMunicipalityFromText(p.note) || findNearbyMunicipalityFromPois(p.lat, p.lng, list);
        if (muniPromoted) p.municipality = muniPromoted;
        p.note = formatPromotedTruffleNote(muniPromoted, p.note, speciesObj);
        changed = true;
        continue;
      }

      if (isFutureVisitPoi(p)) {
        visitCounter += 1;
        var muni = p.municipality || extractMunicipalityFromText(p.note) || findNearbyMunicipalityFromPois(p.lat, p.lng, list);
        var expectedNote = formatVisitNote(visitCounter, muni, p.note);
        if (p.visitNumber !== visitCounter || p.note !== expectedNote || p.type !== 'to_visit' || (muni && p.municipality !== muni)) {
          p.type = 'to_visit';
          p.visitNumber = visitCounter;
          if (muni) p.municipality = muni;
          p.note = expectedNote;
          changed = true;
        }
      }
    }

    return changed;
  }

  function syncInMemoryArrays(list) {
    var targets = [window.poiList, window.appState && window.appState.poiList];
    for (var i = 0; i < targets.length; i += 1) {
      var arr = targets[i];
      if (Array.isArray(arr)) {
        arr.length = 0;
        for (var j = 0; j < list.length; j += 1) {
          arr.push(list[j]);
        }
      }
    }
  }

  function persistNormalizedPois(forceNotify) {
    if (isInternalUpdate) return;
    var list = readPoiList();
    var changed = normalizePoiCollection(list);
    if (changed || forceNotify) {
      isInternalUpdate = true;
      try {
        localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
        syncInMemoryArrays(list);
      } finally {
        isInternalUpdate = false;
      }
      if (typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new Event('st-poi-list-updated'));
        } catch {
          // Ignore
        }
      }
    }
  }

  function enrichMissingMunicipalitiesAsync() {
    var list = readPoiList();
    for (var i = 0; i < list.length; i += 1) {
      var p = list[i];
      if (!p || p.lat == null || p.lng == null) continue;
      var needsMuni = isFutureVisitPoi(p) && !p.municipality && !extractMunicipalityFromText(p.note);
      var needsPromotedMuni = detectSpeciesFromPoi(p) && !p.municipality && !extractMunicipalityFromText(p.note) && p._needsMuniResolve;
      if (needsMuni || needsPromotedMuni) {
        (function (poiItem) {
          resolveMunicipalityAsync(poiItem.lat, poiItem.lng, function (resolvedMuni) {
            if (!resolvedMuni) return;
            var currentList = readPoiList();
            var updated = false;
            for (var k = 0; k < currentList.length; k += 1) {
              var item = currentList[k];
              if (item && String(item.id) === String(poiItem.id)) {
                item.municipality = resolvedMuni;
                delete item._needsMuniResolve;
                updated = true;
              }
            }
            if (updated) {
              normalizePoiCollection(currentList);
              isInternalUpdate = true;
              try {
                localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(currentList));
                syncInMemoryArrays(currentList);
              } finally {
                isInternalUpdate = false;
              }
              decorateAllVisibleElements();
            }
          });
        })(p);
      }
    }
  }

  function buildNumberedVisitSvg(num) {
    var label = num ? String(num) : '•';
    var fontSize = label.length >= 2 ? '11' : '13';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" style="display:block;overflow:visible;">' +
      '<defs><linearGradient id="stVisitGradNum" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#0288d1"/><stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient></defs>' +
      '<path d="M17 1C8.7 1 2 7.7 2 16c0 10.7 15 26 15 26s15-15.3 15-26C32 7.7 25.3 1 17 1z" fill="url(#stVisitGradNum)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="17" cy="15.5" r="9.5" fill="#0b2538" stroke="#ffd54f" stroke-width="1.4"/>' +
      '<text x="17" y="19.5" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="' + fontSize + '">' + label + '</text>' +
      '</svg>'
    );
  }

  function decorateMapVisitMarkers() {
    var list = readPoiList();
    var visitPois = list.filter(isFutureVisitPoi);
    if (!visitPois.length) return;

    var panes = document.querySelectorAll('.leaflet-marker-pane');
    for (var pIdx = 0; pIdx < panes.length; pIdx += 1) {
      var icons = panes[pIdx].querySelectorAll('.leaflet-marker-icon');
      for (var i = 0; i < icons.length; i += 1) {
        var el = icons[i];
        var html = el.innerHTML || '';
        if (html.indexOf('#0288d1') !== -1 || html.indexOf('stVisitGrad') !== -1 || el.getAttribute('data-st-visit-marker') === '1') {
          var titleAttr = el.getAttribute('title') || '';
          var matched = null;
          for (var v = 0; v < visitPois.length; v += 1) {
            var vp = visitPois[v];
            if (titleAttr && titleAttr.indexOf('#' + vp.visitNumber) !== -1) {
              matched = vp;
              break;
            }
          }
          if (!matched && visitPois[i]) {
            matched = visitPois[i];
          }
          var num = matched ? matched.visitNumber : '';
          if (num && el.getAttribute('data-st-visit-num') !== String(num)) {
            el.setAttribute('data-st-visit-num', String(num));
            el.innerHTML = buildNumberedVisitSvg(num);
          }
        }
      }
    }
  }

  function decoratePoiCards() {
    var list = readPoiList();
    var visitPois = list.filter(isFutureVisitPoi);
    if (!visitPois.length) return;

    var allCards = document.querySelectorAll('.poi-card, .card, [data-poi-id], li');
    for (var i = 0; i < allCards.length; i += 1) {
      var card = allCards[i];
      var text = card.textContent || '';
      if (text.indexOf('Lat:') === -1 || text.indexOf('Elimina') === -1) continue;

      for (var v = 0; v < visitPois.length; v += 1) {
        var vp = visitPois[v];
        var latStr = Number(vp.lat).toFixed(4);
        var lngStr = Number(vp.lng).toFixed(4);
        if (text.indexOf(latStr) !== -1 && text.indexOf(lngStr) !== -1) {
          var titleEl = card.querySelector('h3, h4, .poi-title, strong, [data-st-visit-title]');
          if (titleEl && titleEl.textContent.trim() !== vp.note) {
            titleEl.textContent = vp.note;
          }
          var iconBox = card.querySelector('[data-st-visit-svg], .poi-icon');
          if (iconBox && iconBox.getAttribute('data-st-visit-num') !== String(vp.visitNumber)) {
            iconBox.setAttribute('data-st-visit-num', String(vp.visitNumber));
            iconBox.innerHTML = buildNumberedVisitSvg(vp.visitNumber);
          }
          break;
        }
      }
    }
  }

  function enhanceVisitSaveDialog() {
    var dialogs = document.querySelectorAll('div, section, dialog');
    for (var i = 0; i < dialogs.length; i += 1) {
      var box = dialogs[i];
      if (box.getAttribute('data-st-muni-enhanced') === '1') continue;
      var txt = box.textContent || '';
      if (txt.indexOf('Da visitare') !== -1 && txt.indexOf('Salva in Elenco') !== -1) {
        var noteInput = box.querySelector('input[type="text"], textarea');
        if (!noteInput) continue;

        box.setAttribute('data-st-muni-enhanced', '1');
        var list = readPoiList();
        var nextNum = list.filter(isFutureVisitPoi).length + 1;

        var coordMatch = txt.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        var lat = coordMatch ? parseFloat(coordMatch[1]) : null;
        var lng = coordMatch ? parseFloat(coordMatch[2]) : null;

        var wrapper = document.createElement('div');
        wrapper.style.cssText = 'margin:8px 0 10px 0;';

        var badge = document.createElement('div');
        badge.style.cssText = 'font-size:12px;color:#ffd54f;font-weight:700;margin-bottom:6px;';
        badge.textContent = 'Progressivo assegnato: #' + nextNum + ' Da visitare';

        var muniInput = document.createElement('input');
        muniInput.type = 'text';
        muniInput.placeholder = 'Comune (PR) - rilevamento automatico...';
        muniInput.style.cssText = 'width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,213,79,0.45);background:#0d1f2d;color:#fff;font-size:13px;';

        wrapper.appendChild(badge);
        wrapper.appendChild(muniInput);
        noteInput.parentNode.insertBefore(wrapper, noteInput);

        if (lat !== null && lng !== null) {
          var nearby = findNearbyMunicipalityFromPois(lat, lng, list);
          if (nearby) {
            muniInput.value = nearby;
          } else {
            resolveMunicipalityAsync(lat, lng, function (resolved) {
              if (resolved && !muniInput.value) {
                muniInput.value = resolved;
              }
            });
          }
        }

        var saveBtn = null;
        var buttons = box.querySelectorAll('button');
        for (var b = 0; b < buttons.length; b += 1) {
          if ((buttons[b].textContent || '').indexOf('Salva') !== -1) {
            saveBtn = buttons[b];
            break;
          }
        }
        if (saveBtn) {
          saveBtn.addEventListener('click', function () {
            var chosenMuni = muniInput.value.trim();
            window.setTimeout(function () {
              var currentList = readPoiList();
              if (currentList.length > 0) {
                var last = currentList[currentList.length - 1];
                if (last && isFutureVisitPoi(last)) {
                  if (chosenMuni) last.municipality = chosenMuni;
                  normalizePoiCollection(currentList);
                  isInternalUpdate = true;
                  try {
                    localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(currentList));
                    syncInMemoryArrays(currentList);
                  } finally {
                    isInternalUpdate = false;
                  }
                  enrichMissingMunicipalitiesAsync();
                  decorateAllVisibleElements();
                }
              }
            }, 60);
          }, true);
        }
      }
    }
  }

  function watchEditModalSave() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!btn) return;
      var label = (btn.textContent || '').trim().toLowerCase();
      if (label === 'salva' || label === 'salva modifiche' || label === 'conferma') {
        window.setTimeout(function () {
          var list = readPoiList();
          for (var i = 0; i < list.length; i += 1) {
            var p = list[i];
            if (p && detectSpeciesFromPoi(p) && !p.municipality && !extractMunicipalityFromText(p.note)) {
              p._needsMuniResolve = true;
            }
          }
          var changed = normalizePoiCollection(list);
          if (changed) {
            isInternalUpdate = true;
            try {
              localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
              syncInMemoryArrays(list);
            } finally {
              isInternalUpdate = false;
            }
          }
          enrichMissingMunicipalitiesAsync();
          decorateAllVisibleElements();
        }, 120);
      }
    }, true);
  }

  function hookStorageChanges() {
    var origSetItem = localStorage.setItem;
    localStorage.setItem = function (key, val) {
      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY && !isInternalUpdate) {
        window.setTimeout(function () {
          persistNormalizedPois(false);
          enrichMissingMunicipalitiesAsync();
          decorateAllVisibleElements();
        }, 20);
      }
    };

    window.addEventListener('storage', function (e) {
      if (e && e.key === POI_STORAGE_KEY) {
        persistNormalizedPois(false);
        decorateAllVisibleElements();
      }
    });
  }

  function decorateAllVisibleElements() {
    enhanceVisitSaveDialog();
    decoratePoiCards();
    decorateMapVisitMarkers();
  }

  function init() {
    hookStorageChanges();
    watchEditModalSave();
    persistNormalizedPois(false);
    enrichMissingMunicipalitiesAsync();
    decorateAllVisibleElements();

    var obs = new MutationObserver(function () {
      decorateAllVisibleElements();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
