import type {
  AILiveState,
  AspectRatio,
  BlendMode,
  CanvasBackground,
  Clip,
  HslColorBand,
  KeyframeableProp,
  MaskShape,
  MediaAsset,
  ProjectMeta,
  ProjectState,
  VoiceEffectType,
} from '../types/editor';
import {
  createBaseClip,
  createDefaultTracks,
  defaultColorAdjust,
  defaultTransform,
  removeKeyframeNear,
  uid,
  upsertKeyframe,
} from '../engine/Keyframes';
import { getResolutionForAspect, VideoCompositor } from '../engine/Compositor';
import { computeProjectDuration } from '../engine/Exporter';
import { CLIP_ANIMATIONS } from '../engine/AnimationsEngine';
import { buildTemplateProject, VIDEO_TEMPLATES } from '../engine/TemplatesEngine';
import { createDemoProject, createStockMediaAsset, STOCK_PRESETS } from '../engine/SampleMediaGenerator';
import {
  deleteProjectFromStore,
  importMediaFile,
  importPortableProjectJson,
  listProjectsFromStore,
  loadProjectFromStore,
  saveProjectToStore,
} from '../engine/ProjectStore';
import { FILTER_PRESETS } from '../engine/ColorEngine';
import { VIDEO_EFFECTS } from '../engine/EffectsEngine';
import { TRANSITIONS } from '../engine/TransitionsEngine';
import { SPEED_CURVE_PRESETS } from '../engine/SpeedEngine';
import {
  buildKaraokeWords,
  defaultTextStyle,
  exportClipsToSrt,
  parseSrtOrVtt,
  STICKERS,
  TEXT_ANIMATIONS,
  TEXT_FONTS,
  TEXT_TEMPLATES,
} from '../engine/TextAndStickers';
import {
  analyzeMediaWaveform,
  BUILTIN_AUDIO_PRESETS,
  detectBeatsFromWaveform,
  detectSilentRanges,
  synthesizePresetWav,
} from '../engine/AudioEngine';
import { AILiveRunner } from '../ai/AIToolExecutor';
import { AIStudioPanel } from './AIStudioPanel';
import { openAboutModal } from './AboutModal';
import { openExportModal } from './ExportModal';
import { getActiveLang, setActiveLang, t } from '../i18n/translations';
import icon192 from '../assets/icon-192.png';
import favicon64 from '../assets/favicon-64.png';

type LeftTab = 'media' | 'templates' | 'audio' | 'text' | 'stickers' | 'effects' | 'transitions' | 'filters' | 'canvas';
type InspectorTab = 'basic' | 'anim' | 'text' | 'cutout' | 'speed' | 'color' | 'audio';

export class EditorApp {
  private root: HTMLElement;
  private screen: 'home' | 'editor' = 'home';
  private project: ProjectState = createDemoProject();
  private recentProjects: ProjectMeta[] = [];
  private compositor = new VideoCompositor();

  private currentTime = 0;
  private playing = false;
  private selectedClipId: string | null = null;
  private leftTab: LeftTab = 'media';
  private inspectorTab: InspectorTab = 'basic';
  private activeHslBand: HslColorBand = 'red';
  private aiOpen = typeof window !== 'undefined' ? window.innerWidth >= 1420 : true;
  private mobileSheetOpen: 'none' | 'drawer' | 'inspector' | 'ai' = 'none';
  private mobileDockMode: 'root' | 'edit' = 'root';

  private undoStack: Array<{ id: string; label: string; stateJson: string }> = [];
  private redoStack: Array<{ id: string; label: string; stateJson: string }> = [];

  private aiRunner: AILiveRunner;
  private aiPanel: AIStudioPanel | null = null;
  private aiLiveState: AILiveState;

  private previewCanvas: HTMLCanvasElement | null = null;
  private rafId = 0;
  private lastRafMs = 0;
  private previewDirty = true;
  private voiceRecorder: MediaRecorder | null = null;
  private voiceRecording = false;
  private activeEffectCat = 'all';
  private activeAudioCat = 'all';
  private activeFilterCat = 'all';
  private activeTransitionCat = 'all';
  private activeStickerCat = 'all';
  private activeAnimGroup: 'in' | 'out' | 'combo' = 'in';
  private pendingTransitionClipId: string | null = null;
  private previewAudioEl: HTMLAudioElement | null = null;
  private previewingSfxId: string | null = null;
  private autoCaptionDraft = 'CutCraft Pro ile profesyonel kurgu\nHer efekt ve filtre tek dokunuşta\nYapay zeka canlı olarak yanında';

  constructor(root: HTMLElement) {
    this.root = root;
    this.aiRunner = new AILiveRunner({
      getProject: () => this.project,
      getCurrentTime: () => this.currentTime,
      getSelectedClipId: () => this.selectedClipId,
      setSelectedClipId: (id) => {
        this.selectedClipId = id;
      },
      seekTo: (time) => {
        this.currentTime = Math.max(0, time);
        this.requestPreviewRender();
        this.updateTimelinePlayheadDom();
      },
      pushUndoSnapshot: (label) => this.pushUndo(label),
      restoreSnapshotById: (id) => this.restoreSnapshotById(id),
      onProjectMutated: () => {
        this.compositor.syncAssets(this.project.assets);
        this.refreshEditorPanels();
        this.requestPreviewRender();
        void saveProjectToStore(this.project);
      },
      onLiveStateChange: (st) => {
        this.aiLiveState = st;
        this.aiPanel?.updateLiveTracker();
        this.updateLiveHudDom();
        this.requestPreviewRender();
      },
    });
    this.aiLiveState = this.aiRunner.getState();
    this.bindGlobalShortcuts();
    this.bindDesktopBridges();
    void this.init();
  }

  private async init(): Promise<void> {
    this.recentProjects = await listProjectsFromStore();
    this.render();
    this.startLoop();
  }

  private requestPreviewRender(): void {
    this.previewDirty = true;
  }

  private startLoop(): void {
    let lastAiRafMs = 0;
    const tick = (now: number) => {
      if (this.screen === 'editor' && this.previewCanvas) {
        const dt = this.lastRafMs ? Math.min(0.1, (now - this.lastRafMs) / 1000) : 0;
        this.lastRafMs = now;
        if (this.playing) {
          this.currentTime += dt;
          const total = computeProjectDuration(this.project);
          if (this.currentTime >= total) {
            this.currentTime = 0;
            this.playing = false;
            this.updateTransportBtnDom();
          }
          this.updateTimelinePlayheadDom();
          this.compositor.syncPlaybackMedia(this.project, this.currentTime, this.playing);
          this.previewDirty = false;
          this.renderCurrentFrameImmediate();
        } else if (this.previewDirty) {
          this.previewDirty = false;
          this.renderCurrentFrameImmediate();
        } else if (this.aiLiveState.running && now - lastAiRafMs >= 250) {
          lastAiRafMs = now;
          this.renderCurrentFrameImmediate();
        }
      } else {
        this.lastRafMs = now;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private renderCurrentFrameImmediate(): void {
    if (!this.previewCanvas) return;
    const ctx = this.previewCanvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = getResolutionForAspect(this.project.meta.aspectRatio, '480p');
    if (this.previewCanvas.width !== w || this.previewCanvas.height !== h) {
      this.previewCanvas.width = w;
      this.previewCanvas.height = h;
    }
    this.compositor.renderFrame(ctx, this.project, this.currentTime, {
      w,
      h,
      selectedClipId: this.selectedClipId,
      showGizmos: true,
      aiLiveState: this.aiLiveState,
    });
  }

  private pushUndo(label = 'Düzenleme'): string {
    const id = uid('snap');
    const clean = JSON.stringify({
      meta: this.project.meta,
      background: this.project.background,
      tracks: this.project.tracks,
      clips: this.project.clips,
      markers: this.project.markers,
    });
    this.undoStack.push({ id, label, stateJson: clean });
    if (this.undoStack.length > 80) this.undoStack.shift();
    this.redoStack = [];
    return id;
  }

  private restoreSnapshotById(id: string): boolean {
    const idx = this.undoStack.findIndex((s) => s.id === id);
    if (idx < 0) return false;
    const target = this.undoStack[idx];
    this.undoStack = this.undoStack.slice(0, idx);
    this.applySnapshotJson(target.stateJson);
    return true;
  }

  private undo(): void {
    const item = this.undoStack.pop();
    if (!item) return;
    this.redoStack.push({
      id: uid('redo'),
      label: item.label,
      stateJson: JSON.stringify({
        meta: this.project.meta,
        background: this.project.background,
        tracks: this.project.tracks,
        clips: this.project.clips,
        markers: this.project.markers,
      }),
    });
    this.applySnapshotJson(item.stateJson);
    this.showToast(`Geri alındı: ${item.label}`);
  }

  private redo(): void {
    const item = this.redoStack.pop();
    if (!item) return;
    this.undoStack.push({
      id: uid('undo'),
      label: item.label,
      stateJson: JSON.stringify({
        meta: this.project.meta,
        background: this.project.background,
        tracks: this.project.tracks,
        clips: this.project.clips,
        markers: this.project.markers,
      }),
    });
    this.applySnapshotJson(item.stateJson);
    this.showToast(`Yinelendi: ${item.label}`);
  }

  private applySnapshotJson(json: string): void {
    const parsed = JSON.parse(json) as Partial<ProjectState>;
    if (parsed.meta) this.project.meta = parsed.meta;
    if (parsed.background) this.project.background = parsed.background;
    if (parsed.tracks) this.project.tracks = parsed.tracks;
    if (parsed.clips) this.project.clips = parsed.clips;
    if (parsed.markers) this.project.markers = parsed.markers;
    this.refreshEditorPanels();
    this.renderCurrentFrameImmediate();
  }

  public showToast(msg: string): void {
    let stack = document.getElementById('cc-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'cc-toast-stack';
      document.body.appendChild(stack);
    }
    const item = document.createElement('div');
    item.className = 'cc-toast';
    item.textContent = msg;
    stack.appendChild(item);
    setTimeout(() => item.remove(), 3200);
  }

  private openProjectInEditor(proj: ProjectState): void {
    this.stopPreviewAudio();
    this.project = proj;
    this.currentTime = 0;
    this.playing = false;
    this.selectedClipId = proj.clips[0]?.id || null;
    this.mobileSheetOpen = 'none';
    this.mobileDockMode = 'root';
    this.pendingTransitionClipId = null;
    this.undoStack = [];
    this.redoStack = [];
    this.screen = 'editor';
    this.compositor.syncAssets(this.project.assets);
    this.render();
    void saveProjectToStore(this.project);
  }

  private createBlankProject(aspectRatio: AspectRatio = '16:9'): void {
    const proj: ProjectState = {
      meta: {
        id: uid('proj'),
        name: `Yeni Video (${aspectRatio})`,
        aspectRatio,
        fps: 30,
        resolution: '1080p',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      background: {
        mode: 'solid',
        color1: '#05070b',
        color2: '#131b2e',
        blurAmount: 24,
        patternId: 'dots',
      },
      tracks: createDefaultTracks(),
      clips: [],
      assets: [],
      markers: [],
      snapEnabled: true,
      rippleEnabled: false,
      magneticEnabled: true,
      zoomPxPerSec: 85,
    };
    this.openProjectInEditor(proj);
  }

  public render(): void {
    if (this.screen === 'home') {
      this.renderHomeView();
    } else {
      this.renderEditorView();
    }
  }

  private renderHomeView(): void {
    const lang = getActiveLang();
    const showIosWebInstall =
      (window.location.protocol === 'https:' || window.location.hostname === 'localhost') &&
      !window.matchMedia('(display-mode: standalone)').matches &&
      !(navigator as unknown as { standalone?: boolean }).standalone &&
      !window.CutCraftDesktop &&
      !window.CutCraftAndroid;
    this.root.innerHTML = `
      <div class="cc-home-shell">
        <header class="cc-home-nav">
          <div class="cc-brand">
            <img src="${icon192}" alt="CutCraft Pro" class="cc-brand-logo" />
            <div>
              <strong>CutCraft Pro</strong>
              <span>by @3DkenArt · AI Canlı Stüdyo</span>
            </div>
          </div>

          <div class="cc-home-nav-actions">
            ${
              showIosWebInstall
                ? '<a class="cc-btn cc-btn-primary cc-btn-sm" id="cc-home-ios-install" href="./ios-kur.html" style="text-decoration:none">📲 iOS Kur</a>'
                : ''
            }
            <button type="button" class="cc-btn cc-btn-ghost cc-btn-sm" id="cc-home-lang">${lang === 'tr' ? 'TR / EN' : 'EN / TR'}</button>
            <button type="button" class="cc-btn cc-btn-secondary cc-btn-sm" id="cc-home-about">ⓘ ${t('aboutBtn')}</button>
          </div>
        </header>

        <main class="cc-home-main">
          <section class="cc-hero-card">
            <div class="cc-hero-text">
              <span class="cc-badge-glow">✦ CapCut Düzeyinde • Çok Platformlu • Canlı AI Bağlantılı</span>
              <h1>Profesyonel Video Kurgusu & Canlı Yapay Zeka Stüdyosu</h1>
              <p>Mac, iPhone/iPad ve Android için çok katmanlı timeline, 72 efekt, 55 LUT filtre, 36 klip animasyonu, 37 geçiş, 40 çıkartma, 28 çevrimdışı ses/SFX, 12 hazır şablon, 5-bant EQ ve adım adım canlı izlemeli AI entegrasyonu.</p>
              <div class="cc-hero-btns">
                <button type="button" class="cc-btn cc-btn-primary cc-btn-lg" id="cc-new-proj-btn">${t('newProject')}</button>
                <button type="button" class="cc-btn cc-btn-ai cc-btn-lg" id="cc-demo-proj-btn">⚡ ${t('startDemo')}</button>
                <button type="button" class="cc-btn cc-btn-secondary cc-btn-lg" id="cc-open-file-btn">📂 ${t('openProjectFile')}</button>
              </div>
            </div>

            <div class="cc-ratio-quick">
              <h3>Hızlı Format Başlat</h3>
              <div class="cc-ratio-grid">
                ${(['9:16', '16:9', '1:1', '4:5'] as AspectRatio[])
                  .map(
                    (ar) => `
                  <button type="button" class="cc-ratio-tile" data-ar="${ar}">
                    <strong>${ar}</strong>
                    <span>${ar === '9:16' ? 'Reels / TikTok' : ar === '16:9' ? 'YouTube / Sinema' : ar === '1:1' ? 'Kare Gönderi' : 'Instagram Portre'}</span>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          </section>

          <section class="cc-templates-section">
            <div class="cc-sec-head">
              <h2>⚡ Hazır Şablonlar (${VIDEO_TEMPLATES.length})</h2>
              <span class="cc-hint-sm">Tek dokunuşla CapCut tarzı çok katmanlı kurgu başlat</span>
            </div>
            <div class="cc-home-tpl-grid">
              ${VIDEO_TEMPLATES.map(
                (tpl) => `
                <button type="button" class="cc-home-tpl-card" data-home-tpl="${tpl.id}">
                  <div class="cc-home-tpl-thumb" style="background:${tpl.gradient}">
                    <span class="cc-proj-ar">${tpl.aspectRatio}</span>
                    <span class="cc-home-tpl-dur">${tpl.durationLabel}</span>
                  </div>
                  <div class="cc-home-tpl-info">
                    <span class="cc-home-tpl-badge">${esc(tpl.badgeTr)}</span>
                    <strong>${esc(tpl.nameTr)}</strong>
                    <small>${esc(tpl.descTr)}</small>
                  </div>
                </button>
              `
              ).join('')}
            </div>
          </section>

          <section class="cc-recent-section">
            <div class="cc-sec-head">
              <h2>Son Projeler (${this.recentProjects.length})</h2>
            </div>
            <div class="cc-recent-grid" id="cc-recent-grid">
              ${
                this.recentProjects.length === 0
                  ? '<div class="cc-empty-recent">Henüz kayıtlı proje yok. <strong>"Demo Projesi ile Başla"</strong>, <strong>"Hazır Şablonlar"</strong> veya <strong>"+ Yeni Proje"</strong> ile hemen kurguya başlayın!</div>'
                  : this.recentProjects
                      .map(
                        (p) => `
                  <div class="cc-proj-card" data-pid="${p.id}">
                    <div class="cc-proj-thumb" style="${p.thumbnail ? `background-image:url('${p.thumbnail}')` : ''}">
                      <span class="cc-proj-ar">${p.aspectRatio}</span>
                    </div>
                    <div class="cc-proj-info">
                      <strong>${esc(p.name)}</strong>
                      <small>${new Date(p.updatedAt).toLocaleString()}</small>
                      <div class="cc-proj-actions">
                        <button type="button" class="cc-mini-btn cyan" data-open="${p.id}">Aç</button>
                        <button type="button" class="cc-mini-btn danger" data-del="${p.id}">Sil</button>
                      </div>
                    </div>
                  </div>
                `
                      )
                      .join('')
              }
            </div>
          </section>
        </main>

        <footer class="cc-creator-footer">
          <span>CutCraft Pro v2.0.0 — <strong>by @3DkenArt</strong> · Ücretsiz (Free) • Satılamaz</span>
          <button type="button" class="cc-btn cc-btn-ghost cc-btn-sm" id="cc-footer-about">Hakkında & Resmi Bağlantılar (3 Link)</button>
        </footer>
      </div>
      <input type="file" id="cc-proj-file-input" accept=".json,.cutcraft.json" class="hidden" />
    `;

    this.root.querySelector('#cc-home-about')?.addEventListener('click', () => openAboutModal());
    this.root.querySelector('#cc-footer-about')?.addEventListener('click', () => openAboutModal());
    this.root.querySelector('#cc-home-lang')?.addEventListener('click', () => {
      setActiveLang(getActiveLang() === 'tr' ? 'en' : 'tr');
      this.render();
    });
    this.root.querySelector('#cc-new-proj-btn')?.addEventListener('click', () => this.createBlankProject('16:9'));
    this.root.querySelector('#cc-demo-proj-btn')?.addEventListener('click', () => this.openProjectInEditor(createDemoProject()));

    this.root.querySelectorAll<HTMLButtonElement>('.cc-ratio-tile').forEach((btn) => {
      btn.addEventListener('click', () => this.createBlankProject((btn.getAttribute('data-ar') as AspectRatio) || '16:9'));
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-home-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-home-tpl');
        if (!tid) return;
        this.openProjectInEditor(buildTemplateProject(tid));
        this.showToast('Şablon projesi açıldı!');
      });
    });

    const fInp = this.root.querySelector('#cc-proj-file-input') as HTMLInputElement;
    this.root.querySelector('#cc-open-file-btn')?.addEventListener('click', () => fInp.click());
    fInp?.addEventListener('change', async () => {
      const f = fInp.files?.[0];
      if (!f) return;
      try {
        const text = await f.text();
        const loaded = await importPortableProjectJson(text);
        this.openProjectInEditor(loaded);
        this.showToast('Proje başarıyla yüklendi!');
      } catch (e) {
        this.showToast(`Proje açılamadı: ${e instanceof Error ? e.message : String(e)}`);
      }
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-open');
        if (!pid) return;
        const loaded = await loadProjectFromStore(pid);
        if (loaded) this.openProjectInEditor(loaded);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-del');
        if (!pid) return;
        await deleteProjectFromStore(pid);
        this.recentProjects = await listProjectsFromStore();
        this.renderHomeView();
      });
    });
  }

  private renderEditorView(): void {
    const lang = getActiveLang();
    this.root.innerHTML = `
      <div class="cc-studio-shell ${this.aiOpen ? 'ai-open' : 'ai-closed'}">
        <header class="cc-topbar">
          <div class="cc-top-left">
            <button type="button" class="cc-btn cc-btn-ghost cc-btn-sm" id="cc-back-home">← ${t('homeBtn')}</button>
            <img src="${favicon64}" alt="" class="cc-top-logo" />
            <input type="text" id="cc-proj-name-inp" class="cc-proj-title-inp" value="${esc(this.project.meta.name)}" />
          </div>

          <div class="cc-top-center">
            <select id="cc-top-aspect" class="cc-top-select" title="En/Boy Oranı">
              ${(['16:9', '9:16', '1:1', '4:5', '4:3', '21:9'] as AspectRatio[])
                .map((ar) => `<option value="${ar}" ${this.project.meta.aspectRatio === ar ? 'selected' : ''}>${ar}</option>`)
                .join('')}
            </select>
            <button type="button" class="cc-icon-btn" id="cc-undo-btn" title="${t('undo')} (Ctrl+Z)">↶</button>
            <button type="button" class="cc-icon-btn" id="cc-redo-btn" title="${t('redo')} (Ctrl+Shift+Z)">↷</button>
          </div>

          <div class="cc-top-right">
            <button type="button" class="cc-btn cc-btn-ghost cc-btn-sm" id="cc-ed-lang">${lang.toUpperCase()}</button>
            <button type="button" class="cc-btn cc-btn-secondary cc-btn-sm" id="cc-ed-about">ⓘ ${t('aboutBtn')}</button>
            <button type="button" class="cc-btn ${this.aiOpen ? 'cc-btn-ai' : 'cc-btn-secondary'} cc-btn-sm" id="cc-ed-toggle-ai">
              ✦ ${t('aiBtn')}
            </button>
            <button type="button" class="cc-btn cc-btn-primary cc-btn-sm" id="cc-ed-export">${t('exportBtn')}</button>
          </div>
        </header>

        <div class="cc-workspace-grid">
          <!-- Left CapCut Navigation Rail + Asset Drawer -->
          <aside class="cc-left-pane ${this.mobileSheetOpen === 'drawer' ? 'mob-open' : ''}">
            <div class="cc-sheet-head cc-sheet-mob-only">
              <span class="cc-sheet-grip"></span>
              <strong id="cc-left-sheet-title">Medya & Efekt Stüdyosu</strong>
              <button type="button" class="cc-sheet-close-btn" data-close-sheet title="Kapat">✓</button>
            </div>
            <nav class="cc-tool-rail">
              ${(
                [
                  ['media', '🎞', 'Medya'],
                  ['templates', '⚡', 'Şablon'],
                  ['audio', '🎵', 'Ses'],
                  ['text', 'T', 'Metin'],
                  ['stickers', '★', 'Sticker'],
                  ['effects', '✨', 'Efekt'],
                  ['transitions', '⇄', 'Geçiş'],
                  ['filters', '🎨', 'Filtre'],
                  ['canvas', '🖼', 'Tuval'],
                ] as Array<[LeftTab, string, string]>
              )
                .map(
                  ([id, ic, lbl]) => `
                <button type="button" class="cc-rail-btn ${this.leftTab === id ? 'active' : ''}" data-ltab="${id}">
                  <span class="cc-rail-ic">${ic}</span>
                  <span class="cc-rail-lbl">${lbl}</span>
                </button>
              `
                )
                .join('')}
            </nav>
            <div class="cc-drawer-body" id="cc-drawer-body"></div>
          </aside>

          <!-- Center Interactive Preview + Transport + Floating Live AI HUD -->
          <section class="cc-preview-pane">
            <div class="cc-live-hud hidden" id="cc-live-hud"></div>
            <div class="cc-preview-stage" id="cc-preview-stage">
              <canvas id="cc-preview-canvas"></canvas>
            </div>
            <div class="cc-transport-bar">
              <div class="cc-tr-left">
                <span class="cc-timecode" id="cc-timecode">00:00.00 / 00:00.00</span>
              </div>
              <div class="cc-tr-center">
                <button type="button" class="cc-icon-btn" id="cc-step-back" title="Önceki Kare (,)">⏮</button>
                <button type="button" class="cc-play-btn" id="cc-play-toggle" title="Oynat / Duraklat (Boşluk)">▶</button>
                <button type="button" class="cc-icon-btn" id="cc-step-fwd" title="Sonraki Kare (.)">⏭</button>
              </div>
              <div class="cc-tr-right">
                <button type="button" class="cc-btn cc-btn-ghost cc-btn-sm" id="cc-bg-cycle" title="Tuval Arka Planı">Arka Plan: ${this.project.background.mode}</button>
                <button type="button" class="cc-icon-btn" id="cc-fs-btn" title="Tam Ekran">⛶</button>
              </div>
            </div>
          </section>

          <!-- Right Clip Inspector Panel -->
          <aside class="cc-inspector-pane ${this.mobileSheetOpen === 'inspector' ? 'mob-open' : ''}" id="cc-inspector-pane"></aside>

          <!-- Far-Right Live AI Studio Dock -->
          <aside class="cc-ai-pane ${this.aiOpen ? '' : 'hidden'} ${this.mobileSheetOpen === 'ai' ? 'mob-open' : ''}" id="cc-ai-pane"></aside>
        </div>

        <!-- Bottom Multi-Track Timeline -->
        <section class="cc-timeline-pane">
          <div class="cc-tl-toolbar">
            <div class="cc-tl-tools-left">
              <button type="button" class="cc-tl-btn" id="cc-tl-split" title="Böl (Ctrl+B)">✂ Böl</button>
              <button type="button" class="cc-tl-btn" id="cc-tl-dup" title="Çoğalt">⧉ Çoğalt</button>
              <button type="button" class="cc-tl-btn danger" id="cc-tl-del" title="Sil (Del)">🗑 Sil</button>
              <button type="button" class="cc-tl-btn" id="cc-tl-extract" title="Sesi Ayır">🔊 Sesi Ayır</button>
              <button type="button" class="cc-tl-btn" id="cc-tl-freeze" title="Kare Dondur">❄ Dondur</button>
              <button type="button" class="cc-tl-btn" id="cc-tl-kf" title="Keyframe Ekle">◆ Keyframe</button>
              <button type="button" class="cc-tl-btn" id="cc-tl-marker" title="İşaretçi Ekle (M)">🚩 İşaretçi</button>
            </div>
            <div class="cc-tl-tools-right">
              <button type="button" class="cc-tl-btn ${this.project.snapEnabled ? 'active' : ''}" id="cc-tl-snap">🧲 Mıknatıs</button>
              <button type="button" class="cc-icon-btn" id="cc-tl-zout">−</button>
              <input type="range" id="cc-tl-zoom" min="25" max="240" value="${this.project.zoomPxPerSec}" />
              <button type="button" class="cc-icon-btn" id="cc-tl-zin">+</button>
            </div>
          </div>

          <div class="cc-tl-scroll" id="cc-tl-scroll">
            <div class="cc-tl-grid" id="cc-tl-grid"></div>
          </div>
        </section>

        <!-- Mobile CapCut Touch Bottom Bar -->
        <nav class="cc-mobile-dock" id="cc-mobile-dock"></nav>
      </div>
      <input type="file" id="cc-media-file-input" multiple accept="video/*,image/*,audio/*,.srt,.vtt" class="hidden" />
    `;

    this.previewCanvas = this.root.querySelector('#cc-preview-canvas') as HTMLCanvasElement;
    this.aiPanel = new AIStudioPanel(
      this.root.querySelector('#cc-ai-pane') as HTMLElement,
      this.aiRunner,
      {
        getProject: () => this.project,
        getCurrentTime: () => this.currentTime,
        getSelectedClipId: () => this.selectedClipId,
        capturePreviewDataUrl: () => this.previewCanvas?.toDataURL('image/jpeg', 0.65),
        seekTo: (t) => {
          this.currentTime = Math.max(0, t);
          this.requestPreviewRender();
          this.updateTimelinePlayheadDom();
        },
        onToast: (msg) => this.showToast(msg),
        onCloseSheet: () => this.closeMobileSheet(),
      }
    );

    this.bindEditorTopEvents();
    this.bindCanvasInteraction();
    this.refreshEditorPanels();
    this.requestPreviewRender();
    this.updateLiveHudDom();
  }

  private refreshEditorPanels(): void {
    const arSel = this.root.querySelector('#cc-top-aspect') as HTMLSelectElement | null;
    if (arSel && arSel.value !== this.project.meta.aspectRatio) {
      arSel.value = this.project.meta.aspectRatio;
    }
    const bgBtn = this.root.querySelector('#cc-bg-cycle');
    if (bgBtn) {
      bgBtn.textContent = `Arka Plan: ${this.project.background.mode}`;
    }
    this.root.querySelectorAll<HTMLButtonElement>('[data-ltab]').forEach((x) => {
      x.classList.toggle('active', x.getAttribute('data-ltab') === this.leftTab);
    });
    this.renderLeftDrawer();
    this.renderInspector();
    this.renderTimeline();
    this.renderMobileDock();
    this.updateTimecodeDom();
  }

  private closeMobileSheet(): void {
    this.mobileSheetOpen = 'none';
    this.syncMobileSheetDom();
  }

  private syncMobileSheetDom(): void {
    this.root.querySelector('.cc-studio-shell')?.classList.toggle('mob-sheet-active', this.mobileSheetOpen !== 'none');
    this.root.querySelector('.cc-left-pane')?.classList.toggle('mob-open', this.mobileSheetOpen === 'drawer');
    this.root.querySelector('.cc-inspector-pane')?.classList.toggle('mob-open', this.mobileSheetOpen === 'inspector');
    const aiPane = this.root.querySelector('.cc-ai-pane');
    if (this.mobileSheetOpen === 'ai') {
      this.aiOpen = true;
      aiPane?.classList.remove('hidden');
      aiPane?.classList.add('mob-open');
    } else {
      aiPane?.classList.remove('mob-open', 'mob-expanded');
    }
    this.renderMobileDock();
  }

  private renderMobileDock(): void {
    const dock = this.root.querySelector('#cc-mobile-dock') as HTMLElement | null;
    if (!dock) return;
    const clip = this.getSelectedClip();

    if (this.mobileDockMode === 'edit') {
      dock.innerHTML = `
        <button type="button" class="cc-mdock-back" id="cc-mob-back"><span>‹</span>Geri</button>
        <button type="button" id="cc-mob-split"><span>✂</span>Böl</button>
        <button type="button" data-mdock-itab="anim" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'anim' ? 'active' : ''}"><span>🎬</span>Anim</button>
        <button type="button" data-mdock-itab="speed" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'speed' ? 'active' : ''}"><span>⚡</span>Hız</button>
        <button type="button" data-mdock-itab="basic" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'basic' ? 'active' : ''}"><span>🎚</span>Dönüşüm</button>
        <button type="button" data-mdock-itab="color" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'color' ? 'active' : ''}"><span>🎨</span>Renk/HSL</button>
        <button type="button" data-mdock-itab="cutout" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'cutout' ? 'active' : ''}"><span>✂</span>Maske</button>
        <button type="button" data-mdock-itab="audio" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'audio' ? 'active' : ''}"><span>🔊</span>Ses/EQ</button>
        ${clip?.type === 'text' ? `<button type="button" data-mdock-itab="text" class="${this.mobileSheetOpen === 'inspector' && this.inspectorTab === 'text' ? 'active' : ''}"><span>T</span>Metin</button>` : ''}
        <button type="button" id="cc-mob-kf"><span>◆</span>Keyframe</button>
        <button type="button" id="cc-mob-freeze"><span>❄</span>Dondur</button>
        <button type="button" id="cc-mob-extract"><span>🔇</span>Ses Ayır</button>
        <button type="button" id="cc-mob-dup"><span>⧉</span>Çoğalt</button>
        <button type="button" id="cc-mob-del" class="danger"><span>🗑</span>Sil</button>
        <button type="button" data-msheet="ai" class="ai-glow ${this.mobileSheetOpen === 'ai' ? 'active' : ''}"><span>✦</span>AI Canlı</button>
      `;

      dock.querySelector('#cc-mob-back')?.addEventListener('click', () => {
        this.mobileDockMode = 'root';
        if (this.mobileSheetOpen === 'inspector') this.mobileSheetOpen = 'none';
        this.syncMobileSheetDom();
      });
      dock.querySelector('#cc-mob-split')?.addEventListener('click', () => this.splitAtPlayhead());
      dock.querySelector('#cc-mob-kf')?.addEventListener('click', () => this.toggleKeyframeSelected('scaleX'));
      dock.querySelector('#cc-mob-freeze')?.addEventListener('click', () => this.toggleFreezeSelected());
      dock.querySelector('#cc-mob-extract')?.addEventListener('click', () => this.extractAudioFromSelected());
      dock.querySelector('#cc-mob-dup')?.addEventListener('click', () => this.duplicateSelectedClip());
      dock.querySelector('#cc-mob-del')?.addEventListener('click', () => this.deleteSelectedClip());
      dock.querySelectorAll<HTMLButtonElement>('[data-mdock-itab]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!this.getSelectedClip() && this.project.clips.length > 0) {
            this.selectedClipId = this.project.clips[0].id;
          }
          if (!this.getSelectedClip()) {
            this.showToast('Düzenlemek için önce bir klip ekleyin');
            return;
          }
          const tab = b.getAttribute('data-mdock-itab') as InspectorTab;
          if (this.mobileSheetOpen === 'inspector' && this.inspectorTab === tab) {
            this.closeMobileSheet();
          } else {
            this.inspectorTab = tab;
            this.mobileSheetOpen = 'inspector';
            this.renderInspector();
            this.syncMobileSheetDom();
          }
        });
      });
    } else {
      dock.innerHTML = `
        <button type="button" data-msheet="drawer" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'media' ? 'active' : ''}"><span>🎞</span>Medya</button>
        <button type="button" id="cc-mob-edit-mode"><span>✂</span>Düzenle</button>
        <button type="button" data-mdock-ltab="audio" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'audio' ? 'active' : ''}"><span>🎵</span>Ses</button>
        <button type="button" data-mdock-ltab="text" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'text' ? 'active' : ''}"><span>T</span>Metin</button>
        <button type="button" data-mdock-ltab="stickers" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'stickers' ? 'active' : ''}"><span>★</span>Sticker</button>
        <button type="button" data-mdock-ltab="effects" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'effects' ? 'active' : ''}"><span>✨</span>Efekt</button>
        <button type="button" data-mdock-ltab="transitions" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'transitions' ? 'active' : ''}"><span>⇄</span>Geçiş</button>
        <button type="button" data-mdock-ltab="filters" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'filters' ? 'active' : ''}"><span>🎨</span>Filtre</button>
        <button type="button" data-mdock-ltab="templates" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'templates' ? 'active' : ''}"><span>⚡</span>Şablon</button>
        <button type="button" data-mdock-ltab="canvas" class="${this.mobileSheetOpen === 'drawer' && this.leftTab === 'canvas' ? 'active' : ''}"><span>🖼</span>Tuval</button>
        <button type="button" data-msheet="ai" class="ai-glow ${this.mobileSheetOpen === 'ai' ? 'active' : ''}"><span>✦</span>AI Canlı</button>
        <button type="button" id="cc-mob-about"><span>ⓘ</span>Hakkında</button>
      `;

      dock.querySelector('#cc-mob-edit-mode')?.addEventListener('click', () => {
        if (!this.getSelectedClip() && this.project.clips.length > 0) {
          const under = this.project.clips.find(
            (c) => this.currentTime >= c.startTime && this.currentTime <= c.startTime + c.duration
          );
          this.selectedClipId = (under || this.project.clips[0]).id;
          this.renderTimeline();
        }
        this.mobileDockMode = 'edit';
        this.renderInspector();
        this.renderMobileDock();
      });
      dock.querySelector('#cc-mob-about')?.addEventListener('click', () => openAboutModal());
      dock.querySelector('[data-msheet="drawer"]')?.addEventListener('click', () => {
        if (this.mobileSheetOpen === 'drawer' && this.leftTab === 'media') {
          this.closeMobileSheet();
        } else {
          this.leftTab = 'media';
          this.mobileSheetOpen = 'drawer';
          this.refreshEditorPanels();
          this.syncMobileSheetDom();
        }
      });
      dock.querySelectorAll<HTMLButtonElement>('[data-mdock-ltab]').forEach((b) => {
        b.addEventListener('click', () => {
          const targetTab = b.getAttribute('data-mdock-ltab') as LeftTab;
          if (this.mobileSheetOpen === 'drawer' && this.leftTab === targetTab) {
            this.closeMobileSheet();
          } else {
            this.leftTab = targetTab;
            this.mobileSheetOpen = 'drawer';
            this.refreshEditorPanels();
            this.syncMobileSheetDom();
          }
        });
      });
    }

    dock.querySelector('[data-msheet="ai"]')?.addEventListener('click', () => {
      this.mobileSheetOpen = this.mobileSheetOpen === 'ai' ? 'none' : 'ai';
      this.syncMobileSheetDom();
    });
  }

  private stopPreviewAudio(): void {
    if (this.previewAudioEl) {
      this.previewAudioEl.pause();
      if (this.previewAudioEl.src.startsWith('blob:')) {
        URL.revokeObjectURL(this.previewAudioEl.src);
      }
      this.previewAudioEl = null;
    }
    this.previewingSfxId = null;
  }

  private previewSfxPreset(id: string): void {
    const wasSame = this.previewingSfxId === id;
    this.stopPreviewAudio();
    if (wasSame) {
      this.renderLeftDrawer();
      return;
    }
    const synth = synthesizePresetWav(id);
    const url = URL.createObjectURL(synth.blob);
    const audio = new Audio(url);
    this.previewAudioEl = audio;
    this.previewingSfxId = id;
    audio.onended = () => {
      URL.revokeObjectURL(url);
      if (this.previewAudioEl === audio) {
        this.previewAudioEl = null;
        this.previewingSfxId = null;
        if (this.leftTab === 'audio') this.renderLeftDrawer();
      }
    };
    void audio.play().catch(() => {
      URL.revokeObjectURL(url);
      this.previewingSfxId = null;
      this.showToast('Ses önizlemesi tarayıcı tarafından engellendi');
    });
    this.renderLeftDrawer();
  }

  private bindEditorTopEvents(): void {
    this.root.querySelector('#cc-back-home')?.addEventListener('click', async () => {
      this.stopPreviewAudio();
      this.playing = false;
      this.compositor.syncPlaybackMedia(this.project, this.currentTime, false);
      await saveProjectToStore(this.project);
      this.recentProjects = await listProjectsFromStore();
      this.screen = 'home';
      this.render();
    });

    const titleInp = this.root.querySelector('#cc-proj-name-inp') as HTMLInputElement;
    titleInp?.addEventListener('change', () => {
      this.project.meta.name = titleInp.value.trim() || 'CutCraft Proje';
      void saveProjectToStore(this.project);
    });

    const arSel = this.root.querySelector('#cc-top-aspect') as HTMLSelectElement;
    arSel?.addEventListener('change', () => {
      this.pushUndo('En/Boy Oranı');
      this.project.meta.aspectRatio = arSel.value as AspectRatio;
      this.requestPreviewRender();
      void saveProjectToStore(this.project);
    });

    this.root.querySelector('#cc-undo-btn')?.addEventListener('click', () => this.undo());
    this.root.querySelector('#cc-redo-btn')?.addEventListener('click', () => this.redo());
    this.root.querySelector('#cc-ed-about')?.addEventListener('click', () => openAboutModal());
    this.root.querySelector('#cc-ed-lang')?.addEventListener('click', () => {
      setActiveLang(getActiveLang() === 'tr' ? 'en' : 'tr');
      this.render();
    });
    this.root.querySelector('#cc-ed-toggle-ai')?.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        this.mobileSheetOpen = this.mobileSheetOpen === 'ai' ? 'none' : 'ai';
        this.syncMobileSheetDom();
        return;
      }
      this.aiOpen = !this.aiOpen;
      const shell = this.root.querySelector('.cc-studio-shell');
      const pane = this.root.querySelector('#cc-ai-pane');
      shell?.classList.toggle('ai-open', this.aiOpen);
      shell?.classList.toggle('ai-closed', !this.aiOpen);
      pane?.classList.toggle('hidden', !this.aiOpen);
    });
    this.root.querySelector('#cc-ed-export')?.addEventListener('click', () => {
      this.playing = false;
      openExportModal(this.project, this.compositor, this.currentTime, (m) => this.showToast(m));
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-ltab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.leftTab = (b.getAttribute('data-ltab') as LeftTab) || 'media';
        this.root.querySelectorAll('[data-ltab]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        this.renderLeftDrawer();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('.cc-left-pane [data-close-sheet]').forEach((b) => {
      b.addEventListener('click', () => this.closeMobileSheet());
    });

    // Transport
    this.root.querySelector('#cc-play-toggle')?.addEventListener('click', () => this.togglePlay());
    this.root.querySelector('#cc-step-back')?.addEventListener('click', () => {
      this.playing = false;
      this.currentTime = Math.max(0, this.currentTime - 1 / 30);
      this.updateTransportBtnDom();
      this.updateTimelinePlayheadDom();
      this.requestPreviewRender();
    });
    this.root.querySelector('#cc-step-fwd')?.addEventListener('click', () => {
      this.playing = false;
      this.currentTime = Math.min(computeProjectDuration(this.project), this.currentTime + 1 / 30);
      this.updateTransportBtnDom();
      this.updateTimelinePlayheadDom();
      this.requestPreviewRender();
    });
    this.root.querySelector('#cc-bg-cycle')?.addEventListener('click', () => {
      const modes: Array<ProjectState['background']['mode']> = ['solid', 'gradient', 'blur', 'pattern'];
      const next = modes[(modes.indexOf(this.project.background.mode) + 1) % modes.length];
      this.project.background.mode = next;
      const btn = this.root.querySelector('#cc-bg-cycle');
      if (btn) btn.textContent = `Arka Plan: ${next}`;
      if (this.leftTab === 'canvas') this.renderLeftDrawer();
      this.requestPreviewRender();
    });
    this.root.querySelector('#cc-fs-btn')?.addEventListener('click', () => {
      const st = this.root.querySelector('#cc-preview-stage');
      if (st && document.fullscreenElement !== st) {
        void st.requestFullscreen?.().catch(() => undefined);
      } else {
        void document.exitFullscreen?.().catch(() => undefined);
      }
    });

    // Timeline Toolbar Actions
    this.root.querySelector('#cc-tl-split')?.addEventListener('click', () => this.splitAtPlayhead());
    this.root.querySelector('#cc-tl-dup')?.addEventListener('click', () => this.duplicateSelectedClip());
    this.root.querySelector('#cc-tl-del')?.addEventListener('click', () => this.deleteSelectedClip());
    this.root.querySelector('#cc-tl-extract')?.addEventListener('click', () => this.extractAudioFromSelected());
    this.root.querySelector('#cc-tl-freeze')?.addEventListener('click', () => this.toggleFreezeSelected());
    this.root.querySelector('#cc-tl-kf')?.addEventListener('click', () => this.toggleKeyframeSelected('scaleX'));
    this.root.querySelector('#cc-tl-marker')?.addEventListener('click', () => {
      this.pushUndo('İşaretçi');
      this.project.markers.push({
        id: uid('mk'),
        time: Math.round(this.currentTime * 100) / 100,
        label: `İşaret ${this.project.markers.length + 1}`,
        color: '#ffbe0b',
      });
      this.renderTimeline();
    });
    this.root.querySelector('#cc-tl-snap')?.addEventListener('click', () => {
      this.project.snapEnabled = !this.project.snapEnabled;
      this.root.querySelector('#cc-tl-snap')?.classList.toggle('active', this.project.snapEnabled);
    });
    const zoomEl = this.root.querySelector('#cc-tl-zoom') as HTMLInputElement;
    zoomEl?.addEventListener('input', () => {
      this.project.zoomPxPerSec = Number(zoomEl.value);
      this.renderTimeline();
    });
    this.root.querySelector('#cc-tl-zin')?.addEventListener('click', () => {
      this.project.zoomPxPerSec = Math.min(240, this.project.zoomPxPerSec + 20);
      zoomEl.value = String(this.project.zoomPxPerSec);
      this.renderTimeline();
    });
    this.root.querySelector('#cc-tl-zout')?.addEventListener('click', () => {
      this.project.zoomPxPerSec = Math.max(25, this.project.zoomPxPerSec - 20);
      zoomEl.value = String(this.project.zoomPxPerSec);
      this.renderTimeline();
    });

    // File import input
    const mInp = this.root.querySelector('#cc-media-file-input') as HTMLInputElement;
    mInp?.addEventListener('change', async () => {
      if (!mInp.files?.length) return;
      await this.handleImportedFiles(Array.from(mInp.files));
      mInp.value = '';
    });
  }

  private async handleImportedFiles(files: Array<File | { name: string; bytes: Uint8Array }>): Promise<void> {
    this.pushUndo('Medya İçe Aktar');
    for (const f of files) {
      const name = f.name.toLowerCase();
      if (name.endsWith('.srt') || name.endsWith('.vtt')) {
        const raw =
          f instanceof File
            ? await f.text()
            : new TextDecoder().decode(f.bytes);
        const cues = parseSrtOrVtt(raw);
        const textTrack = this.project.tracks.find((tr) => tr.type === 'text')!;
        for (const cue of cues) {
          const st = { ...defaultTextStyle(cue.text), ...(TEXT_TEMPLATES[2].style || {}) };
          st.isSubtitle = true;
          const clip = createBaseClip({
            trackId: textTrack.id,
            type: 'text',
            name: cue.text.slice(0, 20),
            startTime: cue.startTime,
            duration: Math.max(0.5, cue.endTime - cue.startTime),
            textStyle: st,
          });
          clip.transform.y = 0.34;
          this.project.clips.push(clip);
        }
        this.showToast(`${cues.length} altyazı eklendi`);
        continue;
      }

      const asset = await importMediaFile(f);
      this.project.assets.push(asset);
      this.appendAssetToTimeline(asset, false);
    }
    this.compositor.syncAssets(this.project.assets);
    this.refreshEditorPanels();
    this.requestPreviewRender();
    void saveProjectToStore(this.project);
  }

  private appendAssetToTimeline(asset: MediaAsset, asOverlay: boolean): void {
    this.pushUndo('Klip Ekle');
    const trackType = asset.kind === 'audio' ? 'audio' : asOverlay ? 'overlay' : 'video';
    const track = this.project.tracks.find((tr) => tr.type === trackType) || this.project.tracks[4];
    const existing = this.project.clips.filter((c) => c.trackId === track.id);
    const endOfTrack = existing.reduce((m, c) => Math.max(m, c.startTime + c.duration), 0);
    const startTime = asOverlay ? this.currentTime : endOfTrack;
    const clip = createBaseClip({
      trackId: track.id,
      assetId: asset.id,
      type: asset.kind === 'audio' ? 'audio' : asset.kind === 'image' ? 'image' : 'video',
      name: asset.name,
      startTime,
      duration: Math.min(12, Math.max(1, asset.duration)),
      sourceDuration: asset.duration,
    });
    if (asOverlay) {
      clip.transform.scaleX = 0.55;
      clip.transform.scaleY = 0.55;
    }
    this.project.clips.push(clip);
    this.selectedClipId = clip.id;
    this.compositor.syncAssets(this.project.assets);
    this.refreshEditorPanels();
    this.requestPreviewRender();
  }

  private renderLeftDrawer(): void {
    const body = this.root.querySelector('#cc-drawer-body');
    if (!body) return;

    const titleEl = this.root.querySelector('#cc-left-sheet-title');
    if (titleEl) {
      const titles: Record<LeftTab, string> = {
        media: 'Medya & Stok Kitaplığı',
        templates: 'Hazır Şablonlar',
        audio: 'Ses, Müzik & SFX',
        text: 'Metin & Altyazı',
        stickers: 'Çıkartmalar & VFX',
        effects: 'Video Efektleri',
        transitions: 'Geçiş Efektleri',
        filters: 'Filtreler & LUT',
        canvas: 'Tuval & Arka Plan',
      };
      titleEl.textContent = titles[this.leftTab];
    }

    if (this.leftTab === 'media') {
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <div class="cc-drawer-head">
            <h3>Medya Kitaplığı</h3>
            <button type="button" class="cc-btn cc-btn-primary cc-btn-sm" id="cc-import-btn">+ İçe Aktar</button>
          </div>
          <p class="cc-hint-sm">Video, Fotoğraf, Ses veya .SRT sürükleyin ya da ekleyin.</p>
          <div class="cc-asset-grid">
            ${this.project.assets
              .map(
                (a) => `
              <div class="cc-asset-card">
                <div class="cc-asset-thumb" style="${a.thumbnails[0] ? `background-image:url('${a.thumbnails[0]}')` : ''}">
                  <span class="cc-asset-kind">${a.kind.toUpperCase()}</span>
                  <span class="cc-asset-dur">${a.duration.toFixed(1)}s</span>
                </div>
                <div class="cc-asset-name" title="${esc(a.name)}">${esc(a.name)}</div>
                <div class="cc-asset-btns">
                  <button type="button" class="cc-mini-btn cyan" data-add-main="${a.id}">+ Ekle</button>
                  ${a.kind !== 'audio' ? `<button type="button" class="cc-mini-btn" data-add-pip="${a.id}">PIP</button>` : ''}
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <h4 class="cc-subhead">Stok Sahneler & Video Arka Planları (${STOCK_PRESETS.length})</h4>
          <div class="cc-stock-grid">
            ${STOCK_PRESETS.map(
              (sp) => `
              <div class="cc-stock-card">
                <div class="cc-stock-thumb" style="background:${(sp as { previewGradient?: string }).previewGradient || 'linear-gradient(135deg,#0f172a,#00e5ff)'}">
                  <span>${esc(sp.nameTr)}</span>
                </div>
                <div class="cc-asset-btns">
                  <button type="button" class="cc-mini-btn cyan" data-stock-main="${sp.id}">+ Ana</button>
                  <button type="button" class="cc-mini-btn" data-stock-pip="${sp.id}">PIP</button>
                </div>
              </div>
            `
            ).join('')}
          </div>
        </div>
      `;
      body.querySelector('#cc-import-btn')?.addEventListener('click', () => {
        (this.root.querySelector('#cc-media-file-input') as HTMLInputElement)?.click();
      });
      body.querySelectorAll<HTMLButtonElement>('[data-add-main]').forEach((b) => {
        b.addEventListener('click', () => {
          const a = this.project.assets.find((x) => x.id === b.getAttribute('data-add-main'));
          if (a) this.appendAssetToTimeline(a, false);
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-add-pip]').forEach((b) => {
        b.addEventListener('click', () => {
          const a = this.project.assets.find((x) => x.id === b.getAttribute('data-add-pip'));
          if (a) this.appendAssetToTimeline(a, true);
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-stock-main]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-stock-main')!;
          const asset = createStockMediaAsset(id);
          this.project.assets.push(asset);
          this.appendAssetToTimeline(asset, false);
          this.showToast(`Stok sahne eklendi: ${asset.name}`);
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-stock-pip]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-stock-pip')!;
          const asset = createStockMediaAsset(id);
          this.project.assets.push(asset);
          this.appendAssetToTimeline(asset, true);
          this.showToast(`Stok PIP eklendi: ${asset.name}`);
        });
      });
      return;
    }

    if (this.leftTab === 'templates') {
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <h3>Hazır Video Şablonları (${VIDEO_TEMPLATES.length})</h3>
          <p class="cc-hint-sm">Tek dokunuşla animasyonlu, efektli ve altyazılı kurgu uygula.</p>
          <div class="cc-drawer-tpl-list">
            ${VIDEO_TEMPLATES.map(
              (tp) => `
              <button type="button" class="cc-drawer-tpl-card" data-use-tpl="${tp.id}">
                <div class="cc-drawer-tpl-swatch" style="background:${tp.gradient}">
                  <span>${tp.aspectRatio}</span>
                  <em>${tp.durationLabel}</em>
                </div>
                <div class="cc-drawer-tpl-meta">
                  <strong>${esc(tp.nameTr)}</strong>
                  <small>${esc(tp.descTr)}</small>
                </div>
              </button>
            `
            ).join('')}
          </div>
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-use-tpl]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-use-tpl')!;
          this.openProjectInEditor(buildTemplateProject(id));
          this.showToast('Şablon uygulandı!');
        });
      });
      return;
    }

    if (this.leftTab === 'audio') {
      const aCats = [
        ['all', 'Tümü'],
        ['trans', 'Geçiş'],
        ['gaming', 'Oyun'],
        ['vlog', 'Vlog'],
        ['cinema', 'Sinema'],
        ['music', 'Müzik'],
      ];
      const filteredAudio =
        this.activeAudioCat === 'all'
          ? BUILTIN_AUDIO_PRESETS
          : BUILTIN_AUDIO_PRESETS.filter((s) => s.category === this.activeAudioCat);
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <h3>Ses, Müzik & Seslendirme</h3>
          <div class="cc-btn-stack">
            <button type="button" class="cc-btn ${this.voiceRecording ? 'cc-btn-danger' : 'cc-btn-primary'} cc-btn-sm" id="cc-voice-rec">
              ${this.voiceRecording ? '⏹ Kaydı Durdur ve Ekle' : '🎙 Mikrofonla Ses Kaydet'}
            </button>
            <button type="button" class="cc-btn cc-btn-secondary cc-btn-sm" id="cc-beat-detect">🥁 Ritim (Beat) Noktalarını Bul</button>
            <div class="cc-inline-btns">
              <button type="button" class="cc-mini-btn" id="cc-silence-scan">🔍 Sessizlik Bul</button>
              <button type="button" class="cc-mini-btn cyan" id="cc-silence-cut">✂ Sessizlikleri Kes</button>
            </div>
          </div>
          <h4 class="cc-subhead">SFX & Müzik Kitaplığı (${BUILTIN_AUDIO_PRESETS.length})</h4>
          <div class="cc-pill-tabs">
            ${aCats.map(([id, lbl]) => `<button type="button" class="cc-pill-tab ${this.activeAudioCat === id ? 'active' : ''}" data-acat="${id}">${lbl}</button>`).join('')}
          </div>
          <div class="cc-list-stack">
            ${filteredAudio
              .map(
                (s) => `
              <div class="cc-list-row">
                <div>
                  <strong>${esc(s.nameTr)}</strong>
                  <small>${s.category.toUpperCase()} · ${s.duration}s</small>
                </div>
                <div class="cc-sfx-actions">
                  <button type="button" class="cc-mini-btn ${this.previewingSfxId === s.id ? 'cyan' : ''}" data-sfx-play="${s.id}" title="Dinle">${this.previewingSfxId === s.id ? '⏹' : '▶'}</button>
                  <button type="button" class="cc-mini-btn cyan" data-sfx="${s.id}">+ Ekle</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-acat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeAudioCat = b.getAttribute('data-acat') || 'all';
          this.renderLeftDrawer();
        });
      });
      body.querySelector('#cc-voice-rec')?.addEventListener('click', () => void this.toggleVoiceRecorder());
      body.querySelector('#cc-beat-detect')?.addEventListener('click', () => {
        const aAsset = this.project.assets.find((a) => a.kind === 'audio' && a.waveform.length > 0);
        if (!aAsset) {
          this.showToast('Önce bir ses dosyası ekleyin');
          return;
        }
        const beats = detectBeatsFromWaveform(aAsset.waveform, aAsset.duration, 0.65);
        this.pushUndo('Beat Algılama');
        this.project.markers = this.project.markers.filter((m) => !m.isBeat);
        beats.slice(0, 24).forEach((bt, idx) =>
          this.project.markers.push({ id: uid('mk'), time: bt, label: `B${idx + 1}`, color: '#00e5ff', isBeat: true })
        );
        this.renderTimeline();
        this.showToast(`${Math.min(24, beats.length)} ritim noktası işaretlendi`);
      });
      body.querySelector('#cc-silence-scan')?.addEventListener('click', () => {
        const aAsset = this.project.assets.find((a) => a.kind === 'audio' && a.waveform.length > 0);
        if (!aAsset) return this.showToast('Ses klibi yok');
        const ranges = detectSilentRanges(aAsset.waveform, aAsset.duration);
        this.showToast(`${ranges.length} sessiz aralık bulundu`);
      });
      body.querySelector('#cc-silence-cut')?.addEventListener('click', () => this.cutSilenceOnAudioClip());
      body.querySelectorAll<HTMLButtonElement>('[data-sfx-play]').forEach((b) => {
        b.addEventListener('click', () => this.previewSfxPreset(b.getAttribute('data-sfx-play')!));
      });
      body.querySelectorAll<HTMLButtonElement>('[data-sfx]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-sfx')!;
          const def = BUILTIN_AUDIO_PRESETS.find((x) => x.id === id)!;
          const synth = synthesizePresetWav(id);
          const asset: MediaAsset = {
            id: uid('asset'),
            name: def.nameTr,
            kind: 'audio',
            mime: 'audio/wav',
            duration: synth.duration,
            width: 0,
            height: 0,
            sizeBytes: synth.blob.size,
            objectUrl: URL.createObjectURL(synth.blob),
            thumbnails: [],
            waveform: synth.waveform,
            blobData: synth.blob,
          };
          this.project.assets.push(asset);
          this.appendAssetToTimeline(asset, true);
        });
      });
      return;
    }

    if (this.leftTab === 'text') {
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <h3>Metin & Altyazı</h3>
          <div class="cc-btn-stack">
            <button type="button" class="cc-btn cc-btn-primary cc-btn-sm" id="cc-add-text-def">+ Varsayılan Metin Ekle</button>
            <textarea id="cc-autocap-script" rows="3" placeholder="Her satır bir karaoke altyazı olur...">${esc(this.autoCaptionDraft)}</textarea>
            <div class="cc-inline-btns">
              <button type="button" class="cc-mini-btn cyan" id="cc-auto-captions">💬 Karaoke Üret</button>
              <button type="button" class="cc-mini-btn" id="cc-export-srt">⬇ .SRT İndir</button>
            </div>
          </div>
          <h4 class="cc-subhead">Metin Şablonları (${TEXT_TEMPLATES.length})</h4>
          <div class="cc-tpl-grid">
            ${TEXT_TEMPLATES.map(
              (tp) => `
              <button type="button" class="cc-tpl-card" style="background:${tp.previewBg}" data-txttpl="${tp.id}">
                <strong style="color:${tp.style.color || '#fff'}">Aa</strong>
                <span>${esc(tp.nameTr)}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>
      `;
      body.querySelector('#cc-add-text-def')?.addEventListener('click', () => this.addTextFromTemplate('viral_bold'));
      const capBox = body.querySelector('#cc-autocap-script') as HTMLTextAreaElement | null;
      capBox?.addEventListener('input', () => {
        this.autoCaptionDraft = capBox.value;
      });
      body.querySelector('#cc-auto-captions')?.addEventListener('click', () => {
        const lines = this.autoCaptionDraft
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) return this.showToast('En az bir satır altyazı metni yazın');
        this.pushUndo('Otomatik Altyazı');
        const trk = this.project.tracks.find((tr) => tr.type === 'text')!;
        lines.forEach((line, i) => {
          const st = { ...defaultTextStyle(line), ...(TEXT_TEMPLATES.find((x) => x.id === 'karaoke_live')?.style || {}) };
          st.karaokeMode = true;
          st.karaokeWords = buildKaraokeWords(line, 2.2);
          const c = createBaseClip({
            trackId: trk.id,
            type: 'text',
            name: line.slice(0, 18),
            startTime: this.currentTime + i * 2.3,
            duration: 2.2,
            textStyle: st,
          });
          c.transform.y = 0.34;
          this.project.clips.push(c);
        });
        this.refreshEditorPanels();
        this.requestPreviewRender();
        this.showToast(`${lines.length} karaoke altyazı eklendi`);
      });
      body.querySelector('#cc-export-srt')?.addEventListener('click', () => {
        const srt = exportClipsToSrt(this.project.clips);
        if (!srt.trim()) return this.showToast('Dışa aktarılacak metin klibi yok');
        const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.project.meta.name.replace(/[^\w-]+/g, '_')}.srt`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        this.showToast('.SRT altyazı indirildi!');
      });
      body.querySelectorAll<HTMLButtonElement>('[data-txttpl]').forEach((b) => {
        b.addEventListener('click', () => this.addTextFromTemplate(b.getAttribute('data-txttpl')!));
      });
      return;
    }

    if (this.leftTab === 'stickers') {
      const sCats = [
        ['all', 'Tümü'],
        ['social', 'Sosyal'],
        ['gaming', 'Oyun'],
        ['emoji', 'Emoji'],
        ['shapes', 'Şekiller'],
        ['vfx', 'VFX'],
      ];
      const filteredStickers =
        this.activeStickerCat === 'all' ? STICKERS : STICKERS.filter((s) => s.category === this.activeStickerCat);
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <h3>Çıkartmalar (${STICKERS.length})</h3>
          <div class="cc-pill-tabs">
            ${sCats.map(([id, lbl]) => `<button type="button" class="cc-pill-tab ${this.activeStickerCat === id ? 'active' : ''}" data-scat="${id}">${lbl}</button>`).join('')}
          </div>
          <div class="cc-sticker-grid">
            ${filteredStickers
              .map(
                (s) => `
              <button type="button" class="cc-sticker-card" data-stk="${s.id}" title="${esc(s.nameTr)}">
                <img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}" alt="${esc(s.nameTr)}" />
                <span>${esc(s.nameTr)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-scat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeStickerCat = b.getAttribute('data-scat') || 'all';
          this.renderLeftDrawer();
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-stk]').forEach((b) => {
        b.addEventListener('click', () => {
          this.pushUndo('Çıkartma Ekle');
          const id = b.getAttribute('data-stk')!;
          const def = STICKERS.find((s) => s.id === id)!;
          const trk = this.project.tracks.find((tr) => tr.type === 'sticker')!;
          const clip = createBaseClip({
            trackId: trk.id,
            type: 'sticker',
            name: def.nameTr,
            startTime: this.currentTime,
            duration: 3.0,
            stickerId: id,
          });
          this.project.clips.push(clip);
          this.selectedClipId = clip.id;
          this.refreshEditorPanels();
          this.requestPreviewRender();
        });
      });
      return;
    }

    if (this.leftTab === 'effects') {
      const cats = [
        ['all', 'Tümü'],
        ['trending', 'Trend'],
        ['opening', 'Açılış'],
        ['glitch', 'Glitch'],
        ['lens', 'Lens'],
        ['retro', 'Retro'],
        ['party', 'Parti'],
        ['nature', 'Doğa'],
        ['cinema', 'Sinema'],
      ];
      const filtered =
        this.activeEffectCat === 'all' ? VIDEO_EFFECTS : VIDEO_EFFECTS.filter((e) => e.category === this.activeEffectCat);
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <div class="cc-drawer-head">
            <h3>Video Efektleri (${VIDEO_EFFECTS.length})</h3>
            <button type="button" class="cc-mini-btn" id="cc-add-adj-fx">+ Ayar Katmanı</button>
          </div>
          <div class="cc-pill-tabs">
            ${cats.map(([id, lbl]) => `<button type="button" class="cc-pill-tab ${this.activeEffectCat === id ? 'active' : ''}" data-fxcat="${id}">${lbl}</button>`).join('')}
          </div>
          <div class="cc-fx-grid">
            ${filtered
              .map(
                (fx) => `
              <button type="button" class="cc-fx-card" data-fxid="${fx.id}">
                <span class="cc-fx-dot" style="background:${fx.badgeColor}"></span>
                <strong>${esc(fx.nameTr)}</strong>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      body.querySelector('#cc-add-adj-fx')?.addEventListener('click', () => this.createAdjustmentLayer());
      body.querySelectorAll<HTMLButtonElement>('[data-fxcat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeEffectCat = b.getAttribute('data-fxcat') || 'all';
          this.renderLeftDrawer();
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-fxid]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-fxid')!;
          const def = VIDEO_EFFECTS.find((e) => e.id === id)!;
          this.pushUndo(`Efekt: ${def.nameTr}`);
          const sel = this.getSelectedClip();
          if (sel && (sel.type === 'video' || sel.type === 'image' || sel.type === 'adjustment')) {
            sel.effects.push({
              uid: uid('fx'),
              effectId: def.id,
              name: def.nameTr,
              intensity: 75,
              speed: 55,
              color: def.defaultColor,
            });
          } else {
            const trk = this.project.tracks.find((tr) => tr.type === 'effect')!;
            const c = createBaseClip({
              trackId: trk.id,
              type: 'effect',
              name: def.nameTr,
              startTime: this.currentTime,
              duration: 3.0,
              effects: [
                {
                  uid: uid('fx'),
                  effectId: def.id,
                  name: def.nameTr,
                  intensity: 75,
                  speed: 55,
                  color: def.defaultColor,
                },
              ],
            });
            this.project.clips.push(c);
            this.selectedClipId = c.id;
          }
          this.refreshEditorPanels();
          this.requestPreviewRender();
          this.showToast(`Efekt uygulandı: ${def.nameTr}`);
        });
      });
      return;
    }

    if (this.leftTab === 'transitions') {
      const tCats = [
        ['all', 'Tümü'],
        ['basic', 'Temel'],
        ['camera', 'Kamera'],
        ['glitch', 'Glitch'],
        ['light', 'Işık'],
        ['mask', 'Maske'],
      ];
      const filteredTr =
        this.activeTransitionCat === 'all' ? TRANSITIONS : TRANSITIONS.filter((tr) => tr.category === this.activeTransitionCat);
      const targetClip =
        this.project.clips.find((c) => c.id === this.pendingTransitionClipId) ||
        this.getSelectedClip() ||
        this.project.clips.find((c) => c.type === 'video' || c.type === 'image');
      const curDur = targetClip?.transitionOut?.duration ?? 0.6;
      const curId = targetClip?.transitionOut?.id || '';

      body.innerHTML = `
        <div class="cc-drawer-sec">
          <h3>Geçiş Efektleri (${TRANSITIONS.length})</h3>
          <p class="cc-hint-sm">${targetClip ? `Hedef klip: <strong>${esc(targetClip.name)}</strong>` : 'Önce iki video klibi ekleyin veya klip seçin.'}</p>
          <div class="cc-slider-row">
            <span>Geçiş Süresi</span>
            <input type="range" id="cc-tr-dur" min="0.2" max="2.0" step="0.1" value="${curDur}" />
            <strong>${curDur.toFixed(1)}s</strong>
          </div>
          <div class="cc-pill-tabs">
            ${tCats.map(([id, lbl]) => `<button type="button" class="cc-pill-tab ${this.activeTransitionCat === id ? 'active' : ''}" data-trcat="${id}">${lbl}</button>`).join('')}
          </div>
          <div class="cc-fx-grid">
            ${filteredTr
              .map(
                (tr) => `
              <button type="button" class="cc-fx-card ${curId === tr.id ? 'active' : ''}" data-trid="${tr.id}">
                <span class="cc-fx-dot" style="background:#00e5ff"></span>
                <strong>${esc(tr.nameTr)}</strong>
              </button>
            `
              )
              .join('')}
          </div>
          <button type="button" class="cc-btn cc-btn-secondary cc-btn-sm cc-full-btn" id="cc-apply-all-trans">Tüm Kesimlere Uygula</button>
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-trcat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeTransitionCat = b.getAttribute('data-trcat') || 'all';
          this.renderLeftDrawer();
        });
      });
      const durInp = body.querySelector('#cc-tr-dur') as HTMLInputElement | null;
      durInp?.addEventListener('input', () => {
        const val = Number(durInp.value);
        const strong = durInp.parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${val.toFixed(1)}s`;
        if (targetClip?.transitionOut) {
          targetClip.transitionOut.duration = val;
          this.requestPreviewRender();
        }
      });
      body.querySelectorAll<HTMLButtonElement>('[data-trid]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!targetClip) return this.showToast('Önce bir video klibi seçin');
          const id = b.getAttribute('data-trid')!;
          const dur = Number(durInp?.value || 0.6);
          this.pushUndo('Geçiş Ekle');
          targetClip.transitionOut = { id, duration: dur };
          this.pendingTransitionClipId = targetClip.id;
          this.refreshEditorPanels();
          this.requestPreviewRender();
          this.showToast(`Geçiş uygulandı: ${TRANSITIONS.find((x) => x.id === id)?.nameTr || id}`);
        });
      });
      body.querySelector('#cc-apply-all-trans')?.addEventListener('click', () => {
        const mainClips = this.project.clips
          .filter((c) => c.type === 'video' || c.type === 'image')
          .sort((a, b) => a.startTime - b.startTime);
        if (mainClips.length < 2) return this.showToast('En az 2 ana klip gerekir');
        const trId = curId || TRANSITIONS[0].id;
        const dur = Number(durInp?.value || 0.6);
        this.pushUndo('Tüm Kesimlere Geçiş');
        mainClips.slice(0, -1).forEach((mc) => {
          mc.transitionOut = { id: trId, duration: dur };
        });
        this.refreshEditorPanels();
        this.requestPreviewRender();
        this.showToast(`${mainClips.length - 1} kesime geçiş uygulandı`);
      });
      return;
    }

    if (this.leftTab === 'filters') {
      const fCats = [
        ['all', 'Tümü'],
        ['life', 'Yaşam'],
        ['cinema', 'Sinema'],
        ['food', 'Yemek'],
        ['retro', 'Retro'],
        ['bw', 'S&B'],
        ['nature', 'Doğa'],
      ];
      const filteredFlt =
        this.activeFilterCat === 'all' ? FILTER_PRESETS : FILTER_PRESETS.filter((f) => f.category === this.activeFilterCat);
      const selFlt = this.getSelectedClip() || this.project.clips.find((c) => c.type === 'video' || c.type === 'image');
      body.innerHTML = `
        <div class="cc-drawer-sec">
          <div class="cc-drawer-head">
            <h3>Renk Filtreleri & LUT (${FILTER_PRESETS.length})</h3>
            <button type="button" class="cc-mini-btn" id="cc-add-adj-layer">+ Ayar Katmanı</button>
          </div>
          <div class="cc-slider-row">
            <span>Yoğunluk</span>
            <input type="range" id="cc-drawer-flt-int" min="0" max="100" value="${selFlt?.filter.intensity ?? 88}" />
            <strong>${selFlt?.filter.intensity ?? 88}%</strong>
          </div>
          <div class="cc-pill-tabs">
            ${fCats.map(([id, lbl]) => `<button type="button" class="cc-pill-tab ${this.activeFilterCat === id ? 'active' : ''}" data-fltcat="${id}">${lbl}</button>`).join('')}
          </div>
          <div class="cc-filter-grid">
            ${filteredFlt
              .map(
                (f) => `
              <button type="button" class="cc-filter-card ${selFlt?.filter.id === f.id ? 'active' : ''}" data-fltid="${f.id}">
                <div class="cc-filter-swatch" style="background:${f.swatch}"></div>
                <span>${esc(f.nameTr)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      body.querySelector('#cc-add-adj-layer')?.addEventListener('click', () => this.createAdjustmentLayer());
      body.querySelector('#cc-drawer-flt-int')?.addEventListener('input', (e) => {
        const val = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${val}%`;
        if (selFlt) {
          selFlt.filter.intensity = val;
          this.requestPreviewRender();
        }
      });
      body.querySelectorAll<HTMLButtonElement>('[data-fltcat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.activeFilterCat = b.getAttribute('data-fltcat') || 'all';
          this.renderLeftDrawer();
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-fltid]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!selFlt) return this.showToast('Filtre için klip veya Ayar Katmanı seçin');
          const id = b.getAttribute('data-fltid')!;
          const intEl = body.querySelector('#cc-drawer-flt-int') as HTMLInputElement | null;
          this.pushUndo('Filtre Uygula');
          selFlt.filter = { id, intensity: Number(intEl?.value ?? 88) };
          this.refreshEditorPanels();
          this.requestPreviewRender();
        });
      });
      return;
    }

    // Canvas & Background tab
    const bg = this.project.background;
    const patterns: Array<[NonNullable<CanvasBackground['patternId']>, string]> = [
      ['dots', 'Noktalar'],
      ['grid', 'Izgara'],
      ['stripes', 'Çizgiler'],
      ['neon', 'Neon Aura'],
      ['vignette', 'Vinyet'],
      ['film', 'Film Kare'],
    ];
    body.innerHTML = `
      <div class="cc-drawer-sec">
        <h3>Tuval, Oran & Arka Plan</h3>
        <h4 class="cc-subhead">En / Boy Formatı</h4>
        <div class="cc-canvas-ar-grid">
          ${(['16:9', '9:16', '1:1', '4:5', '4:3', '21:9'] as AspectRatio[])
            .map(
              (ar) => `<button type="button" class="cc-mini-btn ${this.project.meta.aspectRatio === ar ? 'cyan' : ''}" data-car="${ar}">${ar}</button>`
            )
            .join('')}
        </div>

        <h4 class="cc-subhead">Arka Plan Modu</h4>
        <div class="cc-canvas-ar-grid">
          ${(
            [
              ['solid', 'Düz Renk'],
              ['gradient', 'Gradyan'],
              ['blur', 'Bulanık (Blur)'],
              ['pattern', 'Desen'],
            ] as Array<[CanvasBackground['mode'], string]>
          )
            .map(
              ([m, lbl]) => `<button type="button" class="cc-mini-btn ${bg.mode === m ? 'cyan' : ''}" data-bgmode="${m}">${lbl}</button>`
            )
            .join('')}
        </div>

        <div class="cc-color-pickers">
          <label>Renk 1 <input type="color" id="cc-cbg-c1" value="${bg.color1}" /></label>
          <label>Renk 2 <input type="color" id="cc-cbg-c2" value="${bg.color2}" /></label>
        </div>

        ${
          bg.mode === 'blur'
            ? `
          <div class="cc-slider-row">
            <span>Bulanıklık</span>
            <input type="range" id="cc-cbg-blur" min="4" max="48" value="${bg.blurAmount}" />
            <strong>${bg.blurAmount}px</strong>
          </div>
        `
            : ''
        }

        <h4 class="cc-subhead">Arka Plan Deseni</h4>
        <div class="cc-canvas-ar-grid">
          ${patterns
            .map(
              ([pid, lbl]) => `<button type="button" class="cc-mini-btn ${bg.patternId === pid ? 'cyan' : ''}" data-bgpat="${pid}">${lbl}</button>`
            )
            .join('')}
        </div>
      </div>
    `;
    body.querySelectorAll<HTMLButtonElement>('[data-car]').forEach((b) => {
      b.addEventListener('click', () => {
        this.pushUndo('Format');
        this.project.meta.aspectRatio = b.getAttribute('data-car') as AspectRatio;
        this.refreshEditorPanels();
        this.requestPreviewRender();
      });
    });
    body.querySelectorAll<HTMLButtonElement>('[data-bgmode]').forEach((b) => {
      b.addEventListener('click', () => {
        this.pushUndo('Arka Plan Modu');
        this.project.background.mode = b.getAttribute('data-bgmode') as CanvasBackground['mode'];
        this.refreshEditorPanels();
        this.requestPreviewRender();
      });
    });
    body.querySelector('#cc-cbg-c1')?.addEventListener('input', (e) => {
      this.project.background.color1 = (e.target as HTMLInputElement).value;
      this.requestPreviewRender();
    });
    body.querySelector('#cc-cbg-c2')?.addEventListener('input', (e) => {
      this.project.background.color2 = (e.target as HTMLInputElement).value;
      this.requestPreviewRender();
    });
    body.querySelector('#cc-cbg-blur')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      this.project.background.blurAmount = val;
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${val}px`;
      this.requestPreviewRender();
    });
    body.querySelectorAll<HTMLButtonElement>('[data-bgpat]').forEach((b) => {
      b.addEventListener('click', () => {
        this.pushUndo('Arka Plan Deseni');
        this.project.background.mode = 'pattern';
        this.project.background.patternId = b.getAttribute('data-bgpat') as CanvasBackground['patternId'];
        this.refreshEditorPanels();
        this.requestPreviewRender();
      });
    });
  }

  private createAdjustmentLayer(): void {
    const trk = this.project.tracks.find((tr) => tr.type === 'effect') || this.project.tracks[this.project.tracks.length - 1];
    if (!trk) return;
    this.pushUndo('Ayar Katmanı');
    const c = createBaseClip({
      trackId: trk.id,
      type: 'adjustment',
      name: 'Ayar Katmanı',
      startTime: this.currentTime,
      duration: 4.0,
    });
    this.project.clips.push(c);
    this.selectedClipId = c.id;
    this.inspectorTab = 'color';
    this.refreshEditorPanels();
    this.requestPreviewRender();
    this.showToast('Ayar Katmanı eklendi — Renk/Filtre uygulayın');
  }

  private cutSilenceOnAudioClip(): void {
    const sel = this.getSelectedClip();
    const audioClip =
      (sel && sel.type === 'audio' ? sel : null) ||
      this.project.clips.find((c) => c.type === 'audio' && c.assetId);
    if (!audioClip || !audioClip.assetId) {
      return this.showToast('Kesmek için zaman çizgisinde bir ses klibi olmalı');
    }
    const asset = this.project.assets.find((a) => a.id === audioClip.assetId);
    if (!asset || !asset.waveform.length) {
      return this.showToast('Ses dalga formu analiz edilemedi');
    }
    const ranges = detectSilentRanges(asset.waveform, asset.duration);
    if (ranges.length === 0) {
      return this.showToast('Klibinizde kesilecek sessiz aralık bulunamadı');
    }
    this.pushUndo('Sessizlikleri Kes');
    const srcEnd = audioClip.sourceStart + audioClip.duration * audioClip.speed;
    const keptSegments: Array<{ s: number; e: number }> = [];
    let cursor = audioClip.sourceStart;
    for (const r of ranges) {
      if (r.end <= audioClip.sourceStart || r.start >= srcEnd) continue;
      if (r.start > cursor + 0.15) {
        keptSegments.push({ s: cursor, e: Math.min(r.start, srcEnd) });
      }
      cursor = Math.max(cursor, r.end);
    }
    if (srcEnd > cursor + 0.15) {
      keptSegments.push({ s: cursor, e: srcEnd });
    }
    if (keptSegments.length === 0) {
      return this.showToast('Ses klibinin tamamı sessiz göründüğü için korunamadı');
    }
    this.project.clips = this.project.clips.filter((c) => c.id !== audioClip.id);
    let placeAt = audioClip.startTime;
    let lastId = '';
    for (const seg of keptSegments) {
      const segDur = Math.max(0.25, (seg.e - seg.s) / audioClip.speed);
      const clone: Clip = JSON.parse(JSON.stringify(audioClip)) as Clip;
      clone.id = uid('clip');
      clone.startTime = Math.round(placeAt * 100) / 100;
      clone.duration = Math.round(segDur * 100) / 100;
      clone.sourceStart = seg.s;
      this.project.clips.push(clone);
      placeAt += segDur;
      lastId = clone.id;
    }
    if (lastId) this.selectedClipId = lastId;
    this.refreshEditorPanels();
    this.requestPreviewRender();
    this.showToast(`${ranges.length} sessizlik kesildi, ${keptSegments.length} bölüm birleştirildi`);
  }

  private addTextFromTemplate(tplId: string): void {
    this.pushUndo('Metin Ekle');
    const tpl = TEXT_TEMPLATES.find((x) => x.id === tplId) || TEXT_TEMPLATES[0];
    const trk = this.project.tracks.find((tr) => tr.type === 'text')!;
    const text = 'Yeni Başlık';
    const st = { ...defaultTextStyle(text), ...(tpl.style || {}), templateId: tpl.id };
    if (st.karaokeMode) st.karaokeWords = buildKaraokeWords(text, 3.0);
    const clip = createBaseClip({
      trackId: trk.id,
      type: 'text',
      name: tpl.nameTr,
      startTime: this.currentTime,
      duration: 3.0,
      animationIn: { id: 'pop_up', duration: 0.45 },
      animationOut: { id: 'fade_out', duration: 0.35 },
      textStyle: st,
    });
    this.project.clips.push(clip);
    this.selectedClipId = clip.id;
    this.inspectorTab = 'text';
    this.refreshEditorPanels();
    this.requestPreviewRender();
  }

  private renderInspector(): void {
    const pane = this.root.querySelector('#cc-inspector-pane');
    if (!pane) return;
    const clip = this.getSelectedClip();

    if (!clip) {
      pane.innerHTML = `
        <div class="cc-sheet-head cc-sheet-mob-only">
          <span class="cc-sheet-grip"></span>
          <strong>Klip Özellikleri</strong>
          <button type="button" class="cc-sheet-close-btn" data-close-sheet title="Kapat">✓</button>
        </div>
        <div class="cc-insp-empty">
          <p>Özelliklerini düzenlemek için zaman çizgisinden bir klip seçin.</p>
          <small>Proje Oranı: ${this.project.meta.aspectRatio} · ${this.project.clips.length} Klip</small>
        </div>
      `;
      pane.querySelector('[data-close-sheet]')?.addEventListener('click', () => this.closeMobileSheet());
      return;
    }

    const tabs: Array<[InspectorTab, string]> = [
      ['basic', 'Temel'],
      ['anim', 'Animasyon'],
      ...(clip.type === 'text' ? ([['text', 'Metin']] as Array<[InspectorTab, string]>) : []),
      ['cutout', 'Kesme/Maske'],
      ['speed', 'Hız'],
      ['color', 'Renk/HSL'],
      ['audio', 'Ses/EQ'],
    ];
    if (!tabs.some(([id]) => id === this.inspectorTab)) this.inspectorTab = 'basic';

    const localT = Math.max(0, Math.min(clip.duration, this.currentTime - clip.startTime));
    const kfBtn = (prop: KeyframeableProp) => {
      const has = (clip.keyframes[prop] || []).some((k) => Math.abs(k.time - localT) < 0.08);
      return `<button type="button" class="cc-kf-btn ${has ? 'active' : ''}" data-kf="${prop}" title="Keyframe Ekle/Sil">◆</button>`;
    };

    let bodyHtml = '';

    if (this.inspectorTab === 'basic') {
      const crop = clip.transform.crop || { top: 0, right: 0, bottom: 0, left: 0 };
      bodyHtml = `
        <div class="cc-insp-sec">
          <h4>Dönüşüm & Konum</h4>
          <div class="cc-slider-row">
            <span>Konum X ${kfBtn('x')}</span>
            <input type="range" min="-1" max="1" step="0.01" value="${clip.transform.x}" data-tr="x" />
            <strong>${Math.round(clip.transform.x * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Konum Y ${kfBtn('y')}</span>
            <input type="range" min="-1" max="1" step="0.01" value="${clip.transform.y}" data-tr="y" />
            <strong>${Math.round(clip.transform.y * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Ölçek ${kfBtn('scaleX')}</span>
            <input type="range" min="0.1" max="3" step="0.02" value="${clip.transform.scaleX}" data-tr="scale" />
            <strong>${Math.round(clip.transform.scaleX * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Döndür ${kfBtn('rotation')}</span>
            <input type="range" min="-180" max="180" step="1" value="${clip.transform.rotation}" data-tr="rotation" />
            <strong>${Math.round(clip.transform.rotation)}°</strong>
          </div>
          <div class="cc-slider-row">
            <span>Opaklık ${kfBtn('opacity')}</span>
            <input type="range" min="0" max="1" step="0.02" value="${clip.transform.opacity}" data-tr="opacity" />
            <strong>${Math.round(clip.transform.opacity * 100)}%</strong>
          </div>

          <div class="cc-inline-btns">
            <button type="button" class="cc-mini-btn" id="cc-flip-h">⇄ Yatay</button>
            <button type="button" class="cc-mini-btn" id="cc-flip-v">⇅ Dikey</button>
            <button type="button" class="cc-mini-btn" id="cc-rot-90">↻ 90°</button>
            <button type="button" class="cc-mini-btn" id="cc-reset-tr">Sıfırla</button>
          </div>

          <h4>Kırp (Crop)</h4>
          <div class="cc-crop-presets">
            <button type="button" class="cc-mini-btn" data-cropp="reset">Tam</button>
            <button type="button" class="cc-mini-btn" data-cropp="cinema">16:9 Sinema</button>
            <button type="button" class="cc-mini-btn" data-cropp="square">1:1 Kare</button>
            <button type="button" class="cc-mini-btn" data-cropp="portrait">9:16 Dikey</button>
          </div>
          <div class="cc-slider-row">
            <span>Üst Kırp</span>
            <input type="range" min="0" max="0.45" step="0.01" value="${crop.top}" data-crop="top" />
            <strong>${Math.round(crop.top * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Alt Kırp</span>
            <input type="range" min="0" max="0.45" step="0.01" value="${crop.bottom}" data-crop="bottom" />
            <strong>${Math.round(crop.bottom * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Sol Kırp</span>
            <input type="range" min="0" max="0.45" step="0.01" value="${crop.left}" data-crop="left" />
            <strong>${Math.round(crop.left * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Sağ Kırp</span>
            <input type="range" min="0" max="0.45" step="0.01" value="${crop.right}" data-crop="right" />
            <strong>${Math.round(crop.right * 100)}%</strong>
          </div>

          <label class="cc-field">
            <span>Karışım Modu (Blend Mode)</span>
            <select id="cc-blend-sel">
              ${(['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'hard-light', 'soft-light', 'difference'] as BlendMode[])
                .map((m) => `<option value="${m}" ${clip.blendMode === m ? 'selected' : ''}>${m}</option>`)
                .join('')}
            </select>
          </label>

          ${
            clip.effects.length > 0
              ? `
            <h4>Aktif Efektler (${clip.effects.length})</h4>
            <div class="cc-active-fx-list">
              ${clip.effects
                .map(
                  (fx) => `
                <div class="cc-active-fx-card">
                  <div class="cc-active-fx-row">
                    <span>${esc(fx.name)}</span>
                    <button type="button" class="cc-mini-btn danger" data-rmfx="${fx.uid}">✕</button>
                  </div>
                  <div class="cc-slider-row">
                    <span>Yoğunluk</span>
                    <input type="range" min="0" max="100" value="${fx.intensity}" data-fx-int="${fx.uid}" />
                    <strong>${fx.intensity}%</strong>
                  </div>
                  <div class="cc-slider-row">
                    <span>Hız</span>
                    <input type="range" min="0" max="100" value="${fx.speed}" data-fx-spd="${fx.uid}" />
                    <strong>${fx.speed}%</strong>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>
      `;
    } else if (this.inspectorTab === 'anim') {
      const grp = this.activeAnimGroup;
      const animList = CLIP_ANIMATIONS.filter((a) => a.group === grp);
      const curSlot = grp === 'in' ? clip.animationIn : grp === 'out' ? clip.animationOut : clip.animationCombo;
      const curId = curSlot?.id || 'none';
      const curDur = curSlot?.duration ?? (grp === 'combo' ? clip.duration : 0.6);
      bodyHtml = `
        <div class="cc-insp-sec">
          <h4>Klip Animasyonları (${CLIP_ANIMATIONS.length})</h4>
          <div class="cc-pill-tabs">
            <button type="button" class="cc-pill-tab ${grp === 'in' ? 'active' : ''}" data-animg="in">Giriş (In)</button>
            <button type="button" class="cc-pill-tab ${grp === 'out' ? 'active' : ''}" data-animg="out">Çıkış (Out)</button>
            <button type="button" class="cc-pill-tab ${grp === 'combo' ? 'active' : ''}" data-animg="combo">Kombo</button>
          </div>
          <div class="cc-slider-row">
            <span>Animasyon Süresi</span>
            <input type="range" id="cc-anim-dur" min="0.15" max="3.0" step="0.05" value="${curDur}" />
            <strong>${curDur.toFixed(2)}s</strong>
          </div>
          <div class="cc-fx-grid">
            <button type="button" class="cc-fx-card ${curId === 'none' ? 'active' : ''}" data-animid="none">
              <span class="cc-fx-dot" style="background:#64748b"></span>
              <strong>Yok</strong>
            </button>
            ${animList
              .map(
                (a) => `
              <button type="button" class="cc-fx-card ${curId === a.id ? 'active' : ''}" data-animid="${a.id}">
                <span class="cc-fx-dot" style="background:${a.badgeColor}"></span>
                <strong>${esc(a.nameTr)}</strong>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (this.inspectorTab === 'text' && clip.textStyle) {
      const st = clip.textStyle;
      bodyHtml = `
        <div class="cc-insp-sec">
          <label class="cc-field">
            <span>Metin İçeriği</span>
            <textarea id="cc-txt-val" rows="3">${esc(st.text)}</textarea>
          </label>
          <label class="cc-field">
            <span>Yazı Tipi (Font)</span>
            <select id="cc-txt-font">
              ${TEXT_FONTS.map((fn) => `<option value="${esc(fn.cssFamily)}" ${st.fontFamily === fn.cssFamily ? 'selected' : ''}>${esc(fn.nameTr)}</option>`).join('')}
            </select>
          </label>
          <div class="cc-inline-btns">
            <button type="button" class="cc-mini-btn ${st.bold ? 'cyan' : ''}" id="cc-txt-bold"><b>B</b></button>
            <button type="button" class="cc-mini-btn ${st.italic ? 'cyan' : ''}" id="cc-txt-italic"><i>I</i></button>
            <button type="button" class="cc-mini-btn ${st.underline ? 'cyan' : ''}" id="cc-txt-under"><u>U</u></button>
            <button type="button" class="cc-mini-btn ${st.align === 'left' ? 'cyan' : ''}" data-txtalign="left">⬅</button>
            <button type="button" class="cc-mini-btn ${st.align === 'center' ? 'cyan' : ''}" data-txtalign="center">⬌</button>
            <button type="button" class="cc-mini-btn ${st.align === 'right' ? 'cyan' : ''}" data-txtalign="right">➡</button>
          </div>
          <div class="cc-slider-row">
            <span>Yazı Boyutu</span>
            <input type="range" id="cc-txt-size" min="20" max="140" value="${st.fontSize}" />
            <strong>${st.fontSize}px</strong>
          </div>
          <div class="cc-slider-row">
            <span>Harf Aralığı</span>
            <input type="range" id="cc-txt-lspace" min="-4" max="24" step="1" value="${st.letterSpacing}" />
            <strong>${st.letterSpacing}px</strong>
          </div>
          <div class="cc-slider-row">
            <span>Kontur Kalınlığı</span>
            <input type="range" id="cc-txt-strw" min="0" max="16" step="1" value="${st.strokeWidth}" />
            <strong>${st.strokeWidth}px</strong>
          </div>
          <div class="cc-color-pickers">
            <label>Renk <input type="color" id="cc-txt-col" value="${st.color}" /></label>
            <label>Kenar <input type="color" id="cc-txt-str" value="${st.strokeColor}" /></label>
            <label>Arka Plan <input type="color" id="cc-txt-bgc" value="${st.bgColor}" /></label>
            <label>Gölge/Parıltı <input type="color" id="cc-txt-glowc" value="${st.shadowColor}" /></label>
          </div>
          <div class="cc-slider-row">
            <span>Arka Plan Opak</span>
            <input type="range" id="cc-txt-bgo" min="0" max="1" step="0.05" value="${st.bgOpacity}" />
            <strong>${Math.round(st.bgOpacity * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Gölge / Glow</span>
            <input type="range" id="cc-txt-glowb" min="0" max="36" step="1" value="${st.shadowBlur}" />
            <strong>${st.shadowBlur}px</strong>
          </div>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-txt-karaoke" ${st.karaokeMode ? 'checked' : ''} />
            <span>Karaoke Kelime Vurgusu</span>
          </label>
          <label class="cc-field">
            <span>Giriş Animasyonu</span>
            <select id="cc-txt-anim-in">
              ${TEXT_ANIMATIONS.filter((a) => a.kind === 'in')
                .map((a) => `<option value="${a.id}" ${clip.animationIn?.id === a.id ? 'selected' : ''}>${a.nameTr}</option>`)
                .join('')}
            </select>
          </label>
          <label class="cc-field">
            <span>Çıkış Animasyonu</span>
            <select id="cc-txt-anim-out">
              <option value="none">Yok</option>
              ${TEXT_ANIMATIONS.filter((a) => a.kind === 'out')
                .map((a) => `<option value="${a.id}" ${clip.animationOut?.id === a.id ? 'selected' : ''}>${a.nameTr}</option>`)
                .join('')}
            </select>
          </label>
          <label class="cc-field">
            <span>Döngü Animasyonu</span>
            <select id="cc-txt-anim-loop">
              <option value="none">Yok</option>
              ${TEXT_ANIMATIONS.filter((a) => a.kind === 'loop')
                .map((a) => `<option value="${a.id}" ${clip.animationCombo?.id === a.id ? 'selected' : ''}>${a.nameTr}</option>`)
                .join('')}
            </select>
          </label>
        </div>
      `;
    } else if (this.inspectorTab === 'cutout') {
      const lk = clip.lumaKey || { enabled: false, threshold: 20, tolerance: 15, invert: false };
      bodyHtml = `
        <div class="cc-insp-sec">
          <h4>Chroma Key (Yeşil / Mavi Ekran)</h4>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-ck-on" ${clip.chromaKey.enabled ? 'checked' : ''} />
            <span>Chroma Key Aktif</span>
          </label>
          <div class="cc-color-pickers">
            <label>Anahtar Rengi <input type="color" id="cc-ck-col" value="${clip.chromaKey.color}" /></label>
          </div>
          <div class="cc-slider-row">
            <span>Güç</span>
            <input type="range" id="cc-ck-str" min="0" max="100" value="${clip.chromaKey.strength}" />
            <strong>${clip.chromaKey.strength}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Yumuşatma</span>
            <input type="range" id="cc-ck-fth" min="0" max="100" value="${clip.chromaKey.feather}" />
            <strong>${clip.chromaKey.feather}%</strong>
          </div>

          <h4>Luma Key (Parlaklık Kesme)</h4>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-lk-on" ${lk.enabled ? 'checked' : ''} />
            <span>Luma Key Aktif</span>
          </label>
          <div class="cc-slider-row">
            <span>Eşik (Threshold)</span>
            <input type="range" id="cc-lk-thr" min="0" max="100" value="${lk.threshold}" />
            <strong>${lk.threshold}</strong>
          </div>
          <div class="cc-slider-row">
            <span>Tolerans</span>
            <input type="range" id="cc-lk-tol" min="0" max="100" value="${lk.tolerance}" />
            <strong>${lk.tolerance}</strong>
          </div>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-lk-inv" ${lk.invert ? 'checked' : ''} />
            <span>Luma Ters Çevir</span>
          </label>

          <h4>Maske</h4>
          <div class="cc-mask-pills">
            ${(['none', 'circle', 'rect', 'linear', 'mirror', 'heart', 'star'] as MaskShape[])
              .map((m) => `<button type="button" class="cc-mini-btn ${clip.mask.type === m ? 'cyan' : ''}" data-mask="${m}">${m}</button>`)
              .join('')}
          </div>
          <div class="cc-slider-row">
            <span>Maske Genişlik</span>
            <input type="range" id="cc-mk-w" min="0.1" max="1.5" step="0.02" value="${clip.mask.width}" />
            <strong>${Math.round(clip.mask.width * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Tüy (Feather)</span>
            <input type="range" id="cc-mk-f" min="0" max="100" value="${clip.mask.feather}" />
            <strong>${clip.mask.feather}%</strong>
          </div>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-mk-inv" ${clip.mask.invert ? 'checked' : ''} />
            <span>Maskeyi Ters Çevir</span>
          </label>
        </div>
      `;
    } else if (this.inspectorTab === 'speed') {
      bodyHtml = `
        <div class="cc-insp-sec">
          <h4>Normal Hız</h4>
          <div class="cc-slider-row">
            <span>Hız Çarpanı</span>
            <input type="range" id="cc-spd-val" min="0.2" max="5" step="0.1" value="${clip.speed}" />
            <strong>${clip.speed.toFixed(1)}x</strong>
          </div>
          <div class="cc-inline-btns">
            ${[0.5, 1, 1.5, 2, 3]
              .map((v) => `<button type="button" class="cc-mini-btn ${Math.abs(clip.speed - v) < 0.05 ? 'cyan' : ''}" data-spdq="${v}">${v}x</button>`)
              .join('')}
          </div>
          <h4>Hız Rampası (Speed Curve)</h4>
          <div class="cc-fx-grid">
            ${SPEED_CURVE_PRESETS.map(
              (p) => `<button type="button" class="cc-fx-card ${clip.speedCurvePreset === p.id ? 'active' : ''}" data-spdc="${p.id}"><strong>${esc(p.nameTr)}</strong></button>`
            ).join('')}
          </div>
          <div class="cc-inline-btns">
            <button type="button" class="cc-mini-btn ${clip.reversed ? 'cyan' : ''}" id="cc-rev-btn">⇄ Ters Çevir</button>
            <button type="button" class="cc-mini-btn ${clip.frozen ? 'cyan' : ''}" id="cc-frz-btn">❄ Kare Dondur</button>
          </div>
        </div>
      `;
    } else if (this.inspectorTab === 'color') {
      const ca = clip.colorAdjust;
      const sliders: Array<[keyof typeof ca, string, number, number]> = [
        ['brightness', 'Parlaklık', -100, 100],
        ['contrast', 'Kontrast', -100, 100],
        ['saturation', 'Doygunluk', -100, 100],
        ['exposure', 'Pozlama', -100, 100],
        ['temperature', 'Sıcaklık', -100, 100],
        ['tint', 'Ton (Tint)', -100, 100],
        ['highlights', 'Parlak Alanlar', -100, 100],
        ['shadows', 'Gölgeler', -100, 100],
        ['hue', 'Ana Ton (Hue)', -180, 180],
        ['clarity', 'Berraklık (Clarity)', 0, 100],
        ['sharpen', 'Keskinlik', 0, 100],
        ['vignette', 'Vinyet', 0, 100],
        ['fade', 'Soldurma', 0, 100],
        ['grain', 'Film Greni', 0, 100],
      ];
      const hslBands: HslColorBand[] = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'magenta'];
      const curHsl = clip.hsl[this.activeHslBand];
      bodyHtml = `
        <div class="cc-insp-sec">
          <div class="cc-inline-btns">
            <button type="button" class="cc-mini-btn cyan" id="cc-auto-color">✨ Otomatik İyileştir</button>
            <button type="button" class="cc-mini-btn" id="cc-reset-color">Sıfırla</button>
          </div>
          <div class="cc-slider-row">
            <span>Filtre Yoğunluğu</span>
            <input type="range" id="cc-flt-int" min="0" max="100" value="${clip.filter.intensity}" />
            <strong>${clip.filter.intensity}%</strong>
          </div>
          ${sliders
            .map(
              ([k, lbl, mn, mx]) => `
            <div class="cc-slider-row">
              <span>${lbl}</span>
              <input type="range" min="${mn}" max="${mx}" value="${ca[k]}" data-ca="${k}" />
              <strong>${ca[k]}</strong>
            </div>
          `
            )
            .join('')}

          <h4>Seçici HSL (8 Kanal)</h4>
          <div class="cc-hsl-dots">
            ${hslBands
              .map(
                (b) => `<button type="button" class="cc-hsl-dot ${b} ${this.activeHslBand === b ? 'active' : ''}" data-hslb="${b}"></button>`
              )
              .join('')}
          </div>
          <div class="cc-slider-row">
            <span>Ton (Hue)</span>
            <input type="range" min="-100" max="100" value="${curHsl.hue}" data-hslk="hue" />
            <strong>${curHsl.hue}</strong>
          </div>
          <div class="cc-slider-row">
            <span>Doygunluk</span>
            <input type="range" min="-100" max="100" value="${curHsl.saturation}" data-hslk="saturation" />
            <strong>${curHsl.saturation}</strong>
          </div>
          <div class="cc-slider-row">
            <span>Parlaklık (L)</span>
            <input type="range" min="-100" max="100" value="${curHsl.luminance}" data-hslk="luminance" />
            <strong>${curHsl.luminance}</strong>
          </div>
        </div>
      `;
    } else {
      // Audio / DSP & 5-Band EQ
      const eq = clip.eq || { band60: 0, band230: 0, band910: 0, band3600: 0, band14k: 0 };
      const eqBands: Array<[keyof typeof eq, string]> = [
        ['band60', '60 Hz (Bas)'],
        ['band230', '230 Hz (Sıcaklık)'],
        ['band910', '910 Hz (Orta)'],
        ['band3600', '3.6 kHz (Vokal)'],
        ['band14k', '14 kHz (Tiz/Hava)'],
      ];
      bodyHtml = `
        <div class="cc-insp-sec">
          <div class="cc-slider-row">
            <span>Ses Düzeyi</span>
            <input type="range" id="cc-au-vol" min="0" max="2" step="0.05" value="${clip.volume}" />
            <strong>${Math.round(clip.volume * 100)}%</strong>
          </div>
          <div class="cc-slider-row">
            <span>Giriş Yumuşatma</span>
            <input type="range" id="cc-au-fi" min="0" max="4" step="0.1" value="${clip.fadeIn}" />
            <strong>${clip.fadeIn.toFixed(1)}s</strong>
          </div>
          <div class="cc-slider-row">
            <span>Çıkış Yumuşatma</span>
            <input type="range" id="cc-au-fo" min="0" max="4" step="0.1" value="${clip.fadeOut}" />
            <strong>${clip.fadeOut.toFixed(1)}s</strong>
          </div>
          <div class="cc-slider-row">
            <span>Stereo Pan</span>
            <input type="range" id="cc-au-pan" min="-1" max="1" step="0.1" value="${clip.pan}" />
            <strong>${clip.pan.toFixed(1)}</strong>
          </div>
          <label class="cc-check-row">
            <input type="checkbox" id="cc-au-nr" ${clip.noiseReduction ? 'checked' : ''} />
            <span>Akıllı Gürültü Azaltma</span>
          </label>
          <label class="cc-field">
            <span>Ses Efekti (Voice Changer)</span>
            <select id="cc-au-vfx">
              ${(['none', 'deep', 'chipmunk', 'robot', 'echo', 'megaphone', 'vinyl', 'tremolo'] as VoiceEffectType[])
                .map((v) => `<option value="${v}" ${clip.voiceEffect === v ? 'selected' : ''}>${v}</option>`)
                .join('')}
            </select>
          </label>

          <h4>5-Bant Ekolayzer (EQ)</h4>
          <div class="cc-inline-btns">
            <button type="button" class="cc-mini-btn" data-eqp="flat">Düz</button>
            <button type="button" class="cc-mini-btn" data-eqp="vocal">Vokal</button>
            <button type="button" class="cc-mini-btn" data-eqp="bass">Bas+</button>
            <button type="button" class="cc-mini-btn" data-eqp="radio">Radyo</button>
          </div>
          ${eqBands
            .map(
              ([bk, lbl]) => `
            <div class="cc-slider-row">
              <span>${lbl}</span>
              <input type="range" min="-12" max="12" step="1" value="${eq[bk]}" data-eq="${bk}" />
              <strong>${eq[bk] > 0 ? '+' : ''}${eq[bk]}dB</strong>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    }

    pane.innerHTML = `
      <div class="cc-sheet-head cc-sheet-mob-only">
        <span class="cc-sheet-grip"></span>
        <strong>${esc(clip.name)}</strong>
        <button type="button" class="cc-sheet-close-btn" data-close-sheet title="Kapat">✓</button>
      </div>
      <div class="cc-insp-head">
        <strong>${esc(clip.name)}</strong>
        <div class="cc-insp-tabs">
          ${tabs.map(([id, lbl]) => `<button type="button" class="cc-itabs-btn ${this.inspectorTab === id ? 'active' : ''}" data-itab="${id}">${lbl}</button>`).join('')}
        </div>
      </div>
      <div class="cc-insp-body">${bodyHtml}</div>
    `;

    this.bindInspectorEvents(pane, clip);
  }

  private bindInspectorEvents(pane: Element, clip: Clip): void {
    pane.querySelectorAll<HTMLButtonElement>('[data-close-sheet]').forEach((b) => {
      b.addEventListener('click', () => this.closeMobileSheet());
    });

    pane.querySelectorAll<HTMLButtonElement>('[data-itab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.inspectorTab = b.getAttribute('data-itab') as InspectorTab;
        this.renderInspector();
      });
    });

    const localT = Math.max(0, Math.min(clip.duration, this.currentTime - clip.startTime));
    pane.querySelectorAll<HTMLButtonElement>('[data-kf]').forEach((b) => {
      b.addEventListener('click', () => {
        const prop = b.getAttribute('data-kf') as KeyframeableProp;
        this.pushUndo(`Keyframe ${prop}`);
        const removed = removeKeyframeNear(clip, prop, localT);
        if (!removed) {
          const val = (clip.transform as unknown as Record<string, number>)[prop] ?? 1;
          upsertKeyframe(clip, prop, localT, val);
        }
        this.renderInspector();
        this.renderTimeline();
      });
    });

    // Basic transforms & crop & active effects
    pane.querySelectorAll<HTMLInputElement>('[data-tr]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-tr')!;
        const v = Number(inp.value);
        if (k === 'scale') {
          clip.transform.scaleX = v;
          clip.transform.scaleY = v;
        } else {
          (clip.transform as unknown as Record<string, number>)[k] = v;
        }
        const strong = inp.parentElement?.querySelector('strong');
        if (strong) {
          strong.textContent = k === 'rotation' ? `${Math.round(v)}°` : `${Math.round(v * 100)}%`;
        }
        this.requestPreviewRender();
      });
    });

    pane.querySelectorAll<HTMLInputElement>('[data-crop]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-crop') as 'top' | 'bottom' | 'left' | 'right';
        if (!clip.transform.crop) clip.transform.crop = { top: 0, right: 0, bottom: 0, left: 0 };
        clip.transform.crop[k] = Number(inp.value);
        const strong = inp.parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${Math.round(clip.transform.crop[k] * 100)}%`;
        this.requestPreviewRender();
      });
    });

    pane.querySelectorAll<HTMLButtonElement>('[data-cropp]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = b.getAttribute('data-cropp');
        this.pushUndo('Kırpma');
        clip.transform.crop =
          p === 'cinema'
            ? { top: 0.14, bottom: 0.14, left: 0, right: 0 }
            : p === 'square'
              ? { top: 0.05, bottom: 0.05, left: 0.22, right: 0.22 }
              : p === 'portrait'
                ? { top: 0, bottom: 0, left: 0.34, right: 0.34 }
                : { top: 0, bottom: 0, left: 0, right: 0 };
        this.renderInspector();
        this.requestPreviewRender();
      });
    });

    pane.querySelector('#cc-flip-h')?.addEventListener('click', () => {
      clip.transform.flipH = !clip.transform.flipH;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-flip-v')?.addEventListener('click', () => {
      clip.transform.flipV = !clip.transform.flipV;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-rot-90')?.addEventListener('click', () => {
      clip.transform.rotation = ((clip.transform.rotation + 90 + 180) % 360) - 180;
      this.renderInspector();
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-reset-tr')?.addEventListener('click', () => {
      this.pushUndo('Dönüşüm Sıfırla');
      clip.transform = defaultTransform();
      this.renderInspector();
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-blend-sel')?.addEventListener('change', (e) => {
      clip.blendMode = (e.target as HTMLSelectElement).value as BlendMode;
      this.requestPreviewRender();
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-rmfx]').forEach((b) => {
      b.addEventListener('click', () => {
        const uidFx = b.getAttribute('data-rmfx');
        clip.effects = clip.effects.filter((f) => f.uid !== uidFx);
        this.renderInspector();
        this.requestPreviewRender();
      });
    });
    pane.querySelectorAll<HTMLInputElement>('[data-fx-int]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const fx = clip.effects.find((f) => f.uid === inp.getAttribute('data-fx-int'));
        if (fx) {
          fx.intensity = Number(inp.value);
          const strong = inp.parentElement?.querySelector('strong');
          if (strong) strong.textContent = `${fx.intensity}%`;
          this.requestPreviewRender();
        }
      });
    });
    pane.querySelectorAll<HTMLInputElement>('[data-fx-spd]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const fx = clip.effects.find((f) => f.uid === inp.getAttribute('data-fx-spd'));
        if (fx) {
          fx.speed = Number(inp.value);
          const strong = inp.parentElement?.querySelector('strong');
          if (strong) strong.textContent = `${fx.speed}%`;
          this.requestPreviewRender();
        }
      });
    });

    // Clip Animations tab
    pane.querySelectorAll<HTMLButtonElement>('[data-animg]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeAnimGroup = (b.getAttribute('data-animg') as 'in' | 'out' | 'combo') || 'in';
        this.renderInspector();
      });
    });
    const animDurInp = pane.querySelector('#cc-anim-dur') as HTMLInputElement | null;
    animDurInp?.addEventListener('input', () => {
      const val = Number(animDurInp.value);
      const strong = animDurInp.parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${val.toFixed(2)}s`;
      const slot =
        this.activeAnimGroup === 'in'
          ? clip.animationIn
          : this.activeAnimGroup === 'out'
            ? clip.animationOut
            : clip.animationCombo;
      if (slot) {
        slot.duration = val;
        this.requestPreviewRender();
      }
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-animid]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-animid')!;
        const dur = Number(animDurInp?.value || (this.activeAnimGroup === 'combo' ? clip.duration : 0.6));
        this.pushUndo('Klip Animasyonu');
        const val = id === 'none' ? undefined : { id, duration: dur };
        if (this.activeAnimGroup === 'in') clip.animationIn = val;
        else if (this.activeAnimGroup === 'out') clip.animationOut = val;
        else clip.animationCombo = val;
        this.renderInspector();
        this.requestPreviewRender();
      });
    });

    // Text inspector
    if (clip.textStyle) {
      const st = clip.textStyle;
      pane.querySelector('#cc-txt-val')?.addEventListener('input', (e) => {
        st.text = (e.target as HTMLTextAreaElement).value;
        clip.name = st.text.slice(0, 22) || 'Metin';
        if (st.karaokeMode) st.karaokeWords = buildKaraokeWords(st.text, clip.duration);
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-font')?.addEventListener('change', (e) => {
        st.fontFamily = (e.target as HTMLSelectElement).value;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-bold')?.addEventListener('click', () => {
        st.bold = !st.bold;
        this.renderInspector();
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-italic')?.addEventListener('click', () => {
        st.italic = !st.italic;
        this.renderInspector();
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-under')?.addEventListener('click', () => {
        st.underline = !st.underline;
        this.renderInspector();
        this.requestPreviewRender();
      });
      pane.querySelectorAll<HTMLButtonElement>('[data-txtalign]').forEach((b) => {
        b.addEventListener('click', () => {
          st.align = b.getAttribute('data-txtalign') as 'left' | 'center' | 'right';
          this.renderInspector();
          this.requestPreviewRender();
        });
      });
      pane.querySelector('#cc-txt-size')?.addEventListener('input', (e) => {
        st.fontSize = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${st.fontSize}px`;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-lspace')?.addEventListener('input', (e) => {
        st.letterSpacing = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${st.letterSpacing}px`;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-strw')?.addEventListener('input', (e) => {
        st.strokeWidth = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${st.strokeWidth}px`;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-col')?.addEventListener('input', (e) => {
        st.color = (e.target as HTMLInputElement).value;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-str')?.addEventListener('input', (e) => {
        st.strokeColor = (e.target as HTMLInputElement).value;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-bgc')?.addEventListener('input', (e) => {
        st.bgColor = (e.target as HTMLInputElement).value;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-glowc')?.addEventListener('input', (e) => {
        st.shadowColor = (e.target as HTMLInputElement).value;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-bgo')?.addEventListener('input', (e) => {
        st.bgOpacity = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${Math.round(st.bgOpacity * 100)}%`;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-glowb')?.addEventListener('input', (e) => {
        st.shadowBlur = Number((e.target as HTMLInputElement).value);
        const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${st.shadowBlur}px`;
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-karaoke')?.addEventListener('change', (e) => {
        st.karaokeMode = (e.target as HTMLInputElement).checked;
        if (st.karaokeMode) st.karaokeWords = buildKaraokeWords(st.text, clip.duration);
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-anim-in')?.addEventListener('change', (e) => {
        clip.animationIn = { id: (e.target as HTMLSelectElement).value, duration: 0.45 };
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-anim-out')?.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        clip.animationOut = val === 'none' ? undefined : { id: val, duration: 0.4 };
        this.requestPreviewRender();
      });
      pane.querySelector('#cc-txt-anim-loop')?.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        clip.animationCombo = val === 'none' ? undefined : { id: val, duration: 1 };
        this.requestPreviewRender();
      });
    }

    // Cutout / Chroma / Luma / Mask
    pane.querySelector('#cc-ck-on')?.addEventListener('change', (e) => {
      clip.chromaKey.enabled = (e.target as HTMLInputElement).checked;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-ck-col')?.addEventListener('input', (e) => {
      clip.chromaKey.color = (e.target as HTMLInputElement).value;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-ck-str')?.addEventListener('input', (e) => {
      clip.chromaKey.strength = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.chromaKey.strength}%`;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-ck-fth')?.addEventListener('input', (e) => {
      clip.chromaKey.feather = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.chromaKey.feather}%`;
      this.requestPreviewRender();
    });
    const ensureLuma = () => {
      if (!clip.lumaKey) clip.lumaKey = { enabled: false, threshold: 20, tolerance: 15, invert: false };
      return clip.lumaKey;
    };
    pane.querySelector('#cc-lk-on')?.addEventListener('change', (e) => {
      ensureLuma().enabled = (e.target as HTMLInputElement).checked;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-lk-thr')?.addEventListener('input', (e) => {
      const lk = ensureLuma();
      lk.threshold = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = String(lk.threshold);
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-lk-tol')?.addEventListener('input', (e) => {
      const lk = ensureLuma();
      lk.tolerance = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = String(lk.tolerance);
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-lk-inv')?.addEventListener('change', (e) => {
      ensureLuma().invert = (e.target as HTMLInputElement).checked;
      this.requestPreviewRender();
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-mask]').forEach((b) => {
      b.addEventListener('click', () => {
        clip.mask.type = b.getAttribute('data-mask') as MaskShape;
        this.renderInspector();
        this.requestPreviewRender();
      });
    });
    pane.querySelector('#cc-mk-w')?.addEventListener('input', (e) => {
      clip.mask.width = Number((e.target as HTMLInputElement).value);
      clip.mask.height = clip.mask.width;
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${Math.round(clip.mask.width * 100)}%`;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-mk-f')?.addEventListener('input', (e) => {
      clip.mask.feather = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.mask.feather}%`;
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-mk-inv')?.addEventListener('change', (e) => {
      clip.mask.invert = (e.target as HTMLInputElement).checked;
      this.requestPreviewRender();
    });

    // Speed
    pane.querySelector('#cc-spd-val')?.addEventListener('input', (e) => {
      const spd = Math.max(0.2, Number((e.target as HTMLInputElement).value));
      clip.duration = Math.max(0.25, (clip.duration * clip.speed) / spd);
      clip.speed = spd;
      clip.speedCurvePreset = 'none';
      clip.speedCurve = [];
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${spd.toFixed(1)}x`;
      this.renderTimeline();
      this.requestPreviewRender();
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-spdq]').forEach((b) => {
      b.addEventListener('click', () => {
        const spd = Number(b.getAttribute('data-spdq') || 1);
        this.pushUndo('Hız');
        clip.duration = Math.max(0.25, (clip.duration * clip.speed) / spd);
        clip.speed = spd;
        clip.speedCurvePreset = 'none';
        clip.speedCurve = [];
        this.renderInspector();
        this.renderTimeline();
        this.requestPreviewRender();
      });
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-spdc]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-spdc')!;
        const p = SPEED_CURVE_PRESETS.find((x) => x.id === id);
        if (p) {
          clip.speedCurvePreset = p.id;
          clip.speedCurve = [...p.points];
          this.renderInspector();
          this.requestPreviewRender();
        }
      });
    });
    pane.querySelector('#cc-rev-btn')?.addEventListener('click', () => {
      clip.reversed = !clip.reversed;
      this.renderInspector();
    });
    pane.querySelector('#cc-frz-btn')?.addEventListener('click', () => {
      clip.frozen = !clip.frozen;
      this.renderInspector();
    });

    // Color & HSL
    pane.querySelector('#cc-auto-color')?.addEventListener('click', () => {
      this.pushUndo('Otomatik Renk');
      clip.colorAdjust = {
        ...defaultColorAdjust(),
        brightness: 4,
        contrast: 12,
        saturation: 14,
        highlights: -8,
        shadows: 10,
        sharpen: 16,
      };
      this.renderInspector();
      this.requestPreviewRender();
      this.showToast('Otomatik renk iyileştirme uygulandı');
    });
    pane.querySelector('#cc-reset-color')?.addEventListener('click', () => {
      this.pushUndo('Renk Sıfırla');
      clip.colorAdjust = defaultColorAdjust();
      this.renderInspector();
      this.requestPreviewRender();
    });
    pane.querySelector('#cc-flt-int')?.addEventListener('input', (e) => {
      clip.filter.intensity = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.filter.intensity}%`;
      this.requestPreviewRender();
    });
    pane.querySelectorAll<HTMLInputElement>('[data-ca]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-ca') as keyof Clip['colorAdjust'];
        clip.colorAdjust[k] = Number(inp.value);
        const strong = inp.parentElement?.querySelector('strong');
        if (strong) strong.textContent = inp.value;
        this.requestPreviewRender();
      });
    });
    pane.querySelectorAll<HTMLButtonElement>('[data-hslb]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeHslBand = b.getAttribute('data-hslb') as HslColorBand;
        this.renderInspector();
      });
    });
    pane.querySelectorAll<HTMLInputElement>('[data-hslk]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-hslk') as 'hue' | 'saturation' | 'luminance';
        clip.hsl[this.activeHslBand][k] = Number(inp.value);
        const strong = inp.parentElement?.querySelector('strong');
        if (strong) strong.textContent = inp.value;
        this.requestPreviewRender();
      });
    });

    // Audio & 5-Band EQ
    pane.querySelector('#cc-au-vol')?.addEventListener('input', (e) => {
      clip.volume = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${Math.round(clip.volume * 100)}%`;
    });
    pane.querySelector('#cc-au-fi')?.addEventListener('input', (e) => {
      clip.fadeIn = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.fadeIn.toFixed(1)}s`;
    });
    pane.querySelector('#cc-au-fo')?.addEventListener('input', (e) => {
      clip.fadeOut = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = `${clip.fadeOut.toFixed(1)}s`;
    });
    pane.querySelector('#cc-au-pan')?.addEventListener('input', (e) => {
      clip.pan = Number((e.target as HTMLInputElement).value);
      const strong = (e.target as HTMLInputElement).parentElement?.querySelector('strong');
      if (strong) strong.textContent = clip.pan.toFixed(1);
    });
    pane.querySelector('#cc-au-nr')?.addEventListener('change', (e) => {
      clip.noiseReduction = (e.target as HTMLInputElement).checked;
    });
    pane.querySelector('#cc-au-vfx')?.addEventListener('change', (e) => {
      clip.voiceEffect = (e.target as HTMLSelectElement).value as VoiceEffectType;
    });
    const ensureEq = () => {
      if (!clip.eq) clip.eq = { band60: 0, band230: 0, band910: 0, band3600: 0, band14k: 0 };
      return clip.eq;
    };
    pane.querySelectorAll<HTMLButtonElement>('[data-eqp]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = b.getAttribute('data-eqp');
        clip.eq =
          p === 'vocal'
            ? { band60: -6, band230: -2, band910: 3, band3600: 6, band14k: 3 }
            : p === 'bass'
              ? { band60: 8, band230: 5, band910: 0, band3600: -1, band14k: 2 }
              : p === 'radio'
                ? { band60: -10, band230: 2, band910: 7, band3600: 4, band14k: -8 }
                : { band60: 0, band230: 0, band910: 0, band3600: 0, band14k: 0 };
        this.renderInspector();
      });
    });
    pane.querySelectorAll<HTMLInputElement>('[data-eq]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const bk = inp.getAttribute('data-eq') as keyof NonNullable<Clip['eq']>;
        const eq = ensureEq();
        eq[bk] = Number(inp.value);
        const strong = inp.parentElement?.querySelector('strong');
        if (strong) strong.textContent = `${eq[bk] > 0 ? '+' : ''}${eq[bk]}dB`;
      });
    });
  }

  private renderTimeline(): void {
    const grid = this.root.querySelector('#cc-tl-grid') as HTMLElement | null;
    if (!grid) return;
    const pxPerSec = this.project.zoomPxPerSec || 85;
    const totalDur = Math.max(15, computeProjectDuration(this.project) + 5);
    const trackW = Math.round(totalDur * pxPerSec);
    const isMob = window.innerWidth <= 900;

    const ticks: string[] = [];
    const step = pxPerSec < 45 ? 5 : pxPerSec < 95 ? 2 : 1;
    for (let s = 0; s <= totalDur; s += step) {
      ticks.push(`<div class="cc-tl-tick" style="left:${s * pxPerSec}px"><span>${s}s</span></div>`);
    }

    const markersHtml = this.project.markers
      .map(
        (m) =>
          `<div class="cc-tl-marker" style="left:${m.time * pxPerSec}px;border-color:${m.color}" title="${esc(m.label)} (${m.time}s)"></div>`
      )
      .join('');

    const tracksSorted = [...this.project.tracks].sort((a, b) => a.order - b.order);
    const rowsHtml = tracksSorted
      .map((tr) => {
        const clips = this.project.clips.filter((c) => c.trackId === tr.id).sort((a, b) => a.startTime - b.startTime);
        const laneH = isMob && tr.type !== 'video' && tr.type !== 'audio' && clips.length === 0 ? 28 : tr.height;

        const clipsHtml = clips
          .map((c, idx) => {
            const left = Math.round(c.startTime * pxPerSec);
            const width = Math.max(24, Math.round(c.duration * pxPerSec));
            const isSel = c.id === this.selectedClipId;
            const isAiLive = this.aiLiveState.running && this.aiLiveState.highlightClipId === c.id;
            const asset = c.assetId ? this.project.assets.find((a) => a.id === c.assetId) : undefined;
            const thumbStyle = asset?.thumbnails[0] ? `background-image:url('${asset.thumbnails[0]}')` : '';
            const kfDiamonds = Object.values(c.keyframes)
              .flat()
              .filter(Boolean)
              .map((kf) => `<span class="cc-tl-kf" style="left:${Math.round(kf!.time * pxPerSec)}px">◆</span>`)
              .join('');

            const waveHtml =
              c.type === 'audio' && asset?.waveform.length
                ? `<div class="cc-tl-wave">${asset.waveform
                    .slice(0, 48)
                    .map((pk) => `<i style="height:${Math.max(15, Math.round(pk * 100))}%"></i>`)
                    .join('')}</div>`
                : '';

            const cutBtn =
              tr.type === 'video' && idx < clips.length - 1
                ? `<button type="button" class="cc-tl-cut-btn ${c.transitionOut ? 'has-tr' : ''}" data-cut-trans="${c.id}" style="left:${left + width - 11}px" title="${c.transitionOut ? `Geçiş: ${c.transitionOut.id}` : 'Geçiş Ekle'}">⇄</button>`
                : '';

            return `
              <div class="cc-tl-clip type-${c.type} ${isSel ? 'selected' : ''} ${isAiLive ? 'ai-live' : ''}"
                   data-clip-id="${c.id}"
                   style="left:${left}px;width:${width}px;${thumbStyle}">
                <div class="cc-clip-trim-l" data-trim-l="${c.id}"></div>
                <div class="cc-clip-label">
                  <span>${esc(c.name)}</span>
                  ${c.filter.id !== 'none' ? `<em class="cc-clip-tag">${c.filter.id}</em>` : ''}
                  ${c.speed !== 1 ? `<em class="cc-clip-tag">${c.speed.toFixed(1)}x</em>` : ''}
                </div>
                ${waveHtml}
                ${kfDiamonds}
                <div class="cc-clip-trim-r" data-trim-r="${c.id}"></div>
              </div>
              ${cutBtn}
            `;
          })
          .join('');

        const addMediaBtn =
          tr.type === 'video'
            ? `<button type="button" class="cc-tl-add-btn" id="cc-tl-add-media" style="left:${
                clips.length ? Math.round((clips[clips.length - 1].startTime + clips[clips.length - 1].duration) * pxPerSec) + 8 : 8
              }px" title="Medya Ekle">+</button>`
            : '';

        return `
          <div class="cc-tl-row">
            <div class="cc-tl-head">
              <span class="cc-tl-tname">${esc(tr.name)}</span>
              <div class="cc-tl-tctrls">
                <button type="button" class="${tr.muted ? 'on' : ''}" data-tmute="${tr.id}" title="Sessiz">🔇</button>
                <button type="button" class="${tr.hidden ? 'on' : ''}" data-thide="${tr.id}" title="Gizle">👁</button>
              </div>
            </div>
            <div class="cc-tl-lane" data-track-id="${tr.id}" style="width:${trackW}px;height:${laneH}px">
              ${clipsHtml}
              ${addMediaBtn}
            </div>
          </div>
        `;
      })
      .join('');

    const headW = isMob ? 74 : 128;
    grid.innerHTML = `
      <div class="cc-tl-ruler-row">
        <div class="cc-tl-head ruler">Zaman</div>
        <div class="cc-tl-ruler" id="cc-tl-ruler" style="width:${trackW}px">${ticks.join('')}${markersHtml}</div>
      </div>
      ${rowsHtml}
      <div class="cc-tl-playhead" id="cc-tl-playhead" style="left:${headW + Math.round(this.currentTime * pxPerSec)}px">
        <div class="cc-playhead-cap"></div>
      </div>
    `;

    this.bindTimelineInteractions(grid, pxPerSec);
  }

  private bindTimelineInteractions(grid: HTMLElement, pxPerSec: number): void {
    grid.querySelectorAll<HTMLButtonElement>('[data-tmute]').forEach((b) => {
      b.addEventListener('click', () => {
        const tr = this.project.tracks.find((x) => x.id === b.getAttribute('data-tmute'));
        if (tr) {
          tr.muted = !tr.muted;
          this.renderTimeline();
        }
      });
    });
    grid.querySelectorAll<HTMLButtonElement>('[data-thide]').forEach((b) => {
      b.addEventListener('click', () => {
        const tr = this.project.tracks.find((x) => x.id === b.getAttribute('data-thide'));
        if (tr) {
          tr.hidden = !tr.hidden;
          this.renderTimeline();
          this.requestPreviewRender();
        }
      });
    });

    grid.querySelectorAll<HTMLButtonElement>('[data-cut-trans]').forEach((b) => {
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const cid = b.getAttribute('data-cut-trans')!;
        this.pendingTransitionClipId = cid;
        this.selectedClipId = cid;
        this.leftTab = 'transitions';
        if (window.innerWidth <= 900) {
          this.mobileSheetOpen = 'drawer';
        }
        this.refreshEditorPanels();
        if (window.innerWidth <= 900) {
          this.syncMobileSheetDom();
        }
      });
    });

    const addBtn = grid.querySelector('#cc-tl-add-media') as HTMLButtonElement | null;
    addBtn?.addEventListener('pointerdown', (e) => e.stopPropagation());
    addBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.leftTab = 'media';
      if (window.innerWidth <= 900) {
        this.mobileSheetOpen = 'drawer';
        this.refreshEditorPanels();
        this.syncMobileSheetDom();
      } else {
        this.refreshEditorPanels();
      }
    });

    // Scrubbing on ruler (pointer capture + pointercancel safe)
    const ruler = grid.querySelector('#cc-tl-ruler') as HTMLElement | null;
    ruler?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ruler.setPointerCapture?.(e.pointerId);
      const rect = ruler.getBoundingClientRect();
      const moveTo = (clientX: number) => {
        const x = Math.max(0, clientX - rect.left);
        this.currentTime = Math.round((x / pxPerSec) * 100) / 100;
        this.updateTimelinePlayheadDom();
        this.requestPreviewRender();
      };
      moveTo(e.clientX);
      const onMove = (me: PointerEvent) => moveTo(me.clientX);
      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', cleanup);
        window.removeEventListener('pointercancel', cleanup);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', cleanup);
      window.addEventListener('pointercancel', cleanup);
    });

    // Clip selection, drag & trim handles
    grid.querySelectorAll<HTMLElement>('.cc-tl-clip').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        el.setPointerCapture?.(e.pointerId);
        const cid = el.getAttribute('data-clip-id')!;
        this.selectedClipId = cid;
        const clip = this.project.clips.find((c) => c.id === cid);
        if (!clip) return;
        this.renderInspector();
        this.requestPreviewRender();
        grid.querySelectorAll('.cc-tl-clip').forEach((node) => node.classList.toggle('selected', node === el));

        const target = e.target as HTMLElement;
        const mode: 'move' | 'trimL' | 'trimR' = target.hasAttribute('data-trim-l')
          ? 'trimL'
          : target.hasAttribute('data-trim-r')
            ? 'trimR'
            : 'move';

        const startX = e.clientX;
        const origStart = clip.startTime;
        const origDur = clip.duration;
        const origSrcStart = clip.sourceStart;
        let pushed = false;

        const onMove = (me: PointerEvent) => {
          const dx = me.clientX - startX;
          if (Math.abs(dx) < 3) return;
          if (!pushed) {
            this.pushUndo('Klip Konum/Kırp');
            pushed = true;
          }
          const dt = dx / pxPerSec;
          if (mode === 'move') {
            let nextStart = Math.max(0, origStart + dt);
            if (this.project.snapEnabled && Math.abs(nextStart - this.currentTime) < 0.18) {
              nextStart = this.currentTime;
            }
            clip.startTime = Math.round(nextStart * 100) / 100;
          } else if (mode === 'trimR') {
            clip.duration = Math.max(0.25, Math.round((origDur + dt) * 100) / 100);
          } else {
            const clampedDt = Math.min(origDur - 0.25, Math.max(-origStart, dt));
            clip.startTime = Math.round((origStart + clampedDt) * 100) / 100;
            clip.duration = Math.round((origDur - clampedDt) * 100) / 100;
            clip.sourceStart = Math.max(0, origSrcStart + clampedDt * clip.speed);
          }
          el.style.left = `${Math.round(clip.startTime * pxPerSec)}px`;
          el.style.width = `${Math.max(24, Math.round(clip.duration * pxPerSec))}px`;
          this.requestPreviewRender();
        };

        const cleanup = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', cleanup);
          window.removeEventListener('pointercancel', cleanup);
          if (!pushed && window.innerWidth <= 900) {
            this.mobileDockMode = 'edit';
            this.renderMobileDock();
          }
          if (pushed) this.renderTimeline();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', cleanup);
        window.addEventListener('pointercancel', cleanup);
      });
    });
  }

  private bindCanvasInteraction(): void {
    const canvas = this.previewCanvas;
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const py = ((e.clientY - rect.top) / rect.height) * canvas.height;

      // Hit-test topmost gizmo
      const hit = [...this.compositor.lastGizmos].reverse().find(
        (g) => Math.abs(px - g.cx) <= Math.max(30, g.halfW) && Math.abs(py - g.cy) <= Math.max(25, g.halfH)
      );
      if (!hit) {
        if (this.mobileSheetOpen !== 'none') this.closeMobileSheet();
        return;
      }
      canvas.setPointerCapture?.(e.pointerId);
      this.selectedClipId = hit.clipId;
      const clip = this.getSelectedClip();
      if (!clip) return;
      this.renderInspector();
      this.renderTimeline();

      const startX = e.clientX;
      const startY = e.clientY;
      const origX = clip.transform.x;
      const origY = clip.transform.y;
      let pushed = false;

      const onMove = (me: PointerEvent) => {
        const dx = (me.clientX - startX) / rect.width;
        const dy = (me.clientY - startY) / rect.height;
        if (Math.hypot(dx, dy) < 0.004) return;
        if (!pushed) {
          this.pushUndo('Önizleme Taşı');
          pushed = true;
        }
        clip.transform.x = Math.round((origX + dx) * 1000) / 1000;
        clip.transform.y = Math.round((origY + dy) * 1000) / 1000;
        this.requestPreviewRender();
      };
      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', cleanup);
        window.removeEventListener('pointercancel', cleanup);
        if (pushed) this.renderInspector();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', cleanup);
      window.addEventListener('pointercancel', cleanup);
    });
  }

  private updateTimelinePlayheadDom(): void {
    const ph = this.root.querySelector('#cc-tl-playhead') as HTMLElement | null;
    if (ph) {
      const pxPerSec = this.project.zoomPxPerSec || 85;
      const headW = window.innerWidth <= 900 ? 74 : 128;
      ph.style.left = `${headW + Math.round(this.currentTime * pxPerSec)}px`;
    }
    this.updateTimecodeDom();
  }

  private updateTimecodeDom(): void {
    const tc = this.root.querySelector('#cc-timecode');
    if (tc) {
      const fmt = (s: number) => {
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${String(m).padStart(2, '0')}:${r.toFixed(2).padStart(5, '0')}`;
      };
      tc.textContent = `${fmt(this.currentTime)} / ${fmt(computeProjectDuration(this.project))}`;
    }
  }

  private updateTransportBtnDom(): void {
    const btn = this.root.querySelector('#cc-play-toggle');
    if (btn) btn.textContent = this.playing ? '⏸' : '▶';
  }

  private updateLiveHudDom(): void {
    const hud = this.root.querySelector('#cc-live-hud');
    if (!hud) return;
    const st = this.aiLiveState;
    if (!st.activePlan) {
      hud.classList.add('hidden');
      return;
    }
    const done = st.activePlan.steps.filter((s) => s.status === 'done').length;
    const total = st.activePlan.steps.length;
    hud.classList.remove('hidden');
    hud.innerHTML = `
      <div class="cc-lhud-left">
        <span class="cc-live-dot ${st.running ? 'pulse' : ''}"></span>
        <strong>${esc(st.highlightBadge || st.activePlan.summary)}</strong>
        <span class="cc-lhud-count">${done}/${total}</span>
      </div>
      <div class="cc-lhud-btns">
        ${
          st.running
            ? st.paused
              ? `<button type="button" class="cc-mini-btn cyan" id="cc-lhud-res">▶ Devam</button>`
              : `<button type="button" class="cc-mini-btn" id="cc-lhud-pau">⏸ Duraklat</button>`
            : ''
        }
        ${st.running ? `<button type="button" class="cc-mini-btn danger" id="cc-lhud-stop">■</button>` : ''}
        ${st.lastUndoSnapshotId ? `<button type="button" class="cc-mini-btn" id="cc-lhud-undo">↺ AI Geri Al</button>` : ''}
      </div>
    `;
    hud.querySelector('#cc-lhud-pau')?.addEventListener('click', () => this.aiRunner.pause());
    hud.querySelector('#cc-lhud-res')?.addEventListener('click', () => this.aiRunner.resume());
    hud.querySelector('#cc-lhud-stop')?.addEventListener('click', () => this.aiRunner.stop());
    hud.querySelector('#cc-lhud-undo')?.addEventListener('click', () => this.aiRunner.undoLastSession());
  }

  private getSelectedClip(): Clip | undefined {
    return this.project.clips.find((c) => c.id === this.selectedClipId);
  }

  private togglePlay(): void {
    this.playing = !this.playing;
    if (this.playing) this.compositor.audioMixer.ensureContext();
    else this.compositor.syncPlaybackMedia(this.project, this.currentTime, false);
    this.updateTransportBtnDom();
  }

  private splitAtPlayhead(): void {
    const clip =
      this.getSelectedClip() ||
      this.project.clips.find((c) => this.currentTime > c.startTime + 0.1 && this.currentTime < c.startTime + c.duration - 0.1);
    if (!clip) return this.showToast('Bölünecek klip üzerinde değilsiniz');
    if (this.currentTime <= clip.startTime + 0.1 || this.currentTime >= clip.startTime + clip.duration - 0.1) {
      return this.showToast('İmleci klibin ortasına getirin');
    }
    this.pushUndo('Klip Böl');
    const leftDur = this.currentTime - clip.startTime;
    const rightDur = clip.duration - leftDur;
    const right: Clip = JSON.parse(JSON.stringify(clip)) as Clip;
    right.id = uid('clip');
    right.startTime = this.currentTime;
    right.duration = rightDur;
    right.sourceStart = clip.sourceStart + leftDur * clip.speed;
    clip.duration = leftDur;
    this.project.clips.push(right);
    this.selectedClipId = right.id;
    this.refreshEditorPanels();
    this.requestPreviewRender();
  }

  private duplicateSelectedClip(): void {
    const clip = this.getSelectedClip();
    if (!clip) return;
    this.pushUndo('Klip Çoğalt');
    const copy: Clip = JSON.parse(JSON.stringify(clip)) as Clip;
    copy.id = uid('clip');
    copy.startTime = clip.startTime + clip.duration;
    copy.name = `${clip.name} (Kopya)`;
    this.project.clips.push(copy);
    this.selectedClipId = copy.id;
    this.refreshEditorPanels();
  }

  private deleteSelectedClip(): void {
    const clip = this.getSelectedClip();
    if (!clip) return;
    this.pushUndo('Klip Sil');
    this.project.clips = this.project.clips.filter((c) => c.id !== clip.id);
    this.selectedClipId = this.project.clips[0]?.id || null;
    this.refreshEditorPanels();
    this.requestPreviewRender();
  }

  private extractAudioFromSelected(): void {
    const clip = this.getSelectedClip();
    if (!clip || !clip.assetId || clip.type !== 'video') return this.showToast('Ses ayırmak için video klibi seçin');
    const asset = this.project.assets.find((a) => a.id === clip.assetId);
    if (!asset) return;
    this.pushUndo('Sesi Ayır');
    clip.muted = true;
    const aTrack = this.project.tracks.find((tr) => tr.type === 'audio')!;
    const aClip = createBaseClip({
      trackId: aTrack.id,
      assetId: asset.id,
      type: 'audio',
      name: `${clip.name} (Ses)`,
      startTime: clip.startTime,
      duration: clip.duration,
      sourceStart: clip.sourceStart,
      sourceDuration: clip.sourceDuration,
      speed: clip.speed,
      volume: clip.volume,
    });
    this.project.clips.push(aClip);
    this.selectedClipId = aClip.id;
    this.refreshEditorPanels();
    this.showToast('Ses ayrı kanala taşındı');
  }

  private toggleFreezeSelected(): void {
    const clip = this.getSelectedClip();
    if (!clip) return;
    this.pushUndo('Kare Dondur');
    clip.frozen = !clip.frozen;
    this.renderInspector();
    this.showToast(clip.frozen ? 'Kare donduruldu' : 'Kare dondurma kapatıldı');
  }

  private toggleKeyframeSelected(prop: KeyframeableProp): void {
    const clip = this.getSelectedClip();
    if (!clip) return;
    const localT = Math.max(0, Math.min(clip.duration, this.currentTime - clip.startTime));
    this.pushUndo('Keyframe');
    const removed = removeKeyframeNear(clip, prop, localT);
    if (!removed) {
      upsertKeyframe(clip, prop, localT, clip.transform.scaleX);
      this.showToast(`Keyframe eklendi (${localT.toFixed(2)}s)`);
    } else {
      this.showToast('Keyframe kaldırıldı');
    }
    this.renderTimeline();
    this.renderInspector();
  }

  private async toggleVoiceRecorder(): Promise<void> {
    if (this.voiceRecording && this.voiceRecorder) {
      this.voiceRecorder.stop();
      this.voiceRecording = false;
      this.renderLeftDrawer();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const { waveform, duration } = await analyzeMediaWaveform(blob, 80);
        const asset: MediaAsset = {
          id: uid('asset'),
          name: `Seslendirme ${new Date().toLocaleTimeString()}`,
          kind: 'audio',
          mime: blob.type,
          duration: Math.max(0.5, duration || 3),
          width: 0,
          height: 0,
          sizeBytes: blob.size,
          objectUrl: URL.createObjectURL(blob),
          thumbnails: [],
          waveform,
          blobData: blob,
        };
        this.project.assets.push(asset);
        this.appendAssetToTimeline(asset, true);
        this.showToast('Seslendirme zaman çizgisine eklendi');
      };
      this.voiceRecorder = rec;
      this.voiceRecording = true;
      rec.start();
      this.renderLeftDrawer();
      this.showToast('Mikrofon kaydı başladı...');
    } catch {
      this.showToast('Mikrofon izni verilmedi veya cihaz desteklemiyor');
    }
  }

  private bindGlobalShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'editor') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePlay();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        this.splitAtPlayhead();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.deleteSelectedClip();
      } else if (e.key.toLowerCase() === 'm') {
        this.project.markers.push({
          id: uid('mk'),
          time: Math.round(this.currentTime * 100) / 100,
          label: `İşaret ${this.project.markers.length + 1}`,
          color: '#ffbe0b',
        });
        this.renderTimeline();
      }
    });
  }

  private bindDesktopBridges(): void {
    window.CutCraftDesktop?.onOpenAboutModal?.(() => openAboutModal());
    window.CutCraftDesktop?.onOpenNativeFile?.((payload) => {
      if (this.screen === 'home') this.createBlankProject('16:9');
      void this.handleImportedFiles([payload]);
    });
    window.CutCraftDesktop?.onExternalAICommand?.(async (cmd) => {
      if (this.screen === 'home') this.openProjectInEditor(createDemoProject());
      if (cmd.prompt) {
        await this.aiPanel?.submitPrompt(cmd.prompt);
        window.CutCraftDesktop?.sendExternalAIResult(cmd.requestId, true, { accepted: true });
      }
    });
  }
}

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
