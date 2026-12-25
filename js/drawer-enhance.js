(function () {
  'use strict';

  const STYLE_ID = 'smarttruffle-drawer-enhance-style';

  const DRAWER_CSS = `
    #app-drawer {
      background: linear-gradient(180deg, #1a241b 0%, #141c15 100%) !important;
      border-right: 1px solid #344636 !important;
      color: #e8ede8 !important;
    }

    #app-drawer .drawer-header {
      min-height: calc(54px + var(--safe-area-top, 0px)) !important;
      padding: calc(var(--safe-area-top, 0px) + 6px) 16px 6px !important;
      background: #1a241b !important;
      border-bottom: 1px solid #344636 !important;
    }

    #app-drawer .drawer-header h2 {
      color: #e6b83a !important;
      font-size: 1.05rem !important;
      letter-spacing: 0.02em !important;
    }

    #app-drawer .drawer-header button {
      background: #2c3a2d !important;
      border: 1px solid #344636 !important;
      color: #e8ede8 !important;
      border-radius: 12px !important;
    }

    #app-drawer .drawer-content {
      padding: 12px 14px !important;
    }

    #app-drawer .drawer-section {
      background: rgba(26, 36, 27, 0.92) !important;
      border: 1px solid #344636 !important;
      border-radius: 14px !important;
      padding: 10px 12px !important;
      margin-bottom: 10px !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22) !important;
    }

    #app-drawer .drawer-section-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      padding: 4px 2px !important;
      margin: 0 !important;
      cursor: pointer;
      color: #e6b83a !important;
      font-size: 0.75rem !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.1em !important;
      text-align: left !important;
    }

    #app-drawer .drawer-section-toggle .drawer-chevron {
      color: #9cb39e;
      font-size: 0.72rem;
      transition: transform 0.2s ease;
    }

    #app-drawer .drawer-section.is-collapsed .drawer-chevron {
      transform: rotate(-90deg);
    }

    #app-drawer .drawer-section-items {
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    #app-drawer .drawer-section.is-collapsed .drawer-section-items {
      display: none !important;
    }

    #app-drawer .drawer-section-items > button {
      display: flex !important;
      align-items: center !important;
      gap: 10px !important;
      width: 100% !important;
      padding: 10px 12px !important;
      margin: 0 !important;
      background: #2c3a2d !important;
      border: 1px solid #344636 !important;
      border-radius: 12px !important;
      color: #e8ede8 !important;
      font-size: 0.86rem !important;
      line-height: 1.25 !important;
      text-align: left !important;
    }

    #app-drawer .drawer-section-items > button:active {
      background: #5c7c54 !important;
      color: #ffffff !important;
    }

    #app-drawer .drawer-section-items > button.drawer-btn-emergency {
      background: linear-gradient(180deg, rgba(187, 93, 80, 0.42), rgba(159, 71, 59, 0.32)) !important;
      border-color: rgba(239, 68, 68, 0.55) !important;
      color: #fecaca !important;
      font-weight: 700 !important;
    }

    #app-drawer .drawer-section-items > .install-status-badge {
      margin-top: 0 !important;
      padding: 10px 12px !important;
      border-radius: 12px !important;
      font-size: 0.85rem !important;
    }

    #app-drawer .drawer-version-footer {
      padding: 6px 16px !important;
      font-size: 0.7rem !important;
      color: #9cb39e !important;
    }

    body.is-native-app #btn-installa-app,
    body.is-native-app #app-installata-badge,
    body.is-native-app #btn-condividi-app,
    body.is-native-app [data-action="installApp"],
    body.is-native-app [data-action="shareAppUrl"] {
      display: none !important;
    }
  `;

  function isNativeApp() {
    return Boolean(
      window.Capacitor &&
      (typeof window.Capacitor.isNativePlatform === 'function'
        ? window.Capacitor.isNativePlatform()
        : true)
    );
  }

  function shouldHideNativeSystemElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const action = el.getAttribute('data-action') || '';
    const onclickAttr = el.getAttribute('onclick') || '';
    const text = (el.textContent || '').trim().toLowerCase();
    return (
      el.id === 'btn-installa-app' ||
      el.id === 'app-installata-badge' ||
      el.id === 'btn-condividi-app' ||
      action === 'installApp' ||
      action === 'shareAppUrl' ||
      onclickAttr.includes('installApp') ||
      onclickAttr.includes('shareAppUrl') ||
      text.includes('installa app') ||
      text.includes('condividi app')
    );
  }

  function stripLeadingIcons(text) {
    return text.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = DRAWER_CSS;
    document.head.appendChild(style);
  }

  function getButtonModuleName(btn) {
    const rawArgs = btn.getAttribute('data-action-args');
    if (!rawArgs) return '';
    try {
      const parsed = JSON.parse(rawArgs);
      return Array.isArray(parsed) && parsed[0] ? String(parsed[0]) : '';
    } catch {
      return '';
    }
  }

  function isFieldModule(btn) {
    const mod = getButtonModuleName(btn);
    if (
      mod === 'calendario' ||
      mod === 'calendari_regionali' ||
      mod === 'registro_giornaliero' ||
      mod === 'previsione_tartufi' ||
      mod === 'dove_andare' ||
      mod === 'archivio_luoghi'
    ) {
      return true;
    }
    const text = (btn.textContent || '').toLowerCase();
    return text.includes('archivio calendari regionali');
  }

  function buildSectionElement(title, nodes, defaultOpen, container) {
    const cleanTitle = stripLeadingIcons(title);
    const section = document.createElement('div');
    section.className = 'drawer-section' + (defaultOpen ? '' : ' is-collapsed');

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'drawer-section-toggle';
    toggleBtn.setAttribute('aria-expanded', defaultOpen ? 'true' : 'false');

    const labelSpan = document.createElement('span');
    labelSpan.textContent = cleanTitle;

    const chevronSpan = document.createElement('span');
    chevronSpan.className = 'drawer-chevron';
    chevronSpan.textContent = '▾';

    toggleBtn.appendChild(labelSpan);
    toggleBtn.appendChild(chevronSpan);

    const itemsWrapper = document.createElement('div');
    itemsWrapper.className = 'drawer-section-items';

    nodes.forEach((node) => {
      if (node.tagName === 'BUTTON') {
        const mod = getButtonModuleName(node);
        if (mod === 'emergency' || (node.textContent && node.textContent.includes('112'))) {
          node.classList.add('drawer-btn-emergency');
        }
      }
      itemsWrapper.appendChild(node);
    });

    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = section.classList.contains('is-collapsed');

      if (willOpen && container) {
        container.querySelectorAll('.drawer-section').forEach((otherSec) => {
          if (otherSec !== section && !otherSec.classList.contains('is-collapsed')) {
            otherSec.classList.add('is-collapsed');
            const otherToggle = otherSec.querySelector('.drawer-section-toggle');
            if (otherToggle) {
              otherToggle.setAttribute('aria-expanded', 'false');
            }
          }
        });
      }

      const collapsed = section.classList.toggle('is-collapsed');
      toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });

    section.appendChild(toggleBtn);
    section.appendChild(itemsWrapper);
    return section;
  }

  function enhanceDrawer() {
    const drawer = document.getElementById('app-drawer');
    if (!drawer || drawer.dataset.enhanced === 'true') return;

    const nativeApp = isNativeApp();
    if (nativeApp) {
      document.body.classList.add('is-native-app');
    }

    const content = drawer.querySelector('.drawer-content');
    if (!content) return;

    const existingSections = Array.from(content.querySelectorAll('.drawer-section'));
    if (existingSections.length === 0) return;

    const rebuiltSections = [];

    existingSections.forEach((sec) => {
      const heading = sec.querySelector('h3');
      const title = heading ? heading.textContent.trim() : 'Menu';
      const children = Array.from(sec.children).filter((el) => {
        if (el.tagName === 'H3') return false;
        if (nativeApp && shouldHideNativeSystemElement(el)) return false;
        return true;
      });

      if (/documenti.*raccolte/i.test(title)) {
        const fieldNodes = [];
        const docNodes = [];

        children.forEach((child) => {
          if (child.tagName === 'BUTTON' && isFieldModule(child)) {
            fieldNodes.push(child);
          } else {
            docNodes.push(child);
          }
        });

        if (fieldNodes.length > 0) {
          rebuiltSections.push(buildSectionElement('Raccolta & Territorio', fieldNodes, false, content));
        }
        if (docNodes.length > 0) {
          rebuiltSections.push(buildSectionElement('Documenti, Vendite & Fisco', docNodes, false, content));
        }
      } else if (children.length > 0) {
        rebuiltSections.push(buildSectionElement(title, children, false, content));
      }
    });

    content.innerHTML = '';
    rebuiltSections.forEach((sec) => content.appendChild(sec));
    drawer.dataset.enhanced = 'true';
  }

  function init() {
    injectStyles();
    enhanceDrawer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
