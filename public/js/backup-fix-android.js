(function () {
  'use strict';

  const BACKUP_FILE_NAME = 'backup_truffle_automatico.json';
  const CAPACITOR_BACKUP_SUBDIR = 'SmartTrufflePath/file backup';
  const LAST_NONEMPTY_SNAPSHOT_KEY = 'smarttruffle_last_valid_backup_json';

  const DATA_KEYS = [
    'tesserino_data',
    'pagopa_data',
    'archivio_documenti_list',
    'f24_data',
    'storico_vendite',
    'luoghi_raccolta',
    'poi_list',
    'dogs_list',
    'cane_data',
    'polizze_list',
    'storico_raccolta_giornaliera',
    'rubrica_clienti',
    'spese_list',
    'vet_history_list',
    'heat_diary_list',
    'vet_clinics_list',
    'calendari_tartufi_custom',
    'note_regionali_tartufi',
    'truffle_forecast_feedback',
    'offline_regioni_preferite'
  ];

  const BACKUP_RESTORE_MAP = {
    tesserino: 'tesserino_data',
    pagopa: 'pagopa_data',
    archivioDocumentiList: 'archivio_documenti_list',
    f24: 'f24_data',
    storicoVendite: 'storico_vendite',
    luoghiRaccolta: 'luoghi_raccolta',
    archivioLuoghiRaccolta: 'luoghi_raccolta',
    archivioAreeLuoghiRaccolta: 'luoghi_raccolta',
    poiList: 'poi_list',
    dogsList: 'dogs_list',
    caneData: 'cane_data',
    polizzeList: 'polizze_list',
    storicoRaccolta: 'storico_raccolta_giornaliera',
    rubricaClienti: 'rubrica_clienti',
    speseList: 'spese_list',
    vetHistoryList: 'vet_history_list',
    heatDiaryList: 'heat_diary_list',
    vetClinicsList: 'vet_clinics_list',
    calendariTartufiCustom: 'calendari_tartufi_custom',
    noteRegionaliTartufi: 'note_regionali_tartufi',
    truffleForecastFeedback: 'truffle_forecast_feedback',
    offlineRegioniPreferite: 'offline_regioni_preferite',
    backupDirLabel: 'backup_dir_label'
  };

  let saveInProgress = false;
  let debounceTimer = null;

  function getCapacitorFilesystem() {
    return window.Capacitor?.Plugins?.Filesystem || null;
  }

  function getCapacitorShare() {
    return window.Capacitor?.Plugins?.Share || null;
  }

  function isNativeCapacitor() {
    return Boolean(
      window.Capacitor &&
      ((typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
        getCapacitorFilesystem())
    );
  }

  function hasMeaningfulValue(rawVal) {
    if (rawVal === null || rawVal === undefined) return false;
    const trimmed = String(rawVal).trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '[]' || trimmed === '{}') {
      return false;
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.length > 0;
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.regioni) && Object.keys(parsed).length <= 2) {
          return parsed.regioni.length > 0;
        }
        return Object.keys(parsed).length > 0;
      }
      return Boolean(parsed);
    } catch {
      return trimmed.length > 0;
    }
  }

  function collectValidBackupPayload() {
    const payload = {
      tesserino: localStorage.getItem('tesserino_data'),
      pagopa: localStorage.getItem('pagopa_data'),
      archivioDocumentiList: localStorage.getItem('archivio_documenti_list'),
      f24: localStorage.getItem('f24_data'),
      storicoVendite: localStorage.getItem('storico_vendite'),
      luoghiRaccolta: localStorage.getItem('luoghi_raccolta'),
      archivioLuoghiRaccolta: localStorage.getItem('luoghi_raccolta'),
      archivioAreeLuoghiRaccolta: localStorage.getItem('luoghi_raccolta'),
      poiList: localStorage.getItem('poi_list'),
      dogsList: localStorage.getItem('dogs_list'),
      caneData: localStorage.getItem('cane_data'),
      polizzeList: localStorage.getItem('polizze_list'),
      storicoRaccolta: localStorage.getItem('storico_raccolta_giornaliera'),
      rubricaClienti: localStorage.getItem('rubrica_clienti'),
      speseList: localStorage.getItem('spese_list'),
      vetHistoryList: localStorage.getItem('vet_history_list'),
      heatDiaryList: localStorage.getItem('heat_diary_list'),
      vetClinicsList: localStorage.getItem('vet_clinics_list'),
      calendariTartufiCustom: localStorage.getItem('calendari_tartufi_custom'),
      noteRegionaliTartufi: localStorage.getItem('note_regionali_tartufi'),
      truffleForecastFeedback: localStorage.getItem('truffle_forecast_feedback'),
      offlineRegioniPreferite: localStorage.getItem('offline_regioni_preferite'),
      backupDirLabel: localStorage.getItem('backup_dir_label'),
      savedAt: new Date().toISOString()
    };

    const activeDataCount = DATA_KEYS.reduce(
      (acc, k) => acc + (hasMeaningfulValue(localStorage.getItem(k)) ? 1 : 0),
      0
    );
    return { payload, activeDataCount };
  }

  function updateBackupStatusUI(destinationLabel, ok) {
    const destEl = document.getElementById('local-backup-destination');
    if (destEl && destinationLabel) {
      destEl.textContent = `Percorso backup registrato: ${destinationLabel}`;
    }
    const statusEl = document.getElementById('local-backup-status');
    if (statusEl && ok) {
      statusEl.textContent = `Stato ultimo backup: OK - ${new Date().toLocaleString('it-IT')}`;
    }
  }

  function notifyUser(message, type) {
    if (typeof window.showToast === 'function') {
      window.showToast(message, type);
    } else {
      window.alert(message);
    }
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return window.btoa(binary);
  }

  function base64ToUtf8(b64) {
    const binary = window.atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  async function tryWriteToDirectory(Filesystem, directory, jsonString) {
    const fullPath = `${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
    if (typeof Filesystem.mkdir === 'function') {
      await Filesystem.mkdir({
        path: CAPACITOR_BACKUP_SUBDIR,
        directory,
        recursive: true
      }).catch(() => {});
    }

    if (typeof Filesystem.deleteFile === 'function') {
      await Filesystem.deleteFile({ path: fullPath, directory }).catch(() => {});
    }

    let writeRes;
    try {
      writeRes = await Filesystem.writeFile({
        path: fullPath,
        data: jsonString,
        directory,
        encoding: 'utf8',
        recursive: true
      });
    } catch {
      const base64Payload = utf8ToBase64(jsonString);
      writeRes = await Filesystem.writeFile({
        path: fullPath,
        data: base64Payload,
        directory,
        recursive: true
      });
    }

    if (typeof Filesystem.readFile === 'function') {
      const checkUtf8 = await Filesystem.readFile({
        path: fullPath,
        directory,
        encoding: 'utf8'
      }).catch(() => null);

      let decoded = checkUtf8 && typeof checkUtf8.data === 'string' ? checkUtf8.data : '';
      if (!decoded || !decoded.trim().startsWith('{')) {
        const checkRaw = await Filesystem.readFile({ path: fullPath, directory }).catch(() => null);
        if (checkRaw && typeof checkRaw.data === 'string') {
          decoded = checkRaw.data.trim().startsWith('{') ? checkRaw.data : base64ToUtf8(checkRaw.data);
        }
      }

      if (!decoded || decoded.trim().length < 25) {
        throw new Error(`File scritto vuoto su ${directory}`);
      }
    }

    let uri = writeRes && writeRes.uri ? writeRes.uri : '';
    if (!uri && typeof Filesystem.getUri === 'function') {
      const uriRes = await Filesystem.getUri({ path: fullPath, directory }).catch(() => null);
      uri = uriRes && uriRes.uri ? uriRes.uri : '';
    }

    return { directory, uri };
  }

  async function writeNativeAndroidBackup(jsonString, { manual = false, shareAfterWrite = false } = {}) {
    const Filesystem = getCapacitorFilesystem();
    if (!Filesystem || typeof Filesystem.writeFile !== 'function') {
      return { ok: false, error: 'Plugin Filesystem non disponibile' };
    }

    if (typeof Filesystem.requestPermissions === 'function') {
      await Filesystem.requestPermissions().catch(() => {});
    }

    const candidateDirs = ['DOCUMENTS', 'DATA', 'CACHE'];
    let lastError = '';

    for (let i = 0; i < candidateDirs.length; i += 1) {
      const dir = candidateDirs[i];
      try {
        const res = await tryWriteToDirectory(Filesystem, dir, jsonString);
        const label = dir === 'DOCUMENTS'
          ? `Documenti/${CAPACITOR_BACKUP_SUBDIR}`
          : dir === 'DATA'
            ? `Memoria App/${CAPACITOR_BACKUP_SUBDIR}`
            : `Cache App/${CAPACITOR_BACKUP_SUBDIR}`;

        localStorage.setItem('backup_dir_label', label);
        updateBackupStatusUI(label, true);

        if (manual) {
          notifyUser(`Backup salvato in ${label}/${BACKUP_FILE_NAME}`, 'success');
        }

        if (shareAfterWrite) {
          const Share = getCapacitorShare();
          if (Share && typeof Share.share === 'function' && res.uri) {
            setTimeout(() => {
              Share.share({
                title: 'Backup Smart Truffle Path',
                text: 'File di backup Smart Truffle Path',
                url: res.uri,
                dialogTitle: 'Salva o condividi il file di backup'
              }).catch(() => {});
            }, 250);
          }
        }

        return { ok: true, label, uri: res.uri };
      } catch (err) {
        lastError = err && err.message ? err.message : String(err);
      }
    }

    return { ok: false, error: lastError || 'Scrittura fallita' };
  }

  function triggerBrowserBlobDownload(jsonString) {
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = BACKUP_FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function safePerformBackup({ manual = false, shareAfterWrite = false } = {}) {
    if (manual) {
      saveInProgress = false;
    } else if (saveInProgress) {
      return false;
    }
    saveInProgress = true;

    try {
      const { payload, activeDataCount } = collectValidBackupPayload();

      if (activeDataCount === 0) {
        if (manual) {
          notifyUser('Nessun dato presente nell’app da salvare nel backup.', 'info');
        }
        return false;
      }

      const jsonString = JSON.stringify(payload, null, 2);
      if (!jsonString || jsonString.length < 30) return false;

      const previousValid = localStorage.getItem(LAST_NONEMPTY_SNAPSHOT_KEY);
      if (!manual && previousValid === jsonString) {
        return true;
      }

      if (isNativeCapacitor()) {
        const nativeRes = await writeNativeAndroidBackup(jsonString, { manual, shareAfterWrite });
        if (nativeRes.ok) {
          localStorage.setItem(LAST_NONEMPTY_SNAPSHOT_KEY, jsonString);
          return true;
        }
        if (manual) {
          notifyUser(`Errore salvataggio su Android (${nativeRes.error}). Provo il download standard…`, 'error');
        }
      }

      if (manual) {
        try {
          triggerBrowserBlobDownload(jsonString);
          localStorage.setItem(LAST_NONEMPTY_SNAPSHOT_KEY, jsonString);
          updateBackupStatusUI('Download dispositivo', true);
          notifyUser(`Backup scaricato: ${BACKUP_FILE_NAME}`, 'success');
          return true;
        } catch (err) {
          const msg = err && err.message ? err.message : 'errore sconosciuto';
          notifyUser(`Impossibile salvare il backup: ${msg}`, 'error');
          return false;
        }
      }

      return false;
    } finally {
      saveInProgress = false;
    }
  }

  async function restoreFromLatestDocumentsBackup() {
    const Filesystem = getCapacitorFilesystem();
    let rawJson = '';
    let sourceLabel = '';

    if (Filesystem && typeof Filesystem.readFile === 'function') {
      const fullPath = `${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
      const candidateDirs = ['DOCUMENTS', 'DATA', 'CACHE'];

      for (let i = 0; i < candidateDirs.length; i += 1) {
        const directory = candidateDirs[i];
        try {
          const resUtf8 = await Filesystem.readFile({
            path: fullPath,
            directory,
            encoding: 'utf8'
          }).catch(() => null);

          let textData = resUtf8 && typeof resUtf8.data === 'string' ? resUtf8.data : '';
          if (!textData || !textData.trim().startsWith('{')) {
            const resRaw = await Filesystem.readFile({ path: fullPath, directory }).catch(() => null);
            if (resRaw && typeof resRaw.data === 'string') {
              textData = resRaw.data.trim().startsWith('{') ? resRaw.data : base64ToUtf8(resRaw.data);
            }
          }

          if (textData.trim().length > 20) {
            rawJson = textData;
            sourceLabel = directory === 'DOCUMENTS'
              ? `Documenti/${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`
              : `Memoria App/${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
            break;
          }
        } catch {
          // Prova directory successiva
        }
      }
    }

    if (!rawJson) {
      const cachedSnapshot = localStorage.getItem(LAST_NONEMPTY_SNAPSHOT_KEY);
      if (cachedSnapshot && cachedSnapshot.trim().length > 20) {
        rawJson = cachedSnapshot;
        sourceLabel = 'copia interna recente dell’app';
      }
    }

    if (!rawJson) {
      notifyUser('Nessun file di backup valido trovato in Documenti/SmartTrufflePath/file backup.', 'error');
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Formato non valido');
      }
    } catch {
      notifyUser('Il file di backup trovato non è valido o è danneggiato.', 'error');
      return;
    }

    const keysToRestore = Object.entries(BACKUP_RESTORE_MAP).filter(([jsonKey]) =>
      Object.prototype.hasOwnProperty.call(parsed, jsonKey) &&
      parsed[jsonKey] !== null &&
      parsed[jsonKey] !== undefined
    );

    if (keysToRestore.length === 0) {
      notifyUser('Il file di backup trovato non contiene dati da ripristinare.', 'info');
      return;
    }

    const savedDate = parsed.savedAt ? new Date(parsed.savedAt).toLocaleString('it-IT') : 'data non disponibile';
    const confirmed = window.confirm(
      `Ripristinare l'ultimo backup trovato in:\n${sourceLabel}\n(Salvataggio: ${savedDate})?\n\nI dati attuali verranno sostituiti con quelli del backup.`
    );
    if (!confirmed) return;

    keysToRestore.forEach(([jsonKey, storageKey]) => {
      const val = parsed[jsonKey];
      localStorage.setItem(storageKey, typeof val === 'string' ? val : JSON.stringify(val));
    });

    notifyUser('Backup ripristinato con successo!', 'success');
    setTimeout(() => {
      window.location.reload();
    }, 700);
  }

  function handleManualBackupFileInput(event) {
    const input = event.target;
    const file = input && input.files && input.files[0];
    if (!file) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const reader = new FileReader();
    reader.onload = function (loadEvent) {
      try {
        const rawText = String(loadEvent.target?.result || '').trim();
        if (!rawText) {
          throw new Error('File vuoto');
        }

        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Formato JSON non valido');
        }

        let sourceObj = parsed;
        if (typeof parsed.smarttruffle_last_valid_backup_json === 'string' && !parsed.poiList && !parsed.storicoVendite) {
          sourceObj = JSON.parse(parsed.smarttruffle_last_valid_backup_json);
        }

        let restoredCount = 0;

        // 1. Ripristina dal formato backup standard (es. poiList, storicoVendite, tesserino...)
        Object.entries(BACKUP_RESTORE_MAP).forEach(([jsonKey, storageKey]) => {
          if (!Object.prototype.hasOwnProperty.call(sourceObj, jsonKey)) return;
          const val = sourceObj[jsonKey];
          if (val === null || val === undefined) return;
          const serialized = typeof val === 'string' ? val : JSON.stringify(val);
          localStorage.setItem(storageKey, serialized);
          restoredCount += 1;
        });

        // 2. Fallback: se il file contiene direttamente le chiavi raw di localStorage (es. poi_list, storico_vendite...)
        if (restoredCount === 0) {
          DATA_KEYS.forEach((storageKey) => {
            if (!Object.prototype.hasOwnProperty.call(sourceObj, storageKey)) return;
            const val = sourceObj[storageKey];
            if (val === null || val === undefined) return;
            const serialized = typeof val === 'string' ? val : JSON.stringify(val);
            localStorage.setItem(storageKey, serialized);
            restoredCount += 1;
          });
        }

        if (restoredCount === 0) {
          notifyUser('Nessun dato valido trovato nel file selezionato.', 'error');
          input.value = '';
          return;
        }

        notifyUser(`✅ Backup ripristinato con successo (${restoredCount} sezioni)!`, 'success');
        setTimeout(() => {
          window.location.reload();
        }, 700);
      } catch (err) {
        const reason = err && err.message ? err.message : 'errore lettura file';
        notifyUser(`❌ Impossibile ripristinare il file: ${reason}`, 'error');
        input.value = '';
      }
    };

    reader.onerror = function () {
      notifyUser('❌ Errore durante la lettura del file dal dispositivo.', 'error');
      input.value = '';
    };

    reader.readAsText(file, 'utf-8');
  }

  function handleBackupButtonClick(event) {
    const btn = event.target && typeof event.target.closest === 'function'
      ? event.target.closest('button')
      : null;
    if (!btn) return;

    const action = btn.dataset.action || '';
    const text = (btn.textContent || '').trim().toLowerCase();

    if (action === 'forceLocalBackupNow' || text.includes('salva backup ora')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void safePerformBackup({ manual: true, shareAfterWrite: true });
      return;
    }

    if ((action === 'configureAutomaticBackupFolder' || text.includes('imposta cartella backup')) && isNativeCapacitor()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void safePerformBackup({ manual: true, shareAfterWrite: false });
    }
  }

  function injectDirectRestoreButton() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'export') return;
    if (document.getElementById('btn-restore-latest-documents')) return;

    const restoreLabel = activeView.querySelector('input#restore-backup-file')?.closest('label');
    if (!restoreLabel || !restoreLabel.parentElement) return;

    const directBtn = document.createElement('button');
    directBtn.type = 'button';
    directBtn.id = 'btn-restore-latest-documents';
    directBtn.className = 'overlay-btn';
    directBtn.style.cssText = 'margin-top:10px; width:100%; background:#0284c7;';
    directBtn.textContent = '🔄 Ripristina Ultimo Backup da Documenti';
    directBtn.addEventListener('click', () => {
      void restoreFromLatestDocumentsBackup();
    });

    restoreLabel.insertAdjacentElement('afterend', directBtn);
  }

  function hookLocalStorageChanges() {
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, _value) {
      origSetItem.apply(this, arguments);
      if (this === window.localStorage && DATA_KEYS.includes(key)) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          void safePerformBackup({ manual: false });
        }, 800);
      }
    };
  }

  function init() {
    document.addEventListener('click', handleBackupButtonClick, true);
    document.addEventListener('change', (event) => {
      if (event.target && event.target.id === 'restore-backup-file') {
        handleManualBackupFileInput(event);
      }
    }, true);
    hookLocalStorageChanges();
    injectDirectRestoreButton();

    if (isNativeCapacitor() && !localStorage.getItem('backup_dir_label')) {
      localStorage.setItem('backup_dir_label', `Documenti/${CAPACITOR_BACKUP_SUBDIR}`);
    }

    const observer = new MutationObserver(() => {
      injectDirectRestoreButton();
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
