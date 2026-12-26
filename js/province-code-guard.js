/**
 * SmartTrufflePath - Protezione Estrazione Sigle Provincia (province-code-guard.js)
 * Evita che eventuali sigle di specie tra parentesi dopo il separatore ("—" o " - ")
 * come (NO), (BP), (NP), (NM), (SE), (UN), (BM), (BR), (MO), (NL) vengano scambiate
 * per sigle di province italiane (es. NO = Novara).
 * Posizione nel repository: js/province-code-guard.js e public/js/province-code-guard.js
 */
(function () {
  'use strict';

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const VALID_PROVINCES = new Set([
    'AG', 'AL', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AT', 'AV', 'BA', 'BG', 'BI', 'BL', 'BN', 'BO',
    'BR', 'BS', 'BT', 'BZ', 'CA', 'CB', 'CE', 'CH', 'CL', 'CN', 'CO', 'CR', 'CS', 'CT', 'CZ',
    'EN', 'FC', 'FE', 'FG', 'FI', 'FM', 'FR', 'GE', 'GO', 'GR', 'IM', 'IS', 'KR', 'LC', 'LE',
    'LI', 'LO', 'LT', 'LU', 'MB', 'MC', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NA', 'NO', 'NU',
    'OR', 'PA', 'PC', 'PD', 'PE', 'PG', 'PI', 'PN', 'PO', 'PR', 'PT', 'PU', 'PV', 'PZ', 'RA',
    'RC', 'RE', 'RG', 'RI', 'RM', 'RN', 'RO', 'SA', 'SI', 'SO', 'SP', 'SR', 'SS', 'SU', 'SV',
    'TA', 'TE', 'TN', 'TO', 'TP', 'TR', 'TS', 'TV', 'UD', 'VA', 'VB', 'VC', 'VE', 'VI', 'VR',
    'VT', 'VV'
  ]);

  function sanitizeLocationForProvince(rawText) {
    const geoPart = String(rawText || '').split('—')[0].split(' - ')[0].trim();
    return geoPart.replace(/\(([A-Za-z]{2})\)/g, (full, code) => {
      const upper = code.toUpperCase();
      if (SPECIES_BADGE_CODES.has(upper) || !VALID_PROVINCES.has(upper)) {
        return '';
      }
      return `(${upper})`;
    }).replace(/\s{2,}/g, ' ').trim();
  }

  function extractSafeProvinceCode(rawText) {
    const cleaned = sanitizeLocationForProvince(rawText);
    const matches = cleaned.match(/\(([A-Z]{2})\)/g);
    if (matches && matches.length > 0) {
      return matches[0].replace(/[()]/g, '');
    }
    return null;
  }

  window.SmartTruffleProvinceGuard = {
    sanitizeLocationForProvince,
    extractSafeProvinceCode
  };

  // Normalizza in sicurezza i dati letti dallo storage se presenti sigle specie dopo la provincia
  const origGetItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key) {
    const val = origGetItem.apply(this, arguments);
    if (!val || (key !== 'poi_list' && key !== 'storico_raccolta_giornaliera')) {
      return val;
    }
    try {
      const arr = JSON.parse(val);
      if (!Array.isArray(arr)) return val;
      let changed = false;
      arr.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const field = key === 'poi_list' ? 'note' : 'luogo';
        if (typeof item[field] === 'string' && /\([A-Za-z]{2}\)/.test(item[field])) {
          const parts = item[field].split('—');
          if (parts.length > 1) {
            const cleanHead = sanitizeLocationForProvince(parts[0]);
            const rebuilt = [cleanHead, ...parts.slice(1)].join('—');
            if (rebuilt !== item[field]) {
              item[field] = rebuilt;
              changed = true;
            }
          }
        }
      });
      return changed ? JSON.stringify(arr) : val;
    } catch {
      return val;
    }
  };
})();
