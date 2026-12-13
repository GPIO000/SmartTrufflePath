  const DB_NAME = 'truffle-storage-db';
  const DB_VERSION = 2;
  const STORE_KV = 'kv';
  const STORE_HANDLES = 'handles';
  const AUTO_BACKUP_SNAPSHOT_KEY = 'local_auto_backup_snapshot';
  const AUTO_BACKUP_STATUS_KEY = 'local_auto_backup_status';

  let dbPromise = null;
  let localStorageOriginals = null;
  let dataChangeListener = null;
  const rawLocalStorageApi = {
    setItem: localStorage.setItem.bind(localStorage),
    removeItem: localStorage.removeItem.bind(localStorage),
    clear: localStorage.clear.bind(localStorage)
  };
  let initialized = false;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let settled = false;
      const settle = (fn, value) => {
        if (settled) return;
        settled = true;
        fn(value);
      };

      const timeoutId = setTimeout(() => {
        dbPromise = null;
        settle(reject, new Error('IndexedDB open timed out'));
      }, 5000);

      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_HANDLES)) {
          db.createObjectStore(STORE_HANDLES, { keyPath: 'key' });
        }
      };
      const rejectAndReset = (err) => { clearTimeout(timeoutId); dbPromise = null; settle(reject, err); };
      request.onsuccess = () => {
        clearTimeout(timeoutId);
        if (settled) { request.result.close(); return; }
        settle(resolve, request.result);
      };
      request.onerror = () => rejectAndReset(request.error);
      request.onblocked = () => rejectAndReset(new Error('IndexedDB open blocked'));
    });
    return dbPromise;
  }

  async function withStore(mode, worker) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KV, mode);
      const store = tx.objectStore(STORE_KV);
      let workerResult;
      try {
        workerResult = worker(store);
      } catch (error) {
        reject(error);
        return;
      }
      tx.oncomplete = () => resolve(workerResult);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  function requestToPromise(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function getAllEntries() {
    return withStore('readonly', (store) => requestToPromise(store.getAll()));
  }

  async function putEntry(key, value) {
    return withStore('readwrite', (store) => requestToPromise(store.put({ key, value })));
  }

  async function deleteEntry(key) {
    return withStore('readwrite', (store) => requestToPromise(store.delete(key)));
  }

  async function clearEntries() {
    return withStore('readwrite', (store) => requestToPromise(store.clear()));
  }

  function safeParseJSON(value, fallbackValue) {
    if (!value) return fallbackValue;
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' ? parsed : fallbackValue;
    } catch {
      return fallbackValue;
    }
  }

  function setAutomaticBackupStatus(statusValue) {
    const payload = JSON.stringify({
      ...statusValue,
      updatedAt: new Date().toISOString()
    });
    if (localStorageOriginals) {
      localStorageOriginals.setItem(AUTO_BACKUP_STATUS_KEY, payload);
      putEntry(AUTO_BACKUP_STATUS_KEY, payload).catch(() => {});
    } else {
      localStorage.setItem(AUTO_BACKUP_STATUS_KEY, payload);
    }
  }

  function getAutomaticBackupStatus() {
    return safeParseJSON(localStorage.getItem(AUTO_BACKUP_STATUS_KEY), null);
  }

  function getLatestAutomaticBackupSnapshot() {
    return safeParseJSON(localStorage.getItem(AUTO_BACKUP_SNAPSHOT_KEY), null);
  }

  async function getLatestAutomaticBackupSnapshotAsync() {
    const fromLocalStorage = getLatestAutomaticBackupSnapshot();
    if (fromLocalStorage) return fromLocalStorage;
    try {
      const entries = await getAllEntries();
      const entry = entries && entries.find((e) => e.key === AUTO_BACKUP_SNAPSHOT_KEY);
      if (entry && entry.value) return safeParseJSON(entry.value, null);
    } catch {
      // IndexedDB not available or failed; already checked localStorage above
    }
    return null;
  }

  async function saveAutomaticBackupSnapshot(data, reason = 'manual') {
    try {
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Dati da salvare non validi');
      }
      const snapshot = {
        schemaVersion: 1,
        savedAt: new Date().toISOString(),
        reason,
        data
      };
      const serialized = JSON.stringify(snapshot, null, 2);
    if (localStorageOriginals) {
      localStorageOriginals.setItem(AUTO_BACKUP_SNAPSHOT_KEY, serialized);
      await putEntry(AUTO_BACKUP_SNAPSHOT_KEY, serialized);
    } else {
      localStorage.setItem(AUTO_BACKUP_SNAPSHOT_KEY, serialized);
    }

    let percorsoMessaggio = 'Backup automatico locale aggiornato';
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
      const { Filesystem } = window.Capacitor.Plugins;
      const nomeFile = `backup_automatico_${new Date().toISOString().slice(0,10)}.json`;
      await Filesystem.writeFile({
        path: `SmartTrufflePath/file backup/${nomeFile}`,
        data: serialized,
        directory: 'DOCUMENTS',
        encoding: 'utf8',
        recursive: true
      });
      percorsoMessaggio = `Salvato in Documenti/SmartTrufflePath/file backup/${nomeFile}`;
    }

    setAutomaticBackupStatus({
      ok: true,
      message: percorsoMessaggio,
      savedAt: snapshot.savedAt,
      reason
    });
          return { ok: true, snapshot };
  } catch (error) {
      setAutomaticBackupStatus({
        ok: false,
        message: error.message || 'Backup automatico locale fallito'
      });
      return { ok: false, error };
    }
  }

  function notifyDataChange(key, type = 'write') {
    if (key !== AUTO_BACKUP_SNAPSHOT_KEY && key !== AUTO_BACKUP_STATUS_KEY && typeof dataChangeListener === 'function') {
      dataChangeListener(key, type);
    }
  }

  function patchLocalStorage() {
    if (localStorageOriginals) return;
    localStorageOriginals = {
      setItem: localStorage.setItem.bind(localStorage),
      removeItem: localStorage.removeItem.bind(localStorage),
      clear: localStorage.clear.bind(localStorage)
    };

    localStorage.setItem = (key, value) => {
      const normalizedValue = String(value);
      localStorageOriginals.setItem(key, normalizedValue);
      putEntry(key, normalizedValue).catch(() => {});
      notifyDataChange(key, 'write');
    };

    localStorage.removeItem = (key) => {
      localStorageOriginals.removeItem(key);
      deleteEntry(key).catch(() => {});
      notifyDataChange(key, 'delete');
    };

    localStorage.clear = () => {
      const keys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k) keys.push(k);
      }
      localStorageOriginals.clear();
      clearEntries().catch(() => {});
      keys.forEach((k) => notifyDataChange(k, 'delete'));
    };
  }

  function setDataChangeListener(fn) {
    dataChangeListener = typeof fn === 'function' ? fn : null;
  }

  function setItemSilent(key, value) {
    if (value === null || value === undefined) return;
    const normalizedValue = String(value);
    const api = localStorageOriginals || rawLocalStorageApi;
    api.setItem(key, normalizedValue);
    putEntry(key, normalizedValue).catch(() => {});
  }

  function removeItemSilent(key) {
    const api = localStorageOriginals || rawLocalStorageApi;
    api.removeItem(key);
    deleteEntry(key).catch(() => {});
  }

  async function hydrateLocalStorageFromDb() {
    const entries = await getAllEntries();
    if (!entries || entries.length === 0) return false;
    entries.forEach((entry) => {
      if (!entry || typeof entry.key !== 'string') return;
      rawLocalStorageApi.setItem(entry.key, String(entry.value ?? ''));
    });
    return true;
  }

  async function migrateLocalStorageToDb() {
    const writes = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key) continue;
      writes.push(putEntry(key, String(localStorage.getItem(key) ?? '')));
    }
    await Promise.all(writes);
  }

  async function init() {
    if (initialized) return;
    if (!('indexedDB' in window)) {
      patchLocalStorage();
      initialized = true;
      return;
    }
    await openDb();
    const hydrated = await hydrateLocalStorageFromDb();
    if (!hydrated) {
      await migrateLocalStorageToDb();
    }
    patchLocalStorage();
    initialized = true;
  }

  async function saveDirectoryHandle(key, handle) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readwrite');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.put({ key, handle });
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function loadDirectoryHandle(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readonly');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.get(key);
      tx.oncomplete = () => resolve(req.result ? req.result.handle : null);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

export { init, saveAutomaticBackupSnapshot, getLatestAutomaticBackupSnapshot, getLatestAutomaticBackupSnapshotAsync, getAutomaticBackupStatus, setDataChangeListener, notifyDataChange, saveDirectoryHandle, loadDirectoryHandle, setItemSilent, removeItemSilent };
// ============================================================================
// GESTIONE NATIVA ANDROID (CAPACITOR) PER I PULSANTI DI BACKUP E CSV
// ============================================================================
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  
  const testo = (btn.innerText || '').trim();
  const isCapacitor = !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem);
  if (!isCapacitor) return; // Su browser PC lascia funzionare il codice originale

  const { Filesystem, Share } = window.Capacitor.Plugins;

  // Funzione interna per scrivere nella cartella Documenti/SmartTrufflePath/file backup
  async function scriviFileAndroid(nomeFile, contenuto) {
    const percorso = `SmartTrufflePath/file backup/${nomeFile}`;
    const res = await Filesystem.writeFile({
      path: percorso,
      data: contenuto,
      directory: 'DOCUMENTS',
      encoding: 'utf8',
      recursive: true
    });
    
    // Aggiorna le scritte di stato nella schermata
    const elDest = document.getElementById('local-backup-destination');
    const elStatus = document.getElementById('local-backup-status');
    if (elDest) elDest.innerText = 'Percorso backup registrato: Documenti/SmartTrufflePath/file backup';
    if (elStatus) elStatus.innerText = `Stato ultimo backup automatico: Salvato (${nomeFile})`;

    alert(`✔ File salvato con successo in:\nDocumenti / SmartTrufflePath / file backup / ${nomeFile}`);
    if (confirm("Vuoi anche inviarlo su WhatsApp / Google Drive / Email?")) {
      await Share.share({ title: nomeFile, url: res.uri });
    }
  }

  // 1. TASTO VIOLA: Imposta Cartella Backup
  if (testo.includes('Imposta Cartella Backup')) {
    e.preventDefault();
    e.stopImmediatePropagation();
    const elDest = document.getElementById('local-backup-destination');
    if (elDest) elDest.innerText = 'Percorso backup registrato: Documenti/SmartTrufflePath/file backup';
    alert("✔ Cartella di sistema impostata su:\nDocumenti / SmartTrufflePath / file backup\n\nOra puoi usare 'Salva Backup Ora'.");
  }

  // 2. TASTO BLU: Salva Backup Ora
  else if (testo.includes('Salva Backup Ora')) {
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      const dati = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && !k.startsWith('local_auto_backup')) {
          dati[k] = localStorage.getItem(k);
        }
      }
      const nomeFile = `backup_truffle_${new Date().toISOString().slice(0,10)}.json`;
      await scriviFileAndroid(nomeFile, JSON.stringify(dati, null, 2));
    } catch (err) {
      alert("❌ Errore salvataggio backup: " + err.message);
    }
  }

  // 3. TASTO VERDE IN ALTO: Scarica Contabilità in CSV
  else if (testo.includes('Scarica Contabilità in CSV')) {
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      const storico = JSON.parse(localStorage.getItem('storico_vendite') || '[]');
      if (storico.length === 0) {
        alert("Nessuna vendita registrata da esportare.");
        return;
      }
      let csv = "\uFEFFData,Acquirente,Specie,Peso (g),Importo (€),Regime\n";
      storico.forEach(r => {
        csv += `"${r.data || ''}","${(r.acquirente || '').replace(/"/g, '""')}","${(r.specie || '').replace(/"/g, '""')}",${r.peso || 0},${r.importo || 0},"${r.regime || 'sostitutiva'}"\n`;
      });
      const nomeFile = `contabilita_tartufi_${new Date().toISOString().slice(0,10)}.csv`;
      await scriviFileAndroid(nomeFile, csv);
    } catch (err) {
      alert("❌ Errore esportazione CSV: " + err.message);
    }
  }

  // 4. TASTO ARANCIONE: Archivia & Pulisci Anno Precedente
  else if (testo.includes('Archivia & Pulisci Anno Precedente')) {
    e.preventDefault();
    e.stopImmediatePropagation();
    const annoPrec = new Date().getFullYear() - 1;
    if (!confirm(`Vuoi salvare il backup dell'anno ${annoPrec} nella cartella Documenti e rimuovere i vecchi record dall'app?`)) return;
    
    try {
      const vendite = JSON.parse(localStorage.getItem('storico_vendite') || '[]');
      const raccolta = JSON.parse(localStorage.getItem('storico_raccolta_giornaliera') || '[]');
      const spese = JSON.parse(localStorage.getItem('spese_list') || '[]');

      const isAnnoPrec = (d) => d && String(d).includes(String(annoPrec));
      const archivio = {
        anno: annoPrec,
        vendite: vendite.filter(x => isAnnoPrec(x.data)),
        raccolta: raccolta.filter(x => isAnnoPrec(x.data)),
        spese: spese.filter(x => isAnnoPrec(x.data))
      };

      const nomeFile = `archivio_anno_${annoPrec}.json`;
      await scriviFileAndroid(nomeFile, JSON.stringify(archivio, null, 2));

      // Pulisce i dati dell'anno precedente lasciando intatto l'anno corrente
      localStorage.setItem('storico_vendite', JSON.stringify(vendite.filter(x => !isAnnoPrec(x.data))));
      localStorage.setItem('storico_raccolta_giornaliera', JSON.stringify(raccolta.filter(x => !isAnnoPrec(x.data))));
      localStorage.setItem('spese_list', JSON.stringify(spese.filter(x => !isAnnoPrec(x.data))));
    } catch (err) {
      alert("❌ Errore archiviazione annuale: " + err.message);
    }
  }
}, true); // 'true' intercetta il click PRIMA che parta il codice vecchio che si blocca
// ============================================================================
// OTTIMIZZAZIONE GPS & CACHE NOMINATIM (EVITA BLOCCO OPENSTREETMAP E RISPARMIA BATTERIA)
// ============================================================================
(function() {
  const originalFetch = window.fetch;
  let ultimaLat = null;
  let ultimoLng = null;
  let ultimoTimestamp = 0;
  let ultimaRispostaJson = null;

  // Calcola distanza in metri tra due coordinate GPS
  function distanzaMetri(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const p1 = lat1 * Math.PI / 180;
    const p2 = lat2 * Math.PI / 180;
    const dp = (lat2 - lat1) * Math.PI / 180;
    const dl = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dp / 2) * Math.sin(dp / 2) +
              Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  window.fetch = async function(resource, options) {
    const url = typeof resource === 'string' ? resource : (resource && resource.url ? resource.url : '');

    // Intercetta solo le chiamate di geocodifica inversa a OpenStreetMap
    if (url.includes('nominatim.openstreetmap.org/reverse')) {
      try {
        const urlObj = new URL(url);
        const lat = parseFloat(urlObj.searchParams.get('lat'));
        const lng = parseFloat(urlObj.searchParams.get('lon'));
        const adesso = Date.now();

        if (!isNaN(lat) && !isNaN(lng) && ultimaRispostaJson) {
          const metriSpostati = distanzaMetri(ultimaLat, ultimoLng, lat, lng);
          const secondiPassati = (adesso - ultimoTimestamp) / 1000;

          // Se ti sei spostato meno di 500 metri e sono passati meno di 180 secondi, usa la cache
          if (metriSpostati < 500 && secondiPassati < 180) {
            return new Response(JSON.stringify(ultimaRispostaJson), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }

        // Aggiunge l'intestazione User-Agent richiesta dalle regole ufficiali di OpenStreetMap
        const nuoveOpzioni = Object.assign({}, options);
        nuoveOpzioni.headers = Object.assign({}, nuoveOpzioni.headers, {
          'User-Agent': 'SmartTrufflePathApp/1.0'
        });

        const risposta = await originalFetch.call(this, resource, nuoveOpzioni);
        if (risposta.ok) {
          const clone = risposta.clone();
          ultimaRispostaJson = await clone.json();
          ultimaLat = lat;
          ultimoLng = lng;
          ultimoTimestamp = adesso;
        }
        return risposta;
      } catch (err) {
        return originalFetch.call(this, resource, options);
      }
    }

    return originalFetch.call(this, resource, options);
  };
})();
// ============================================================================
// SOSTITUZIONE WINDOW.PRINT() CON GENERAZIONE E CONDIVISIONE PDF SU ANDROID
// ============================================================================
(function() {
  const originalPrint = window.print;

  window.print = async function() {
    const isCapacitor = !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem);
    if (!isCapacitor) {
      return originalPrint.call(this); // Su PC apre la normale finestra di stampa
    }

    const { Filesystem, Share } = window.Capacitor.Plugins;

    // Cerca il contenitore principale della ricevuta o del modulo aperto
    const areaStampa = document.querySelector('#ricevuta-preview, .print-area, #module-content, main, body');
    const nomeFileBase = `documento_truffle_${new Date().toISOString().slice(0,10)}`;

    try {
      // Caso 1: Se la libreria html2pdf è caricata nell'app, crea un vero file .pdf
      if (typeof window.html2pdf !== 'undefined') {
        const opt = {
          margin: 10,
          filename: `${nomeFileBase}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Genera il PDF in formato Base64
        const pdfBase64 = await window.html2pdf().set(opt).from(areaStampa).outputPdf('datauristring');
        const soloBase64 = pdfBase64.split(',')[1];

        const res = await Filesystem.writeFile({
          path: `SmartTrufflePath/documenti/${nomeFileBase}.pdf`,
          data: soloBase64,
          directory: 'DOCUMENTS',
          recursive: true
        });

        await Share.share({
          title: 'Condividi Documento PDF',
          url: res.uri
        });
        return;
      }

      // Caso 2: Se html2pdf non è presente, crea un documento HTML impaginato e condivisibile
      const htmlCompleto = `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<title>${nomeFileBase}</title>
<style>
  body { font-family: sans-serif; padding: 20px; color: #111; }
  button, .no-print { display: none !important; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
</style>
</head>
<body>${areaStampa ? areaStampa.innerHTML : document.body.innerHTML}</body>
</html>`;

      const res = await Filesystem.writeFile({
        path: `SmartTrufflePath/documenti/${nomeFileBase}.html`,
        data: htmlCompleto,
        directory: 'DOCUMENTS',
        encoding: 'utf8',
        recursive: true
      });

      await Share.share({
        title: 'Condividi Ricevuta / Report',
        url: res.uri
      });

    } catch (err) {
      alert("❌ Errore durante la preparazione del documento: " + err.message);
    }
  };
})();
// ============================================================================
// GESTIONE TASTO INDIETRO ANDROID & APERTURA CHIAMATE / SMS / WHATSAPP
// ============================================================================
(function() {
  // 1. Gestione Tasto Fisico "Indietro" di Android
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    const { App } = window.Capacitor.Plugins;

    App.addListener('backButton', () => {
      // Se il menu laterale (drawer) è aperto, lo chiude
      const drawer = document.querySelector('.drawer.open, #app-drawer.open, [data-drawer-open="true"]');
      if (drawer) {
        drawer.classList.remove('open');
        return;
      }

      // Se c'è una finestra modale o un modulo aperto sopra la mappa, lo chiude
      const closeBtn = document.querySelector('.modal.active .close-btn, #module-panel.active button[aria-label="Chiudi"], .module-close-btn');
      if (closeBtn) {
        closeBtn.click();
        return;
      }

      // Altrimenti, se sei già sulla mappa principale, chiede conferma prima di uscire
      if (confirm("Vuoi uscire da Smart Truffle Path?")) {
        App.exitApp();
      }
    });
  }

  // 2. Garantisce che i link tel:, sms: e WhatsApp aprano le app esterne senza blocchi nella WebView
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href*="wa.me"], a[href*="whatsapp.com"]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (href && window.Capacitor) {
      e.preventDefault();
      window.open(href, '_system');
    }
  }, true);
})();
// ============================================================================
// SCHERMATA PRIVACY POLICY & DISCLAIMER LEGALE (OBBLIGATORIO PER STORE)
// ============================================================================
(function() {
  function mostraPrivacyPolicy() {
    // Rimuove eventuale modale già aperta
    const esistente = document.getElementById('modal-privacy-store');
    if (esistente) esistente.remove();

    const modal = document.createElement('div');
    modal.id = 'modal-privacy-store';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.85); z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;';

    modal.innerHTML = `
      <div style="background:#182219; color:#f3f4f6; border:1px solid #4b5563; border-radius:12px; max-width:520px; width:100%; max-height:85vh; overflow-y:auto; padding:20px; font-family:sans-serif; line-height:1.45; font-size:13.5px;">
        <h2 style="margin-top:0; color:#86efac; font-size:18px; border-bottom:1px solid #374151; padding-bottom:8px;">
          🛡️ Privacy Policy & Note Legali
        </h2>
        
        <p><strong style="color:#fcd34d;">1. Disclaimer di Non Affiliazione Governativa:</strong><br>
        <strong>Smart Truffle Path</strong> è un'applicazione privata indipendente e <strong>NON rappresenta, né è affiliata o autorizzata da alcun ente governativo</strong>, Ministero, Regione, Comune o Agenzia delle Entrate. I riferimenti normativi (Legge 145/2018, modelli F24 ELIDE, PagoPA e calendari regionali) hanno scopo esclusivamente informativo e di supporto organizzativo per l'utente.</p>

        <p><strong style="color:#86efac;">2. Archiviazione Locale dei Dati (Local-First):</strong><br>
        Tutti i dati inseriti dall'utente (coordinate delle tartufaie, punti GPS, anagrafica, codice fiscale, numero tesserino, ricevute di cessione, dati del cane e polizze) vengono salvati <strong>esclusivamente nella memoria locale del dispositivo</strong>. Nessun dato personale o posizione viene inviato o archiviato su server proprietari esterni.</p>

        <p><strong style="color:#86efac;">3. Utilizzo della Posizione GPS e Mappe:</strong><br>
        L'accesso al GPS in tempo reale è utilizzato unicamente per mostrare la posizione sulla mappa, calcolare il percorso verso l'auto/tartufaie, inviare eventuali messaggi SOS scelti dall'utente e identificare la Regione/Comune tramite il servizio esterno <em>OpenStreetMap / Nominatim</em> (invio delle sole coordinate anonime).</p>

        <p><strong style="color:#86efac;">4. Diritti e Cancellazione dei Dati:</strong><br>
        L'utente mantiene il pieno controllo dei propri dati e può esportarli, eseguirne il backup o cancellarli definitivamente in qualsiasi momento dal menu dell'app o disinstallando l'applicazione.</p>

        <button id="chiudi-privacy-store" style="width:100%; margin-top:12px; padding:12px; background:#2c3e2d; color:#fff; border:1px solid #86efac; border-radius:8px; font-weight:bold; font-size:14px; cursor:pointer;">
          Chiudi Informativa
        </button>
      </div>
    `;

    document.body.appendChild(modal);
    document.getElementById('chiudi-privacy-store').onclick = () => modal.remove();
  }

  // Aggiunge automaticamente il pulsante "Privacy & Note Legali" nel menu laterale o nella schermata Info/Backup
  function inserisciTastoPrivacy() {
    if (document.getElementById('btn-privacy-store-link')) return;
    const targetMenu = document.querySelector('#app-drawer .drawer-content, #app-drawer, nav');
    if (targetMenu) {
      const btn = document.createElement('button');
      btn.id = 'btn-privacy-store-link';
      btn.type = 'button';
      btn.innerHTML = '🛡️ Privacy Policy & Note Legali';
      btn.style.cssText = 'display:block; width:92%; margin:12px auto; padding:10px 12px; background:#1f2920; color:#86efac; border:1px solid #3f6212; border-radius:8px; text-align:left; font-size:13px; font-weight:bold;';
      btn.onclick = mostraPrivacyPolicy;
      targetMenu.appendChild(btn);
    }
  }

  window.addEventListener('load', () => setTimeout(inserisciTastoPrivacy, 1000));
  document.addEventListener('click', () => setTimeout(inserisciTastoPrivacy, 300));
})();
// ============================================================================
// FIX GRAFICO TASTO "TORNA ALLA MAPPA" & NAVIGAZIONE TASTO INDIETRO ANDROID
// ============================================================================
(function() {
  // 1. Risolve la sovrapposizione tra "Torna alla Mappa" e il punto interrogativo rosso (?)
  const styleFix = document.createElement('style');
  styleFix.textContent = `
    header button, .top-bar button, #module-header button {
      font-size: 13px !important;
      padding: 6px 8px !important;
      white-space: nowrap !important;
      max-width: 42vw !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
  `;
  document.head.appendChild(styleFix);

  // Funzione che accorcia leggermente "Torna alla Mappa" su schermi piccoli per evitare sovrapposizioni
  function sistemaTestoTastoMappa() {
    document.querySelectorAll('button, a').forEach(el => {
      if (el.textContent && el.textContent.includes('Torna alla Mappa') && window.innerWidth < 420) {
        el.textContent = '← Mappa';
      }
    });
  }
  window.addEventListener('load', sistemaTestoTastoMappa);
  document.addEventListener('click', () => setTimeout(sistemaTestoTastoMappa, 100));

  // 2. Gestione reale del tasto fisico "Indietro" di Android (torna alla mappa prima di uscire)
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    const { App } = window.Capacitor.Plugins;

    // Rimuove eventuali listener precedenti e registra quello completo
    App.removeAllListeners().then(() => {
      App.addListener('backButton', () => {
        // A. Se è aperta la finestra Privacy Policy, la chiude
        const modalPrivacy = document.getElementById('modal-privacy-store');
        if (modalPrivacy) {
          modalPrivacy.remove();
          return;
        }

        // B. Se c'è una qualsiasi finestra modale visibile, la chiude
        const modaliAperte = Array.from(document.querySelectorAll('.modal, [role="dialog"]')).filter(
          el => el.offsetParent !== null && getComputedStyle(el).display !== 'none'
        );
        if (modaliAperte.length > 0) {
          const btnChiudi = modaliAperte[modaliAperte.length - 1].querySelector('button');
          if (btnChiudi) { btnChiudi.click(); return; }
        }

        // C. Se il menu laterale (drawer) è aperto, lo chiude
        const drawerAperto = document.querySelector('#app-drawer.open, .drawer.open, [data-drawer-open="true"]');
        if (drawerAperto) {
          drawerAperto.classList.remove('open');
          const overlay = document.querySelector('.drawer-overlay.active, #drawer-backdrop');
          if (overlay) overlay.click();
          return;
        }

        // D. Se sei in una scheda interna, cerca il pulsante "Torna alla Mappa" (o "← Mappa") visibile e lo clicca!
        const tastoTornaMappa = Array.from(document.querySelectorAll('button, a')).find(el => {
          const txt = (el.textContent || '').trim();
          const isVisibile = el.offsetParent !== null && getComputedStyle(el).display !== 'none';
          return isVisibile && (txt.includes('Torna alla Mappa') || txt === '← Mappa');
        });

        if (tastoTornaMappa) {
          tastoTornaMappa.click();
          return;
        }

        // E. Se sei già sulla Mappa principale (nessuna scheda aperta), chiede conferma prima di uscire
        if (confirm("Vuoi uscire da Smart Truffle Path?")) {
          App.exitApp();
        }
      });
    });
  }
})();
