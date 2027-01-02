/* SmartTrufflePath - Visit POI Enhancer (v7)
 * Gestisce:
 * 1. Numerazione progressiva (#1, #2, #3...) per i punti "Da visitare" nell'elenco e dentro i pin SVG
 * 2. Recupero automatico di Comune e Provincia (da funzioni app, cache o POI vicini)
 * 3. Promozione automatica a tartufaia accertata (con Comune/Provincia e icona specie originale) al salvataggio di Modifica
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'poi_list';
  var MUNICIPALITY_CACHE_KEY = 'st_visit_municipality_cache_v1';
  var isInternalSave = false;
  var pendingGeocodes = {};

  function readPoiList() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writePoiList(list) {
    isInternalSave = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } finally {
      isInternalSave = false;
    }
  }

  function readMuniCache() {
    try {
      var raw = localStorage.getItem(MUNICIPALITY_CACHE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeMuniCache(cache) {
    try {
      localStorage.setItem(MUNICIPALITY_CACHE_KEY, JSON.stringify(cache));
    } catch {
      // ignore quota errors
    }
  }

  function coordCacheKey(lat, lng) {
    return Number(lat).toFixed(3) + ',' + Number(lng).toFixed(3);
  }

  function isToVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'auto' || poi.type === 'sos') return false;
    if (poi.type === 'to_visit') return true;
    var note = String(poi.note || '');
    return /^#?\d*\s*da visitare/i.test(note.trim());
  }

  function hasAssignedTruffleSpecies(poi) {
    if (!poi || typeof poi !== 'object') return false;
    var marker = String(poi.marker || '').trim();
    if (!marker) return false;
    if (marker === '📍' || marker === '🧭' || marker === 'Segnaposto generico') {
      return false;
    }
    return true;
  }

  function stripVisitPrefixes(note) {
    var clean = String(note || '').trim();
    clean = clean.replace(/^#\d+\s*/i, '');
    clean = clean.replace(/^da visitare\s*/i, '');
    clean = clean.replace(/^[\s—:-]+/, '').trim();
    return clean;
  }

  function stripSpeciesSuffix(note, marker) {
    var clean = String(note || '').trim();
    if (!marker) return clean;
    var esc = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('\\s*[—:-]\\s*' + esc + '\\s*$', 'i');
    return clean.replace(re, '').trim();
  }

  function extractMunicipalityFromText(text) {
    var str = String(text || '').trim();
    if (!str) return '';
    var match = str.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
    return match ? match[1].trim() : '';
  }

  function stripLeadingMunicipality(text, muni) {
    var str = String(text || '').trim();
    if (!muni) return str;
    var esc = muni.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('^' + esc + '\\s*[—:-]?\\s*', 'i');
    return str.replace(re, '').trim();
  }

  function formatResolvedPlace(data) {
    if (!data) return '';
    if (typeof data === 'string') {
      return extractMunicipalityFromText(data) || data.trim();
    }
    if (typeof data === 'object') {
      var city =
        data.city ||
        data.town ||
        data.village ||
        data.municipality ||
        data.comune ||
        data.locality ||
        (data.address &&
          (data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.municipality ||
            data.address.hamlet));
      var prov =
        data.provinceCode ||
        data.provincia ||
        data.province ||
        data.countyCode ||
        (data.address && (data.address.province_code || data.address.county));
      if (city && prov) {
        var pClean = String(prov).trim();
        if (pClean.length > 2) {
          var codeMatch = pClean.match(/\(([A-Z]{2})\)/);
          pClean = codeMatch ? codeMatch[1] : pClean.slice(0, 2).toUpperCase();
        } else {
          pClean = pClean.toUpperCase();
        }
        return String(city).trim() + ' (' + pClean + ')';
      }
      if (city) return String(city).trim();
      if (data.displayName || data.name || data.label) {
        return extractMunicipalityFromText(data.displayName || data.name || data.label);
      }
    }
    return '';
  }

  function findNearestKnownMunicipality(lat, lng, list) {
    var cache = readMuniCache();
    var cKey = coordCacheKey(lat, lng);
    if (cache[cKey]) return cache[cKey];

    var bestMuni = '';
    var bestDist = Infinity;
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item || typeof item.lat !== 'number' || typeof item.lng !== 'number') continue;
      var muni = item.municipality || extractMunicipalityFromText(item.note);
      if (!muni) continue;
      var dLat = item.lat - lat;
      var dLng = item.lng - lng;
      var dist = dLat * dLat + dLng * dLng;
      if (dist < bestDist && dist < 0.0025) {
        bestDist = dist;
        bestMuni = muni;
      }
    }
    return bestMuni;
  }

  function resolveMunicipalityAsync(lat, lng) {
    var cKey = coordCacheKey(lat, lng);
    var cache = readMuniCache();
    if (cache[cKey]) {
      return Promise.resolve(cache[cKey]);
    }
    if (pendingGeocodes[cKey]) {
      return pendingGeocodes[cKey];
    }

    var candidateFns = [
      window.reverseGeocodeLocation,
      window.getLocationNameFromCoords,
      window.fetchMunicipalityName,
      window.reverseGeocode
    ];

    var fn = null;
    for (var i = 0; i < candidateFns.length; i += 1) {
      if (typeof candidateFns[i] === 'function') {
        fn = candidateFns[i];
        break;
      }
    }

    if (!fn) {
      return Promise.resolve('');
    }

    pendingGeocodes[cKey] = Promise.resolve()
      .then(function () {
        return fn(lat, lng);
      })
      .then(function (res) {
        var formatted = formatResolvedPlace(res);
        if (formatted) {
          var nextCache = readMuniCache();
          nextCache[cKey] = formatted;
          writeMuniCache(nextCache);
        }
        delete pendingGeocodes[cKey];
        return formatted;
      })
      .catch(function () {
        delete pendingGeocodes[cKey];
        return '';
      });

    return pendingGeocodes[cKey];
  }

  function buildNumberedVisitNote(num, muni, rawNote) {
    var cleanBody = stripVisitPrefixes(rawNote);
    var existingMuni = extractMunicipalityFromText(cleanBody);
    var finalMuni = muni || existingMuni;
    if (finalMuni) {
      cleanBody = stripLeadingMunicipality(cleanBody, finalMuni);
    }
    var parts = ['#' + num + ' Da visitare'];
    if (finalMuni) parts.push(finalMuni);
    if (cleanBody) parts.push(cleanBody);
    return parts.join(' — ');
  }

  function buildPromotedTruffleNote(muni, rawNote, marker) {
    var cleanBody = stripVisitPrefixes(rawNote);
    cleanBody = stripSpeciesSuffix(cleanBody, marker);
    var existingMuni = extractMunicipalityFromText(cleanBody);
    var finalMuni = muni || existingMuni;
    if (finalMuni) {
      cleanBody = stripLeadingMunicipality(cleanBody, finalMuni);
    }
    var prefix = '';
    if (finalMuni && cleanBody) {
      prefix = finalMuni + ' - ' + cleanBody;
    } else if (finalMuni) {
      prefix = finalMuni;
    } else if (cleanBody) {
      prefix = cleanBody;
    } else {
      prefix = 'Tartufaia';
    }
    return prefix + ' — ' + marker;
  }

  function buildNumberedVisitSvg(num) {
    var label = String(num || '');
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" style="display:block;overflow:visible;">' +
      '<defs>' +
      '<linearGradient id="stVisitGrad" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M17 1C8.7 1 2 7.7 2 16c0 10.5 15 24.5 15 24.5S32 26.5 32 16C32 7.7 25.3 1 17 1z" fill="url(#stVisitGrad)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="17" cy="15.5" r="10.2" fill="#0b253a" stroke="#ffd54f" stroke-width="1.4"/>' +
      '<text x="17" y="19.5" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-size="11.5" font-weight="800">' +
      label +
      '</text>' +
      '</svg>'
    );
  }

  function normalizePoiCollection(list) {
    var changed = false;
    var visitCounter = 0;
    var needGeocode = [];

    for (var i = 0; i < list.length; i += 1) {
      var poi = list[i];
      if (!poi || typeof poi !== 'object') continue;

      if (isToVisitPoi(poi)) {
        if (hasAssignedTruffleSpecies(poi)) {
          delete poi.type;
          delete poi.visitNumber;
          var knownMuniPromoted =
            poi.municipality ||
            extractMunicipalityFromText(poi.note) ||
            findNearestKnownMunicipality(poi.lat, poi.lng, list);
          if (knownMuniPromoted) {
            poi.municipality = knownMuniPromoted;
          } else if (typeof poi.lat === 'number' && typeof poi.lng === 'number') {
            needGeocode.push(poi);
          }
          var promotedNote = buildPromotedTruffleNote(knownMuniPromoted, poi.note, poi.marker);
          if (poi.note !== promotedNote) {
            poi.note = promotedNote;
          }
          changed = true;
          continue;
        }

        visitCounter += 1;
        if (poi.type !== 'to_visit') {
          poi.type = 'to_visit';
          changed = true;
        }
        if (poi.visitNumber !== visitCounter) {
          poi.visitNumber = visitCounter;
          changed = true;
        }

        var knownMuni =
          poi.municipality ||
          extractMunicipalityFromText(poi.note) ||
          findNearestKnownMunicipality(poi.lat, poi.lng, list);

        if (knownMuni && poi.municipality !== knownMuni) {
          poi.municipality = knownMuni;
          changed = true;
        } else if (!knownMuni && typeof poi.lat === 'number' && typeof poi.lng === 'number') {
          needGeocode.push(poi);
        }

        var formattedVisitNote = buildNumberedVisitNote(visitCounter, knownMuni, poi.note);
        if (poi.note !== formattedVisitNote) {
          poi.note = formattedVisitNote;
          changed = true;
        }
      }
    }

    return {
      list: list,
      changed: changed,
      needGeocode: needGeocode
    };
  }

  function enrichMissingMunicipalitiesAsync(poisToResolve) {
    if (!poisToResolve || poisToResolve.length === 0) return;

    poisToResolve.forEach(function (targetPoi) {
      resolveMunicipalityAsync(targetPoi.lat, targetPoi.lng).then(function (muni) {
        if (!muni) return;
        var currentList = readPoiList();
        var updated = false;
        for (var i = 0; i < currentList.length; i += 1) {
          var item = currentList[i];
          if (!item) continue;
          var sameId = targetPoi.id && item.id === targetPoi.id;
          var sameCoords =
            typeof item.lat === 'number' &&
            typeof item.lng === 'number' &&
            Math.abs(item.lat - targetPoi.lat) < 0.00015 &&
            Math.abs(item.lng - targetPoi.lng) < 0.00015;
          if (sameId || sameCoords) {
            item.municipality = muni;
            if (isToVisitPoi(item)) {
              item.note = buildNumberedVisitNote(item.visitNumber || 1, muni, item.note);
            } else if (hasAssignedTruffleSpecies(item)) {
              item.note = buildPromotedTruffleNote(muni, item.note, item.marker);
            }
            updated = true;
          }
        }
        if (updated) {
          writePoiList(currentList);
          syncAllViews();
        }
      });
    });
  }

  function updateDomVisitCardsAndMarkers() {
    var list = readPoiList();
    var visitPois = list.filter(isToVisitPoi);

    var cards = document.querySelectorAll('.poi-card, .saved-poi-card, [data-poi-index], [data-poi-id]');
    cards.forEach(function (card) {
      var text = card.textContent || '';
      var matchedVisit = null;
      for (var i = 0; i < visitPois.length; i += 1) {
        var vp = visitPois[i];
        var latStr = Number(vp.lat).toFixed(4);
        if (text.indexOf(latStr) !== -1) {
          matchedVisit = vp;
          break;
        }
      }
      if (!matchedVisit) return;

      var num = matchedVisit.visitNumber || 1;
      var svgHost = card.querySelector('.st-visit-svg-icon, svg');
      if (svgHost && svgHost.closest('.st-visit-svg-icon')) {
        svgHost.closest('.st-visit-svg-icon').innerHTML = buildNumberedVisitSvg(num);
      } else if (svgHost && svgHost.parentElement && svgHost.parentElement.className.indexOf('icon') !== -1) {
        svgHost.parentElement.innerHTML = buildNumberedVisitSvg(num);
      }

      var titleEl = card.querySelector('h3, h4, .poi-title, strong');
      if (titleEl && matchedVisit.note) {
        var currentTitle = titleEl.textContent.trim();
        if (/^#?\d*\s*da visitare/i.test(currentTitle) && currentTitle !== matchedVisit.note) {
          titleEl.textContent = matchedVisit.note;
        }
      }
    });

    var markerIcons = document.querySelectorAll('.leaflet-marker-icon');
    markerIcons.forEach(function (iconEl) {
      if (iconEl.innerHTML.indexOf('stVisitGrad') === -1 && iconEl.innerHTML.indexOf('#0288d1') === -1) {
        return;
      }
      var titleAttr = iconEl.getAttribute('title') || '';
      var matched = null;
      for (var j = 0; j < visitPois.length; j += 1) {
        var p = visitPois[j];
        if (titleAttr && p.note && titleAttr.indexOf(stripVisitPrefixes(p.note).slice(0, 12)) !== -1) {
          matched = p;
          break;
        }
      }
      if (!matched && visitPois.length === 1) {
        matched = visitPois[0];
      }
      if (matched && matched.visitNumber) {
        var textNode = iconEl.querySelector('text');
        if (textNode && textNode.textContent !== String(matched.visitNumber)) {
          textNode.textContent = String(matched.visitNumber);
        }
      }
    });
  }

  function enhanceLongPressDialogWithMunicipality() {
    var dialogs = document.querySelectorAll('div, form');
    dialogs.forEach(function (dlg) {
      if (dlg.dataset.stMuniFieldInjected === '1') return;
      var txt = dlg.textContent || '';
      if (txt.indexOf('Nuovo Posto da Visitare') === -1 && txt.indexOf('Salva in Elenco') === -1) {
        return;
      }
      var noteInput = dlg.querySelector('input[type="text"], textarea');
      if (!noteInput || !noteInput.parentElement) return;

      dlg.dataset.stMuniFieldInjected = '1';

      var coordMatch = txt.match(/(-?\d+\.\d{3,})\s*,\s*(-?\d+\.\d{3,})/);
      var lat = coordMatch ? parseFloat(coordMatch[1]) : NaN;
      var lng = coordMatch ? parseFloat(coordMatch[2]) : NaN;

      var muniWrapper = document.createElement('div');
      muniWrapper.style.marginBottom = '10px';

      var muniLabel = document.createElement('label');
      muniLabel.textContent = 'Comune e Provincia (auto / modificabile)';
      muniLabel.style.display = 'block';
      muniLabel.style.fontSize = '12px';
      muniLabel.style.color = '#90caf9';
      muniLabel.style.marginBottom = '4px';

      var muniInput = document.createElement('input');
      muniInput.type = 'text';
      muniInput.placeholder = 'Es. Alvignano (CE)';
      muniInput.style.width = '100%';
      muniInput.style.boxSizing = 'border-box';
      muniInput.style.padding = '8px 10px';
      muniInput.style.borderRadius = '8px';
      muniInput.style.border = '1px solid rgba(144,202,249,0.4)';
      muniInput.style.background = '#0d1b2a';
      muniInput.style.color = '#ffffff';
      muniInput.style.fontSize = '14px';

      muniWrapper.appendChild(muniLabel);
      muniWrapper.appendChild(muniInput);
      noteInput.parentElement.insertBefore(muniWrapper, noteInput);

      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        var near = findNearestKnownMunicipality(lat, lng, readPoiList());
        if (near) muniInput.value = near;
        resolveMunicipalityAsync(lat, lng).then(function (resolved) {
          if (resolved && !muniInput.value.trim()) {
            muniInput.value = resolved;
          }
        });
      }

      var saveBtn = Array.from(dlg.querySelectorAll('button')).find(function (b) {
        return /salva/i.test(b.textContent || '');
      });
      if (saveBtn) {
        saveBtn.addEventListener(
          'click',
          function () {
            var chosenMuni = muniInput.value.trim();
            if (!chosenMuni || Number.isNaN(lat) || Number.isNaN(lng)) return;
            var cache = readMuniCache();
            cache[coordCacheKey(lat, lng)] = chosenMuni;
            writeMuniCache(cache);
            setTimeout(function () {
              syncAllViews();
            }, 80);
          },
          true
        );
      }
    });
  }

  function syncAllViews() {
    var list = readPoiList();
    var res = normalizePoiCollection(list);
    if (res.changed) {
      writePoiList(res.list);
    }
    if (res.needGeocode.length > 0) {
      enrichMissingMunicipalitiesAsync(res.needGeocode);
    }
    updateDomVisitCardsAndMarkers();
  }

  function installStorageHook() {
    var origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (key) {
      origSetItem.apply(localStorage, arguments);
      if (key === STORAGE_KEY && !isInternalSave) {
        setTimeout(function () {
          syncAllViews();
        }, 30);
      }
    };
  }

  function init() {
    installStorageHook();
    syncAllViews();

    var obsTimer = null;
    var observer = new MutationObserver(function () {
      if (obsTimer) return;
      obsTimer = setTimeout(function () {
        obsTimer = null;
        enhanceLongPressDialogWithMunicipality();
        updateDomVisitCardsAndMarkers();
      }, 180);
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
