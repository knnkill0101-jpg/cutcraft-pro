import { t } from '../i18n/translations';
import icon192 from '../assets/icon-192.png';

export const OFFICIAL_ABOUT_LINKS = [
  {
    name: 'CardlyNFCScanner',
    url: 'https://cardlynfcscanner.com',
    display: 'cardlynfcscanner.com',
    descKey: 'aboutCardlyDesc' as const,
  },
  {
    name: 'RunnerDownloader',
    url: 'https://runner.cardlynfcscanner.com',
    display: 'runner.cardlynfcscanner.com',
    descKey: 'aboutRunnerDesc' as const,
  },
];

export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/knnkill';

export function openExternalUrl(url: string): void {
  if (window.CutCraftDesktop?.openExternalUrl) {
    void window.CutCraftDesktop.openExternalUrl(url);
    return;
  }
  if (window.CutCraftAndroid?.openExternalUrl) {
    window.CutCraftAndroid.openExternalUrl(url);
    return;
  }
  if (window.webkit?.messageHandlers?.cutcraftExternal) {
    window.webkit.messageHandlers.cutcraftExternal.postMessage({ url });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openAboutModal(): void {
  const existing = document.getElementById('cc-about-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'cc-about-backdrop';
  backdrop.className = 'cc-modal-backdrop';

  const linksHtml = OFFICIAL_ABOUT_LINKS.map(
    (item) => `
      <button type="button" class="cc-about-link-card" data-ext-url="${item.url}">
        <div class="cc-about-link-top">
          <span class="cc-about-link-name">${item.name}</span>
          <span class="cc-about-ext-icon" aria-hidden="true">↗</span>
        </div>
        <div class="cc-about-link-desc">${t(item.descKey)}</div>
        <div class="cc-about-link-url">${item.display}</div>
      </button>
    `
  ).join('');

  backdrop.innerHTML = `
    <div class="cc-modal cc-about-modal" role="dialog" aria-modal="true" aria-labelledby="cc-about-title">
      <div class="cc-modal-head">
        <div class="cc-about-head-left">
          <img src="${icon192}" alt="CutCraft Pro" class="cc-about-logo" />
          <div>
            <h2 id="cc-about-title">${t('aboutModalTitle')}</h2>
            <p>${t('aboutModalSub')}</p>
          </div>
        </div>
        <button type="button" class="cc-icon-btn" id="cc-about-close" aria-label="${t('close')}">✕</button>
      </div>

      <div class="cc-about-body">
        <div class="cc-about-hero">
          <span class="cc-about-free-pill">★ ${t('aboutFreeTag')}</span>
          <div class="cc-about-creator-row">
            <span class="cc-about-creator-label">${t('aboutCreatorLabel')}</span>
            <strong class="cc-about-creator-badge">${t('aboutCreatorValue')}</strong>
          </div>
          <p class="cc-about-tagline">CutCraft Pro v2.0.0 — ${t('appTagline')}</p>
        </div>

        <div class="cc-about-license-box">
          <h3>${t('aboutLicenseHeading')}</h3>
          <p>${t('aboutLicenseText')}</p>
          <div class="cc-about-rules-grid">
            <div class="cc-about-rule-card">
              <div class="cc-rule-icon cyan">✓</div>
              <div>
                <strong>${t('aboutR1Title')}</strong>
                <p>${t('aboutR1Desc')}</p>
              </div>
            </div>
            <div class="cc-about-rule-card">
              <div class="cc-rule-icon rose">⊘</div>
              <div>
                <strong>${t('aboutR2Title')}</strong>
                <p>${t('aboutR2Desc')}</p>
              </div>
            </div>
            <div class="cc-about-rule-card">
              <div class="cc-rule-icon violet">©</div>
              <div>
                <strong>${t('aboutR3Title')}</strong>
                <p>${t('aboutR3Desc')}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="cc-about-links-section">
          <h3>${t('aboutLinksHeading')}</h3>
          <div class="cc-about-links-grid">${linksHtml}</div>

          <div class="cc-about-bmc-wrap">
            <button type="button" class="cc-about-bmc-btn" data-ext-url="${BUY_ME_A_COFFEE_URL}">
              <span class="cc-bmc-cup" aria-hidden="true">☕</span>
              <span class="cc-bmc-text">
                <strong>Buy Me a Coffee</strong>
                <span>buymeacoffee.com/knnkill</span>
              </span>
              <span class="cc-bmc-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>

        <div class="cc-about-foot-note">${t('aboutFootNote')}</div>
      </div>

      <div class="cc-modal-foot">
        <button type="button" class="cc-btn cc-btn-primary" id="cc-about-ok">${t('close')}</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('#cc-about-close')?.addEventListener('click', close);
  backdrop.querySelector('#cc-about-ok')?.addEventListener('click', close);
  backdrop.querySelectorAll<HTMLElement>('[data-ext-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-ext-url');
      if (url) openExternalUrl(url);
    });
  });
}
