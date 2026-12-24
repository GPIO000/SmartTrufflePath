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

  async function writeNativeAndroidBackup(jsonString, { manual = false } = {}) {
    const Filesystem = window.Capacitor?.Plugins?.Filesystem;
    if (!Filesystem || typeof Filesystem.writeFile !== 'function') return false;

    const fullPath = `${CAPACITOR_BACKUP_SUBDIR}/${BACKUP_FILE_NAME}`;
    const candidateDirs = ['DOCUMENTS', 'DATA'];

    for (let i = 0; i < candidateDirs.length; i += 1) {
      const directory = candidateDirs[i];
      try {
        if (typeof Filesystem.mkdir === 'function') {
          await Filesystem.mkdir({
            path: CAPACITOR_BACKUP_SUBDIR,
            directory,
            recursive: true
          }).catch(() => {});
        }

        await Filesystem.writeFile({
          path: fullPath,
          data: jsonString,
          directory,
          encoding: 'utf8',
          recursive: true
        });

        const label = directory === 'DOCUMENTS'
          ? `Documenti/${CAPACITOR_BACKUP_SUBDIR}`
          : `Memoria App/${CAPACITOR_BACKUP_SUBDIR}`;

        localStorage.setItem('backup_dir_label', label);
        updateBackupStatusUI(label, true);

        if (manual && typeof window.showToast === 'function') {
          window.showToast(`Backup salvato in ${label}/${BACKUP_FILE_NAME}`, 'success');
        }
        return true;
      } catch {
        // Prova directory successiva
      }
    }

    return false;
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

  async function safePerformBackup({ manual = false } = {}) {
    if (saveInProgress) return false;
    saveInProgress = true;

    try {
      const { payload, activeDataCount } = collectValidBackupPayload();

      // Protezione anti-sovrascrittura vuota: non sovrascrive mai un backup con dati vuoti
      if (activeDataCount === 0) {
        if (manual && typeof window.showToast === 'function') {
          window.showToast('Nessun dato presente da salvare: sovrascrittura vuota bloccata.', 'info');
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
        const nativeOk = await writeNativeAndroidBackup(jsonString, { manual });
        if (nativeOk) {
          localStorage.setItem(LAST_NONEMPTY_SNAPSHOT_KEY, jsonString);
          return true;
        }
      }

      // Fallback Web / File System Access API
      if (manual) {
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
        if (typeof window.showToast === 'function') {
          window.showToast(`Backup scaricato: ${BACKUP_FILE_NAME}`, 'success');
        }
        return true;
      }

      return false;
    } finally {
      saveInProgress = false;
    }
  }

  function interceptBackupButtons() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action="forceLocalBackupNow"]');
      if (!btn) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void safePerformBackup({ manual: true });
    }, true);

    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action="configureAutomaticBackupFolder"]');
      if (!btn) return;
      if (!isNativeCapacitor()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void safePerformBackup({ manual: true });
    }, true);
  }

  function hookLocalStorageChanges() {
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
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
    interceptBackupButtons();
    hookLocalStorageChanges();

    if (isNativeCapacitor() && !localStorage.getItem('backup_dir_label')) {
      localStorage.setItem('backup_dir_label', `Documenti/${CAPACITOR_BACKUP_SUBDIR}`);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
