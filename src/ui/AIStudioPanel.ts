import type {
  AIConfig,
  AILiveState,
  AIMessage,
  AIProviderId,
  ProjectState,
} from '../types/editor';
import {
  generateAIPlan,
  loadAIConfig,
  PROVIDER_DEFAULTS,
  saveAIConfig,
  testAIConnection,
} from '../ai/AIConnector';
import { AILiveRunner } from '../ai/AIToolExecutor';
import { uid } from '../engine/Keyframes';

export interface AIStudioCallbacks {
  getProject: () => ProjectState;
  getCurrentTime: () => number;
  getSelectedClipId: () => string | null;
  capturePreviewDataUrl: () => string | undefined;
  seekTo: (t: number) => void;
  onToast: (msg: string) => void;
  onCloseSheet?: () => void;
}

export class AIStudioPanel {
  public container: HTMLElement;
  public config: AIConfig;
  private runner: AILiveRunner;
  private cb: AIStudioCallbacks;
  private messages: AIMessage[] = [];
  private showSettings = false;
  private testStatusText = '';
  private testStatusOk: boolean | null = null;
  private isGenerating = false;

  constructor(container: HTMLElement, runner: AILiveRunner, cb: AIStudioCallbacks) {
    this.container = container;
    this.runner = runner;
    this.cb = cb;
    this.config = loadAIConfig();
    this.messages.push({
      id: uid('msg'),
      role: 'assistant',
      text: 'Merhaba! Ben CutCraft Canlı AI Yönetmenin. Bağlı AI üzerinden (veya Dahili Çevrimdışı AI ile) verdiğin her komutu zaman çizgisinde canlı izleyerek adım adım uygularım.',
      timestamp: Date.now(),
    });
    this.render();
  }

  public getLiveState(): AILiveState {
    return this.runner.getState();
  }

  public updateLiveTracker(): void {
    const slot = this.container.querySelector('#cc-ai-tracker-slot') as HTMLElement | null;
    if (!slot) {
      this.render();
      return;
    }
    slot.innerHTML = this.renderLiveTrackerHtml();
    this.bindTrackerEvents(slot);
  }

  public async submitPrompt(prompt: string): Promise<void> {
    const clean = prompt.trim();
    if (!clean || this.isGenerating) return;

    this.messages.push({
      id: uid('msg'),
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    });
    this.isGenerating = true;
    this.render();

    try {
      const vision =
        this.config.provider !== 'offline' && this.config.sendVisionFrame
          ? this.cb.capturePreviewDataUrl()
          : undefined;
      const plan = await generateAIPlan(
        clean,
        this.config,
        this.cb.getProject(),
        this.cb.getCurrentTime(),
        this.cb.getSelectedClipId(),
        vision
      );
      this.messages.push({
        id: uid('msg'),
        role: 'assistant',
        text: plan.summary,
        plan,
        timestamp: Date.now(),
      });
      this.isGenerating = false;
      this.render();
      void this.runner.runPlan(plan, this.config.liveMode, this.config.stepDelayMs);
    } catch (err) {
      this.isGenerating = false;
      const msg = err instanceof Error ? err.message : String(err);
      this.messages.push({
        id: uid('msg'),
        role: 'system',
        text: `AI Hatası: ${msg}. (Bağlantı ayarlarını kontrol edebilir veya Dahili AI moduna geçebilirsiniz.)`,
        timestamp: Date.now(),
      });
      this.cb.onToast(`AI Hatası: ${msg}`);
      this.render();
    }
  }

  private renderLiveTrackerHtml(): string {
    const live = this.runner.getState();
    const activePlan = live.activePlan;
    if (!activePlan) return '';

    return `
      <div class="cc-ai-tracker-card ${live.running ? 'is-live' : ''}">
        <div class="cc-ai-tracker-head">
          <div class="cc-ai-tracker-title">
            <span class="cc-live-dot ${live.running ? 'pulse' : ''}"></span>
            <strong>Canlı İşlem Takibi (${activePlan.steps.filter((s) => s.status === 'done').length}/${activePlan.steps.length})</strong>
          </div>
          <div class="cc-ai-tracker-ctrls">
            ${
              live.running
                ? live.paused
                  ? `<button type="button" class="cc-mini-btn cyan" id="cc-ai-resume">▶ Devam</button>`
                  : `<button type="button" class="cc-mini-btn" id="cc-ai-pause">⏸ Duraklat</button>`
                : ''
            }
            ${live.running ? `<button type="button" class="cc-mini-btn danger" id="cc-ai-stop">■ Durdur</button>` : ''}
            ${live.lastUndoSnapshotId ? `<button type="button" class="cc-mini-btn" id="cc-ai-undo-session">↺ Geri Al</button>` : ''}
          </div>
        </div>

        ${
          live.waitingApprovalStepId
            ? `
          <div class="cc-ai-approve-bar">
            <span>Bu adım uygulansın mı?</span>
            <div>
              <button type="button" class="cc-mini-btn cyan" id="cc-ai-approve-ok">✓ Uygula</button>
              <button type="button" class="cc-mini-btn" id="cc-ai-approve-skip">Atla</button>
            </div>
          </div>
        `
            : ''
        }

        <div class="cc-ai-steps-list">
          ${activePlan.steps
            .map((st, idx) => {
              const icon =
                st.status === 'done'
                  ? '✓'
                  : st.status === 'running'
                    ? '◉'
                    : st.status === 'error'
                      ? '!'
                      : st.status === 'skipped'
                        ? '–'
                        : String(idx + 1);
              return `
                <button type="button" class="cc-ai-step-item ${st.status}" data-seek="${st.targetTime ?? ''}">
                  <span class="cc-step-badge">${icon}</span>
                  <span class="cc-step-info">
                    <strong>${esc(st.title)}</strong>
                    <small>${esc(st.resultNote || st.description)}</small>
                  </span>
                  ${typeof st.targetTime === 'number' ? `<span class="cc-step-time">${st.targetTime.toFixed(1)}s</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  public render(): void {
    const live = this.runner.getState();
    const provInfo = PROVIDER_DEFAULTS[this.config.provider];

    const statusBadge =
      this.config.provider === 'offline'
        ? '<span class="cc-ai-pill online">● Çevrimdışı Hazır</span>'
        : this.config.apiKey.trim() || this.config.provider === 'local'
          ? `<span class="cc-ai-pill connected">● ${provInfo.labelEn.split(' ')[0]} Bağlı</span>`
          : '<span class="cc-ai-pill warn">○ Anahtar Bekleniyor</span>';

    const quickPrompts = [
      { label: '⚡ Viral Kurgu Yap', prompt: 'Videoyu viral yap: sinematik renk, başlık, zoom ve glitch ekle' },
      { label: '📱 9:16 Reels Yap', prompt: '9:16 dikey Reels formatına çevir ve bulanık arka plan koy' },
      { label: '✂️ 2.5sn Kes + Glitch', prompt: '2.5 saniyede kes ve glitch efekti uygula' },
      { label: '🎬 Sinematik + Bar', prompt: 'Sinematik LUT uygula ve 2.35:1 sinema barı ekle' },
      { label: '🚀 Hız Rampası', prompt: 'Hero hız rampası ve dinamik geçiş ekle' },
      { label: '🎵 Beat Sync + Altyazı', prompt: 'Müzik ritim noktalarını bul ve karaoke başlık ekle' },
    ];

    const desktopBridgeBlock = window.CutCraftDesktop?.isDesktop
      ? `
        <div class="cc-ai-bridge-box">
          <div class="cc-ai-bridge-row">
            <strong>Harici AI Canlı Köprüsü (Desktop Local API)</strong>
            <label class="cc-switch">
              <input type="checkbox" id="cc-ai-bridge-toggle" ${this.config.externalBridgeEnabled ? 'checked' : ''}/>
              <span>Aktif</span>
            </label>
          </div>
          <p class="cc-ai-hint">Dış AI araçları (Antigravity, Claude, Python) <code>http://127.0.0.1:${this.config.externalBridgePort}/execute</code> adresine POST göndererek editörü canlı yönetebilir.</p>
          <div id="cc-ai-bridge-meta" class="cc-ai-bridge-meta">Durum yükleniyor...</div>
        </div>
      `
      : '';

    const settingsHtml = this.showSettings
      ? `
        <div class="cc-ai-settings-card">
          <label class="cc-field">
            <span>AI Sağlayıcı</span>
            <select id="cc-ai-provider">
              ${(Object.keys(PROVIDER_DEFAULTS) as AIProviderId[])
                .map(
                  (pid) =>
                    `<option value="${pid}" ${this.config.provider === pid ? 'selected' : ''}>${PROVIDER_DEFAULTS[pid].labelTr}</option>`
                )
                .join('')}
            </select>
          </label>

          ${
            this.config.provider !== 'offline'
              ? `
            <label class="cc-field">
              <span>Model Adı</span>
              <input type="text" id="cc-ai-model" value="${esc(this.config.model)}" placeholder="${provInfo.defaultModel}" />
            </label>
            ${
              provInfo.needsKey
                ? `
              <label class="cc-field">
                <span>API Anahtarı</span>
                <input type="password" id="cc-ai-key" value="${esc(this.config.apiKey)}" placeholder="API Key..." />
              </label>
            `
                : ''
            }
            <label class="cc-field">
              <span>Uç Nokta (Base URL)</span>
              <input type="text" id="cc-ai-url" value="${esc(this.config.baseUrl || provInfo.defaultBaseUrl)}" />
            </label>
            <label class="cc-check-row">
              <input type="checkbox" id="cc-ai-vision" ${this.config.sendVisionFrame ? 'checked' : ''} />
              <span>Önizleme karesini AI'ya görsel olarak gönder (Vision)</span>
            </label>
          `
              : ''
          }

          <div class="cc-ai-mode-row">
            <label class="cc-field">
              <span>Canlı Takip Modu</span>
              <select id="cc-ai-livemode">
                <option value="live" ${this.config.liveMode === 'live' ? 'selected' : ''}>Canlı İzle (Adım Adım)</option>
                <option value="fast" ${this.config.liveMode === 'fast' ? 'selected' : ''}>Hızlı Uygula</option>
                <option value="approve" ${this.config.liveMode === 'approve' ? 'selected' : ''}>Onaylı Mod (Her Adımda Sor)</option>
              </select>
            </label>
            <label class="cc-field">
              <span>Adım Hızı (${this.config.stepDelayMs}ms)</span>
              <input type="range" id="cc-ai-delay" min="250" max="1500" step="50" value="${this.config.stepDelayMs}" />
            </label>
          </div>

          <div class="cc-ai-test-row">
            <button type="button" class="cc-btn cc-btn-sm cc-btn-secondary" id="cc-ai-test-btn">Bağlantıyı Test Et</button>
            <span class="cc-ai-test-msg ${this.testStatusOk === true ? 'ok' : this.testStatusOk === false ? 'err' : ''}">${esc(this.testStatusText)}</span>
          </div>

          ${desktopBridgeBlock}
        </div>
      `
      : '';

    const msgsHtml = this.messages
      .slice(-8)
      .map(
        (m) => `
        <div class="cc-ai-msg ${m.role}">
          <div class="cc-ai-msg-bubble">${esc(m.text)}</div>
        </div>
      `
      )
      .join('');

    const isExpanded = this.container.classList.contains('mob-expanded');
    this.container.innerHTML = `
      <div class="cc-ai-panel">
        <div class="cc-ai-header">
          <div class="cc-ai-brand">
            <span class="cc-ai-spark">✦</span>
            <div>
              <strong>AI Canlı Stüdyo</strong>
              <div>${statusBadge}</div>
            </div>
          </div>
          <div class="cc-ai-hdr-actions">
            <button type="button" class="cc-btn cc-btn-sm ${this.showSettings ? 'cc-btn-primary' : 'cc-btn-ghost'}" id="cc-ai-toggle-cfg">
              ⚙ ${this.showSettings ? 'Gizle' : 'AI Bağla'}
            </button>
            <button type="button" class="cc-icon-btn cc-sheet-mob-only" id="cc-ai-expand-btn" title="${isExpanded ? 'Küçült' : 'Genişlet'}">${isExpanded ? '⬇' : '⬆'}</button>
            <button type="button" class="cc-icon-btn cc-sheet-mob-only" id="cc-ai-close-btn" title="Kapat">✕</button>
          </div>
        </div>

        ${settingsHtml}
        <div id="cc-ai-tracker-slot">${live.activePlan ? this.renderLiveTrackerHtml() : ''}</div>

        <div class="cc-ai-chat-feed" id="cc-ai-feed">
          ${msgsHtml}
          ${this.isGenerating ? '<div class="cc-ai-msg assistant"><div class="cc-ai-msg-bubble">✦ AI kurgu planını hazırlıyor...</div></div>' : ''}
        </div>

        <div class="cc-ai-quick-chips">
          ${quickPrompts
            .map(
              (q) =>
                `<button type="button" class="cc-ai-chip" data-prompt="${esc(q.prompt)}">${esc(q.label)}</button>`
            )
            .join('')}
        </div>

        <div class="cc-ai-input-bar" id="cc-ai-form">
          <input type="text" id="cc-ai-input" placeholder="AI'ya kurgu komutu ver... (ör: 2sn'de kes, glitch ve başlık ekle)" autocomplete="off" />
          <button type="button" class="cc-btn cc-btn-primary" id="cc-ai-send" ${this.isGenerating ? 'disabled' : ''}>Gönder</button>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private bindTrackerEvents(scope: Element): void {
    scope.querySelectorAll<HTMLButtonElement>('.cc-ai-step-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = btn.getAttribute('data-seek');
        if (s !== null && s !== '') this.cb.seekTo(Number(s));
      });
    });

    scope.querySelector('#cc-ai-pause')?.addEventListener('click', () => this.runner.pause());
    scope.querySelector('#cc-ai-resume')?.addEventListener('click', () => this.runner.resume());
    scope.querySelector('#cc-ai-stop')?.addEventListener('click', () => this.runner.stop());
    scope.querySelector('#cc-ai-approve-ok')?.addEventListener('click', () => this.runner.approveNext());
    scope.querySelector('#cc-ai-approve-skip')?.addEventListener('click', () => this.runner.skipNext());
    scope.querySelector('#cc-ai-undo-session')?.addEventListener('click', () => {
      if (this.runner.undoLastSession()) this.cb.onToast('AI değişiklikleri geri alındı');
    });
  }

  private bindEvents(): void {
    const trackerSlot = this.container.querySelector('#cc-ai-tracker-slot');
    if (trackerSlot) this.bindTrackerEvents(trackerSlot);

    this.container.querySelector('#cc-ai-expand-btn')?.addEventListener('click', () => {
      this.container.classList.toggle('mob-expanded');
      this.render();
    });
    this.container.querySelector('#cc-ai-close-btn')?.addEventListener('click', () => {
      this.container.classList.remove('mob-expanded');
      this.cb.onCloseSheet?.();
    });

    this.container.querySelector('#cc-ai-toggle-cfg')?.addEventListener('click', () => {
      this.showSettings = !this.showSettings;
      this.render();
      if (this.showSettings && window.CutCraftDesktop?.getBridgeStatus) {
        void window.CutCraftDesktop.getBridgeStatus().then((st) => {
          const meta = this.container.querySelector('#cc-ai-bridge-meta');
          if (meta) {
            meta.textContent = st.running
              ? `Çalışıyor: ${st.url} · Token: ${st.token}`
              : 'Kapalı (Açmak için yukarıdaki anahtarı kullanın)';
          }
        });
      }
    });

    const provEl = this.container.querySelector('#cc-ai-provider') as HTMLSelectElement | null;
    provEl?.addEventListener('change', () => {
      const next = provEl.value as AIProviderId;
      this.config.provider = next;
      this.config.model = PROVIDER_DEFAULTS[next].defaultModel;
      this.config.baseUrl = PROVIDER_DEFAULTS[next].defaultBaseUrl;
      saveAIConfig(this.config);
      this.testStatusText = '';
      this.testStatusOk = null;
      this.render();
    });

    const bindInput = (sel: string, fn: (val: string) => void) => {
      const el = this.container.querySelector(sel) as HTMLInputElement | HTMLSelectElement | null;
      el?.addEventListener('input', () => {
        fn(el.value);
        saveAIConfig(this.config);
      });
      el?.addEventListener('change', () => {
        fn(el.value);
        saveAIConfig(this.config);
      });
    };

    bindInput('#cc-ai-model', (v) => (this.config.model = v));
    bindInput('#cc-ai-key', (v) => (this.config.apiKey = v));
    bindInput('#cc-ai-url', (v) => (this.config.baseUrl = v));
    bindInput('#cc-ai-livemode', (v) => (this.config.liveMode = v as AIConfig['liveMode']));
    bindInput('#cc-ai-delay', (v) => (this.config.stepDelayMs = Number(v || 680)));

    const visEl = this.container.querySelector('#cc-ai-vision') as HTMLInputElement | null;
    visEl?.addEventListener('change', () => {
      this.config.sendVisionFrame = visEl.checked;
      saveAIConfig(this.config);
    });

    const bridgeEl = this.container.querySelector('#cc-ai-bridge-toggle') as HTMLInputElement | null;
    bridgeEl?.addEventListener('change', async () => {
      this.config.externalBridgeEnabled = bridgeEl.checked;
      saveAIConfig(this.config);
      if (window.CutCraftDesktop?.setBridgeEnabled) {
        const st = await window.CutCraftDesktop.setBridgeEnabled(bridgeEl.checked, this.config.externalBridgePort);
        const meta = this.container.querySelector('#cc-ai-bridge-meta');
        if (meta) {
          meta.textContent = st.running ? `Çalışıyor: ${st.url} · Token: ${st.token}` : 'Kapalı';
        }
      }
    });

    this.container.querySelector('#cc-ai-test-btn')?.addEventListener('click', async () => {
      this.testStatusText = 'Test ediliyor...';
      this.testStatusOk = null;
      this.render();
      const res = await testAIConnection(this.config);
      this.testStatusText = res.detail;
      this.testStatusOk = res.ok;
      this.render();
    });

    this.container.querySelectorAll<HTMLButtonElement>('.cc-ai-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const p = chip.getAttribute('data-prompt') || '';
        if (p) void this.submitPrompt(p);
      });
    });

    const sendBtn = this.container.querySelector('#cc-ai-send') as HTMLButtonElement | null;
    const input = this.container.querySelector('#cc-ai-input') as HTMLInputElement | null;
    const handleSend = () => {
      if (input && input.value.trim()) {
        const v = input.value;
        input.value = '';
        void this.submitPrompt(v);
      }
    };
    sendBtn?.addEventListener('click', handleSend);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    });

    const feed = this.container.querySelector('#cc-ai-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }
}

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
