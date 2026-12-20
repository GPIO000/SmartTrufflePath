/**
 * SmartTrufflePath - Selettore visuale personalizzato e icone vettoriali Tartufo Bianco e Tartufo Nero
 * Stile: Google Noto Color Emoji (100% Offline / SVG inline)
 * Posizione nel repository: public/js/truffle-poi-icons.js
 */
(function () {
  'use strict';

  const WHITE_TOKEN = '[Tartufo Bianco]';
  const BLACK_TOKEN = '[Tartufo Nero]';

  function getWhiteTruffleSvg(size) {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));" aria-label="Tartufo Bianco">
      <defs>
        <radialGradient id="wt-grad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fbf2de"/>
          <stop offset="55%" stop-color="#e3c89e"/>
          <stop offset="100%" stop-color="#b58d58"/>
        </radialGradient>
      </defs>
      <path d="M22 12c4-3 11-3 15 0 4-1 10 2 12 6 4 3 6 9 4 14 3 5 1 12-4 15-3 4-9 6-14 4-5 3-12 2-15-2-5-2-8-8-7-13-3-5-2-12 2-15 1-5 4-8 7-9z" fill="url(#wt-grad)"/>
      <path d="M21 20c3-2 7-1 9 1M37 18c3-1 6 1 7 4M18 33c3-2 7-1 9 2M34 31c4-2 8 0 10 3M25 43c3-2 7-1 9 1" stroke="#9e7442" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
      <ellipse cx="25" cy="18" rx="3.5" ry="2" transform="rotate(-20 25 18)" fill="#fffaf0" opacity="0.75"/>
      <ellipse cx="38" cy="25" rx="2.5" ry="1.5" transform="rotate(-15 38 25)" fill="#fffaf0" opacity="0.6"/>
      <ellipse cx="23" cy="36" rx="2.5" ry="1.4" fill="#fffaf0" opacity="0.5"/>
    </svg>`;
  }

  function getBlackTruffleSvg(size) {
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));" aria-label="Tartufo Nero">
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
    </svg>`;
  }

  function renderIconHtml(val, size) {
    if (val === WHITE_TOKEN) return getWhiteTruffleSvg(size);
    if (val === BLACK_TOKEN) return getBlackTruffleSvg(size);
    return `<span style="font-size:${size}px;line-height:1;display:inline-block;">${val}</span>`;
  }

  function getOptionLabel(val) {
    if (val === WHITE_TOKEN) return 'Tartufo Bianco';
    if (val === BLACK_TOKEN) return 'Tartufo Nero';
    return '';
  }

  function enhanceMarkerSelect(select) {
    if (!select || select.dataset.truffleEnhanced === '1') return;

    const opts = Array.from(select.options);
    const hasCustomTokens = opts.some(
      (o) => o.value === WHITE_TOKEN || o.value === BLACK_TOKEN || o.value === '🥔'
    );
    if (!hasCustomTokens) return;

    select.dataset.truffleEnhanced = '1';

    // Aggiorna testi opzioni native per fallback
    opts.forEach((opt) => {
      if (opt.value === WHITE_TOKEN) opt.textContent = 'Tartufo Bianco';
      if (opt.value === BLACK_TOKEN) opt.textContent = 'Tartufo Nero';
    });

    // Nasconde il select nativo e crea il selettore visuale con vere icone SVG
    select.style.display = 'none';

    const wrapper = document.createElement('div');
    wrapper.className = 'truffle-visual-picker';
    wrapper.style.cssText = 'position:relative;width:100%;margin-top:4px;margin-bottom:8px;user-select:none;';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'mod-input';
    trigger.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;cursor:pointer;text-align:left;padding:8px 12px;margin:0;';

    const triggerContent = document.createElement('span');
    triggerContent.style.cssText = 'display:flex;align-items:center;gap:10px;';

    const arrow = document.createElement('span');
    arrow.textContent = '▼';
    arrow.style.cssText = 'font-size:0.75rem;opacity:0.75;';

    trigger.appendChild(triggerContent);
    trigger.appendChild(arrow);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:none;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px;margin-top:4px;background:#161b14;border:1px solid rgba(255,255,255,0.18);border-radius:8px;box-shadow:0 8px 20px rgba(0,0,0,0.6);max-height:220px;overflow-y:auto;';

    function updateTrigger() {
      const val = select.value || (opts[0] && opts[0].value) || '🥔';
      const label = getOptionLabel(val);
      triggerContent.innerHTML = renderIconHtml(val, 24) + (label ? `<span style="font-weight:600;color:#f6f1e6;">${label}</span>` : '');
      Array.from(grid.children).forEach((btn) => {
        const active = btn.dataset.val === val;
        btn.style.background = active ? 'rgba(34,197,94,0.25)' : 'rgba(255,255,255,0.05)';
        btn.style.borderColor = active ? '#22c55e' : 'rgba(255,255,255,0.1)';
      });
    }

    opts.forEach((opt) => {
      const val = opt.value;
      const isTruffle = val === WHITE_TOKEN || val === BLACK_TOKEN;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.val = val;
      btn.style.cssText = `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px 4px;border-radius:6px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:#f6f1e6;cursor:pointer;${isTruffle ? 'grid-column:span 2;' : ''}`;
      btn.innerHTML = renderIconHtml(val, 28) + (isTruffle ? `<span style="font-size:0.72rem;font-weight:600;">${getOptionLabel(val)}</span>` : '');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        select.value = val;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        updateTrigger();
        grid.style.display = 'none';
      });
      grid.appendChild(btn);
    });

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      grid.style.display = grid.style.display === 'none' ? 'grid' : 'none';
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(grid);
    select.parentNode.insertBefore(wrapper, select.nextSibling);
    updateTrigger();
  }

  function scanSelects(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('select').forEach(enhanceMarkerSelect);
  }

  function replaceTokensInNode(node) {
    if (!node) return;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue;
      if (!text || (!text.includes(WHITE_TOKEN) && !text.includes(BLACK_TOKEN))) return;
      if (!node.parentElement) return;

      const tag = node.parentElement.tagName;
      if (tag === 'OPTION' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SCRIPT' || tag === 'STYLE') return;

      const isMapMarker = Boolean(node.parentElement.closest('.leaflet-marker-icon'));
      const size = isMapMarker ? 28 : 22;
      const span = document.createElement('span');
      span.className = 'truffle-custom-icon-wrap';

      let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      html = html
        .replaceAll(WHITE_TOKEN, getWhiteTruffleSvg(size))
        .replaceAll(BLACK_TOKEN, getBlackTruffleSvg(size));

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

  function startObserver() {
    if (typeof document === 'undefined' || !document.body) return;

    scanSelects(document);
    replaceTokensInNode(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const added of m.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) {
            scanSelects(added);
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
