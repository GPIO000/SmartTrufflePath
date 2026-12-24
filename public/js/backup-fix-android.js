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

  function isNativeCapacitor() {
    return Boolean(
      window.Capacitor &&
      ((typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
        window.Capacitor.Plugins?.Filesystem)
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

    const activeDataCount = DATA_KEYS.reduce((acc, k) => acc + (hasMeaningfulValue(localStorage.getItem(k)) ? 1 : 0), 0);
    return { payload, activeDataCount };
  }

  function updateBackupStatusUI(destinationLabel, ok) {
    const destEl = document.getElementById('local-backup-destination');
    if (destEl && destinationLabel) {
      destEl.textContent = `Percorso backup registrato: ${destinationLabel}`;
    }
    const statusEl = document.getElementById('local-backup-status');
    if (statusEl && ok) {
      statusEl.textContent = `Stato ultimo backup automatico: OK - ${new Date().toLocaleString('it-IT')}`;
    }
  }

  function notifyUser(message, type) {
    if (typeof window.showToast === 'function') {
      window.showToast(message, type);
    } else if (type === 'error' || type === 'info') {
      window.alert(message);
    }
  }

  async function writeVerifiedFile(Filesystem, fullPath, jsonString, directory) {
    if (typeof Filesystem.mkdir === 'function') {
      await Filesystem.mkdir({
        path: CAPACITOR_BACKUP_SUBDIR,
        directory,
        recursive: true
      }).catch(() => {});
    }

    // Scrive prima su un file temporaneo per evitare di troncare/svuotare il backup valido
    const tempPath = `${CAPACITOR_BACKUP_SUBDIR}/.${BACKUP_FILE_NAME}.tmp`;

    const writeRes = await Filesystem.writeFile({
      path: tempPath,
      data: jsonString,
      directory,
      encoding: 'utf8',
      recursive: true
    });

    // Verifica immediata che il file scritto contenga davvero i dati (non 0 byte)
    let verified = false;
    if (typeof Filesystem.readFile === 'function') {
      const checkRes = await Filesystem.readFile({
        path: tempPath,
        directory,
        encoding: 'utf8'
      }).catch(() => null);
      if (checkRes && typeof checkRes.data === 'string' && checkRes.data.trim().length >= 30) {
        verified = true;
      }
    } else {
      verified = true;
    }

    if (!verified) {
      await Filesystem.deleteFile({ path: tempPath, directory }).catch(() => {});
      throw new Error('Scrittura non verificata o vuota');
    }

    await Filesystem.writeFile({
      path: fullPath,
      data: jsonString,
      directory,
      encoding: 'utf8',
      recursive: true
    });

    await Filesystem.deleteFile({ path: tempPath, directory }).catch(() => {});
    return writeRes;
  }

  async function writeNativeAndroidBackup(jsonString, { manual = false, shareAfterWrite = false } = {}) {
    const Filesystem = window.Capacitor?.Plugins?.Filesystem;
    if (!Filesystem || typeof Filesystem.writeFile !== 'function') return false;

    const fullPath = `${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
    const candidateDirs = ['DOCUMENTS', 'DATA', 'CACHE'];

    for (let i = 0; i < candidateDirs.length; i += 1) {
      const directory = candidateDirs[i];
      try {
        const writeRes = await writeVerifiedFile(Filesystem, fullPath, jsonString, directory);

        const label = directory === 'DOCUMENTS'
          ? `Documenti/${CAPACITOR_BACKUP_SUBDIR}`
          : `Memoria App/${CAPACITOR_BACKUP_SUBDIR}`;

        localStorage.setItem('backup_dir_label', label);
        updateBackupStatusUI(label, true);

        if (manual) {
          notifyUser(`Backup salvato in ${label}/${BACKUP_FILE_NAME}`, 'success');
        }

        if (shareAfterWrite) {
          const Share = window.Capacitor?.Plugins?.Share;
          let fileUri = writeRes && writeRes.uri ? writeRes.uri : '';
          if (!fileUri && typeof Filesystem.getUri === 'function') {
            const uriRes = await Filesystem.getUri({ path: fullPath, directory }).catch(() => null);
            fileUri = uriRes && uriRes.uri ? uriRes.uri : '';
          }
          if (Share && typeof Share.share === 'function' && fileUri) {
            setTimeout(() => {
              Share.share({
                title: 'Backup Smart Truffle Path',
                text: 'File di backup Smart Truffle Path',
                url: fileUri,
                dialogTitle: 'Salva o condividi il file di backup'
              }).catch(() => {});
            }, 250);
          }
        }

        return true;
      } catch {
        // Prova directory successiva
      }
    }

    return false;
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
          notifyUser('Nessun dato presente da salvare: inserisci almeno un record prima di creare il backup.', 'info');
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
        const nativeOk = await writeNativeAndroidBackup(jsonString, { manual, shareAfterWrite });
        if (nativeOk) {
          localStorage.setItem(LAST_NONEMPTY_SNAPSHOT_KEY, jsonString);
          return true;
        }
      }

      if (manual) {
        try {
          const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = BACKUP_FILE_NAME;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          localStorage.setItem(LAST_NONEMPTY_SNAPSHOT_KEY, jsonString);
          updateBackupStatusUI('Download dispositivo', true);
          notifyUser(`Backup scaricato: ${BACKUP_FILE_NAME}`, 'success');
          return true;
        } catch {
          notifyUser('Impossibile scaricare il file di backup su questo dispositivo.', 'error');
          return false;
        }
      }

      return false;
    } finally {
      saveInProgress = false;
    }
  }

  async function restoreFromLatestDocumentsBackup() {
    const Filesystem = window.Capacitor?.Plugins?.Filesystem;
    let rawJson = '';
    let sourceLabel = '';

    if (Filesystem && typeof Filesystem.readFile === 'function') {
      const fullPath = `${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
      const candidateDirs = ['DOCUMENTS', 'DATA', 'CACHE'];

      for (let i = 0; i < candidateDirs.length; i += 1) {
        const directory = candidateDirs[i];
        try {
          const res = await Filesystem.readFile({
            path: fullPath,
            directory,
            encoding: 'utf8'
          });
          if (res && typeof res.data === 'string' && res.data.trim().length > 20) {
            rawJson = res.data;
            sourceLabel = directory === 'DOCUMENTS'
              ? `Documenti/${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`
              : `Memoria App/${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
            break;
          }
        } catch {
          // Non trovato in questa directory, prova la successiva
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
      notifyUser('Nessun file di backup trovato in Documenti/SmartTrufflePath/file backup.', 'error');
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

  function bindDirectHandlersToBackupButtons() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'export') return;

    const forceBtn = activeView.querySelector('button[data-action="forceLocalBackupNow"]');
    if (forceBtn && forceBtn.dataset.backupBound !== 'true') {
      forceBtn.removeAttribute('data-action');
      forceBtn.removeAttribute('data-action-args');
      forceBtn.dataset.backupBound = 'true';
      forceBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        void safePerformBackup({ manual: true, shareAfterWrite: true });
      });
    }

    const folderBtn = activeView.querySelector('button[data-action="configureAutomaticBackupFolder"]');
    if (folderBtn && isNativeCapacitor() && folderBtn.dataset.backupBound !== 'true') {
      folderBtn.removeAttribute('data-action');
      folderBtn.removeAttribute('data-action-args');
      folderBtn.dataset.backupBound = 'true';
      folderBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        void safePerformBackup({ manual: true, shareAfterWrite: false });
      });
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
    hookLocalStorageChanges();
    bindDirectHandlersToBackupButtons();
    injectDirectRestoreButton();

    if (isNativeCapacitor() && !localStorage.getItem('backup_dir_label')) {
      localStorage.setItem('backup_dir_label', `Documenti/${CAPACITOR_BACKUP_SUBDIR}`);
    }

    const observer = new MutationObserver(() => {
      bindDirectHandlersToBackupButtons();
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
