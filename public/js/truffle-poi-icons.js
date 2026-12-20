/**
 * SmartTrufflePath - Modulo esterno per icone vettoriali Tartufo Bianco e Tartufo Nero
 * Stile: Google Noto Color Emoji (100% Offline / SVG inline)
 * Posizione nel repository: public/js/truffle-poi-icons.js
 */
(function () {
  'use strict';

  const WHITE_TOKEN = '[Tartufo Bianco]';
  const BLACK_TOKEN = '[Tartufo Nero]';

  // SVG vettoriali in stile Google Noto Emoji (ottimizzati per dimensioni ridotte e nitidezza)
  const SVG_ICONS = {
    [WHITE_TOKEN]: `
      <svg viewBox="0 0 64 64" width="28" height="28" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));" aria-label="Tartufo Bianco">
        <defs>
          <radialGradient id="wt-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#f7ebd2"/>
            <stop offset="55%" stop-color="#dfc397"/>
            <stop offset="100%" stop-color="#b58d58"/>
          </radialGradient>
        </defs>
        <path d="M22 12c4-3 11-3 15 0 4-1 10 2 12 6 4 3 6 9 4 14 3 5 1 12-4 15-3 4-9 6-14 4-5 3-12 2-15-2-5-2-8-8-7-13-3-5-2-12 2-15 1-5 4-8 7-9z" fill="url(#wt-grad)"/>
        <path d="M21 20c3-2 7-1 9 1M37 18c3-1 6 1 7 4M18 33c3-2 7-1 9 2M34 31c4-2 8 0 10 3M25 43c3-2 7-1 9 1" stroke="#9e7442" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
        <ellipse cx="25" cy="18" rx="3.5" ry="2" transform="rotate(-20 25 18)" fill="#fffaf0" opacity="0.75"/>
        <ellipse cx="38" cy="25" rx="2.5" ry="1.5" transform="rotate(-15 38 25)" fill="#fffaf0" opacity="0.6"/>
        <ellipse cx="23" cy="36" rx="2.5" ry="1.4" fill="#fffaf0" opacity="0.5"/>
      </svg>`,

    [BLACK_TOKEN]: `
      <svg viewBox="0 0 64 64" width="28" height="28" style="display:inline-block;vertical-align:middle;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));" aria-label="Tartufo Nero">
        <defs>
          <radialGradient id="bt-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#4b4744"/>
            <stop offset="55%" stop-color="#2c2927"/>
            <stop offset="100%" stop-color="#171514"/>
          </radialGradient>
        </defs>
        <path d="M21 13c4-3 12-3 16 0 5-1 10 2 12 7 4 3 6 9 4 14 2 5 0 11-5 14-3 4-9 6-14 4-5 3-11 2-15-2-5-2-8-7-7-13-3-4-2-11 2-14 1-5 4-8 7-10z" fill="url(#bt-grad)"/>
        <g stroke="#12100f" stroke-width="1.3" fill="none" opacity="0.8">
          <path d="M22 16l5 4-3 5-5-3zM31 15l6 3-2 6-6-3zM40 19l5 4-3 5-5-3z"/>
          <path d="M17 26l6 3-2 6-6-3zM27 25l6 3-2 6-6-3zM37 27l6 3-2 6-6-3zM45 29l4 4-3 5-4-3z"/>
          <path d="M19 36l6 3-2 5-6-3zM29 35l6 3-2 6-6-3zM39 37l5 4-3 5-5-3zM24 44l6 2-2 5-5-2zM34 44l5 2-2 5-5-2z"/>
        </g>
        <polygon points="24,18 27,20 24,22" fill="#6e6864" opacity="0.55"/>
        <polygon points="34,17 37,19 34,21" fill="#6e6864" opacity="0.5"/>
        <polygon points="29,27 32,29 29,31" fill="#6e6864" opacity="0.45"/>
        <circle cx="26" cy="24" r="1.1" fill="#9c7a54" opacity="0.85"/>
        <circle cx="38" cy="33" r="1" fill="#9c7a54" opacity="0.8"/>
      </svg>`
  };

  function getSmallSvg(token) {
    return (SVG_ICONS[token] || '')
      .replace('width="28"', 'width="22"')
      .replace('height="28"', 'height="22"');
  }

  // 1. Aggiunge automaticamente le due opzioni a tutti i <select> dei marker POI
  function injectSelectOptions(root) {
    if (!root || !root.querySelectorAll) return;
    const selects = root.querySelectorAll(
      '#app-dialog select, select[id^="poi-edit-marker-"], #condiviso-marker-select'
    );

    selects.forEach((select) => {
      if (select.dataset.truffleIconsInjected === '1') return;

      // Verifica che sia effettivamente un selettore di marker (contiene almeno un'emoji tipica o è un select POI)
      const isDialogSelect = Boolean(select.closest('#app-dialog'));
      if (isDialogSelect) {
        const msg = document.getElementById('app-dialog-message');
        if (!msg || !/marker/i.test(msg.textContent || '')) return;
      }

      const customOptions = [
        { value: WHITE_TOKEN, label: '⚪ Tartufo Bianco' },
        { value: BLACK_TOKEN, label: '⚫ Tartufo Nero' }
      ];

      customOptions.forEach((item) => {
        if (!Array.from(select.options).some((opt) => opt.value === item.value)) {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = item.label;
          // Inserisce in cima per comodità di selezione
          select.insertBefore(opt, select.firstChild);
        }
      });

      select.dataset.truffleIconsInjected = '1';
    });
  }

  // 2. Sostituisce i token testuali [Tartufo Bianco] / [Tartufo Nero] con l'SVG nel DOM (mappa, popup, elenco, toast)
  function replaceTokensInNode(node) {
    if (!node) return;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue;
      if (!text || (!text.includes(WHITE_TOKEN) && !text.includes(BLACK_TOKEN))) return;
      if (!node.parentElement) return;

      // Non toccare input, textarea, option o script
      const tag = node.parentElement.tagName;
      if (tag === 'OPTION' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SCRIPT' || tag === 'STYLE') return;

      const isMapMarker = Boolean(node.parentElement.closest('.leaflet-marker-icon'));
      const span = document.createElement('span');
      span.className = 'truffle-custom-icon-wrap';

      let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      html = html
        .replaceAll(WHITE_TOKEN, isMapMarker ? SVG_ICONS[WHITE_TOKEN] : getSmallSvg(WHITE_TOKEN))
        .replaceAll(BLACK_TOKEN, isMapMarker ? SVG_ICONS[BLACK_TOKEN] : getSmallSvg(BLACK_TOKEN));

      span.innerHTML = html;
      node.parentNode.replaceChild(span, node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.classList && node.classList.contains('truffle-custom-icon-wrap')) return;
      const children = Array.from(node.childNodes);
      for (const child of children) {
        replaceTokensInNode(child);
      }
    }
  }

  // 3. Osservatore globale per aggiornare dinamicamente dialoghi, mappa Leaflet e schede modulo
  function startObserver() {
    if (typeof document === 'undefined' || !document.body) return;

    injectSelectOptions(document);
    replaceTokensInNode(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of m.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) {
            injectSelectOptions(added);
            replaceTokensInNode(added);
          } else if (added.nodeType === Node.TEXT_NODE) {
            replaceTokensInNode(added);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserver);
    } else {
      startObserver();
    }
  }
})();
