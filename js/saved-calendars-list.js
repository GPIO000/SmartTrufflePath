/**
 * SmartTrufflePath - Elenco riepilogativo delle Regioni con calendari compilati salvati
 * Mostra le regioni salvate nella schermata "Archivio Date per Regione", permettendo
 * di selezionarle rapidamente o eliminarle.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'calendari_tartufi_custom';
  const BOX_ID = 'smarttruffle-saved-calendars-list-box';
  const STYLE_ID = 'smarttruffle-saved-calendars-style';

  const CSS = `
    #${BOX_ID} {
      background: linear-gradient(180deg, #1d281e 0%, #172018 100%);
      border: 1px solid #344636;
      border-radius: 16px;
      padding: 14px;
      margin-top: 12px;
      margin-bottom: 12px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
      color: #e8ede8;
    }

    #${BOX_ID} .sc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }

    #${BOX_ID} .sc-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.95rem;
      font-weight: 700;
      color: #e6b83a;
      margin: 0;
    }

    #${BOX_ID} .sc-count-badge {
      background: rgba(230, 184, 58, 0.16);
      border: 1px solid rgba(230, 184, 58, 0.42);
      color: #e6b83a;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
    }

    #${BOX_ID} .sc-empty {
      font-size: 0.84rem;
      color: #9ca89c;
      margin: 0;
      line-height: 1.4;
    }

    #${BOX_ID} .sc-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    #${BOX_ID} .sc-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: rgba(20, 28, 21, 0.85);
      border: 1px solid #2e3f30;
      border-radius: 12px;
      padding: 9px 11px;
    }

    #${BOX_ID} .sc-item.sc-item-active {
      border-color: #e6b83a;
      background: rgba(75, 110, 66, 0.22);
    }

    #${BOX_ID} .sc-item-info {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }

    #${BOX_ID} .sc-region-name {
      font-size: 0.92rem;
      font-weight: 700;
      color: #f3f6f3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #${BOX_ID} .sc-region-meta {
      font-size: 0.76rem;
      color: #aebaae;
      margin-top: 2px;
    }

    #${BOX_ID} .sc-item-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    #${BOX_ID} .sc-btn-open {
      background: linear-gradient(180deg, #5c7c54 0%, #4a6643 100%);
      border: 1px solid rgba(230, 184, 58, 0.45);
      border-radius: 10px;
      color: #ffffff;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 6px 11px;
      cursor: pointer;
    }

    #${BOX_ID} .sc-btn-del {
      background: rgba(140, 56, 46, 0.88);
      border: 1px solid rgba(239, 68, 68, 0.55);
      border-radius: 10px;
      color: #fecaca;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 6px 9px;
      cursor: pointer;
    }
  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function loadSavedCalendars() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function countCompiledSpecies(regionObj) {
    if (!regionObj || typeof regionObj !== 'object') return 0;
    let count = 0;
    Object.values(regionObj).forEach((entry) => {
      if (!entry) return;
      if (typeof entry === 'string' && entry.trim()) {
        count += 1;
      } else if (typeof entry === 'object') {
        const hasDates = (entry.inizio || entry.dal || entry.start || entry.fine || entry.al || entry.end || entry.note || entry.periodo);
        if (hasDates) count += 1;
      }
    });
    return count;
  }

  function findRegionSelect(container) {
    const selects = container.querySelectorAll('select');
    for (const sel of selects) {
      const opts = Array.from(sel.options).map((o) => (o.value || o.textContent || '').trim());
      if (opts.includes('Molise') || opts.includes('Campania') || opts.includes('Piemonte')) {
        return sel;
      }
    }
    return null;
  }

  function selectRegionInDropdown(selectEl, regionName) {
    if (!selectEl) return;
    const target = Array.from(selectEl.options).find(
      (o) => o.value === regionName || (o.textContent || '').trim() === regionName
    );
    if (target) {
      selectEl.value = target.value;
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function deleteSavedRegion(regionName, container) {
    const saved = loadSavedCalendars();
    if (!Object.prototype.hasOwnProperty.call(saved, regionName)) return;
    delete saved[regionName];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
    renderSavedCalendarsBox(container, true);
  }

  function renderSavedCalendarsBox(container, forceRefresh) {
    if (!container) return;
    const text = container.textContent || '';
    if (!text.includes('Archivio Date per Regione')) return;

    const regionSelect = findRegionSelect(container);
    if (!regionSelect) return;

    const saved = loadSavedCalendars();
    const regionNames = Object.keys(saved).filter((k) => saved[k] && typeof saved[k] === 'object');
    regionNames.sort((a, b) => a.localeCompare(b, 'it'));

    const currentSelected = regionSelect.value || '';
    const signature = JSON.stringify({ regions: regionNames, currentSelected, raw: localStorage.getItem(STORAGE_KEY) || '' });

    let box = document.getElementById(BOX_ID);
    if (box && !forceRefresh && box.dataset.signature === signature) {
      return;
    }

    if (!box) {
      box = document.createElement('div');
      box.id = BOX_ID;
      const hostCard = regionSelect.closest('.ui-unified-card, .module-card, .card') || regionSelect.parentElement;
      if (hostCard && hostCard.parentNode) {
        hostCard.parentNode.insertBefore(box, hostCard.nextSibling);
      } else {
        container.appendChild(box);
      }
    }

    box.dataset.signature = signature;
    box.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'sc-header';

    const title = document.createElement('h4');
    title.className = 'sc-title';
    title.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg><span>Calendari Regionali Salvati</span>';

    const badge = document.createElement('span');
    badge.className = 'sc-count-badge';
    badge.textContent = `${regionNames.length} ${regionNames.length === 1 ? 'regione' : 'regioni'}`;

    header.appendChild(title);
    header.appendChild(badge);
    box.appendChild(header);

    if (!regionNames.length) {
      const empty = document.createElement('p');
      empty.className = 'sc-empty';
      empty.textContent = 'Nessun calendario regionale salvato al momento. Seleziona una regione sopra, compila o carica le date e premi Salva.';
      box.appendChild(empty);
      return;
    }

    const listEl = document.createElement('div');
    listEl.className = 'sc-list';

    regionNames.forEach((reg) => {
      const speciesCount = countCompiledSpecies(saved[reg]);
      const item = document.createElement('div');
      item.className = 'sc-item' + (reg === currentSelected ? ' sc-item-active' : '');

      const info = document.createElement('div');
      info.className = 'sc-item-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'sc-region-name';
      nameEl.textContent = reg;

      const metaEl = document.createElement('span');
      metaEl.className = 'sc-region-meta';
      metaEl.textContent = speciesCount > 0
        ? `${speciesCount} ${speciesCount === 1 ? 'specie compilata' : 'specie compilate'}`
        : 'Calendario salvato';

      info.appendChild(nameEl);
      info.appendChild(metaEl);

      const actions = document.createElement('div');
      actions.className = 'sc-item-actions';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'sc-btn-open';
      openBtn.textContent = reg === currentSelected ? 'Selezionata' : 'Apri';
      openBtn.addEventListener('click', () => {
        selectRegionInDropdown(regionSelect, reg);
        setTimeout(() => renderSavedCalendarsBox(container, true), 50);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'sc-btn-del';
      delBtn.title = `Elimina calendario ${reg}`;
      delBtn.textContent = 'Elimina';
      delBtn.addEventListener('click', () => {
        deleteSavedRegion(reg, container);
      });

      actions.appendChild(openBtn);
      actions.appendChild(delBtn);

      item.appendChild(info);
      item.appendChild(actions);
      listEl.appendChild(item);
    });

    box.appendChild(listEl);
  }

  function scanAndRender() {
    const view = document.getElementById('active-module-view') || document.body;
    renderSavedCalendarsBox(view, false);
  }

  function init() {
    injectStyle();
    scanAndRender();

    document.addEventListener('click', () => {
      setTimeout(scanAndRender, 80);
      setTimeout(scanAndRender, 250);
    }, true);

    document.addEventListener('change', () => {
      setTimeout(scanAndRender, 60);
    }, true);

    const observer = new MutationObserver(() => {
      scanAndRender();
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
