import type {
  AIConfig,
  AIExecutionPlan,
  AIExecutionStep,
  AIProviderId,
  ProjectState,
} from '../types/editor';
import { uid } from '../engine/Keyframes';
import { nativeHttpFetch } from './NativeHttpBridge';
import { FILTER_PRESETS } from '../engine/ColorEngine';
import { VIDEO_EFFECTS } from '../engine/EffectsEngine';
import { TRANSITIONS } from '../engine/TransitionsEngine';

const AI_CONFIG_KEY = 'cutcraft_ai_config_v1';

export function defaultAIConfig(): AIConfig {
  return {
    provider: 'offline',
    apiKey: '',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'gemini-2.5-flash',
    sendVisionFrame: true,
    liveMode: 'live',
    stepDelayMs: 680,
    externalBridgeEnabled: false,
    externalBridgePort: 47821,
    externalBridgeToken: 'cc-' + Math.random().toString(36).slice(2, 10),
  };
}

export function loadAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return defaultAIConfig();
    return { ...defaultAIConfig(), ...(JSON.parse(raw) as Partial<AIConfig>) };
  } catch {
    return defaultAIConfig();
  }
}

export function saveAIConfig(cfg: AIConfig): void {
  try {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage limits
  }
}

export const PROVIDER_DEFAULTS: Record<
  AIProviderId,
  { labelTr: string; labelEn: string; defaultModel: string; defaultBaseUrl: string; needsKey: boolean }
> = {
  offline: {
    labelTr: 'Dahili Akıllı AI (Çevrimdışı • Anahtarsız)',
    labelEn: 'Built-in Smart AI (Offline • Zero Key)',
    defaultModel: 'cutcraft-smart-planner-v1',
    defaultBaseUrl: '',
    needsKey: false,
  },
  gemini: {
    labelTr: 'Google Gemini API',
    labelEn: 'Google Gemini API',
    defaultModel: 'gemini-2.5-flash',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    needsKey: true,
  },
  openai: {
    labelTr: 'OpenAI (GPT-4o / GPT-4.1)',
    labelEn: 'OpenAI (GPT-4o / GPT-4.1)',
    defaultModel: 'gpt-4o-mini',
    defaultBaseUrl: 'https://api.openai.com/v1',
    needsKey: true,
  },
  claude: {
    labelTr: 'Anthropic Claude',
    labelEn: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    needsKey: true,
  },
  local: {
    labelTr: 'Yerel AI (Ollama / LM Studio)',
    labelEn: 'Local AI (Ollama / LM Studio)',
    defaultModel: 'llama3.2',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    needsKey: false,
  },
  custom: {
    labelTr: 'Özel API (Groq / DeepSeek / OpenRouter)',
    labelEn: 'Custom OpenAI-Compatible API',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    needsKey: true,
  },
};

export function buildProjectContextSummary(
  project: ProjectState,
  currentTime: number,
  selectedClipId: string | null
): string {
  const ctxObj = {
    projectName: project.meta.name,
    aspectRatio: project.meta.aspectRatio,
    resolution: project.meta.resolution,
    fps: project.meta.fps,
    playheadSec: Math.round(currentTime * 100) / 100,
    selectedClipId,
    tracks: project.tracks.map((t) => ({ id: t.id, type: t.type, name: t.name })),
    clips: project.clips.map((c) => ({
      id: c.id,
      trackId: c.trackId,
      type: c.type,
      name: c.name,
      startTime: Math.round(c.startTime * 100) / 100,
      duration: Math.round(c.duration * 100) / 100,
      speed: c.speed,
      filter: c.filter.id,
      effects: c.effects.map((e) => e.effectId),
      text: c.textStyle?.text,
      volume: c.volume,
    })),
    markers: project.markers.map((m) => ({ time: m.time, label: m.label, isBeat: m.isBeat })),
    availableFilters: FILTER_PRESETS.slice(0, 20).map((f) => f.id),
    availableEffects: VIDEO_EFFECTS.slice(0, 28).map((e) => e.id),
    availableTransitions: TRANSITIONS.slice(0, 18).map((t) => t.id),
  };
  return JSON.stringify(ctxObj);
}

const SYSTEM_PROMPT = `You are CutCraft Pro Live AI Video Director.
You receive the user's editing instruction in Turkish or English plus the live timeline JSON state.
Respond ONLY with valid JSON matching this exact schema (no markdown fences, no commentary outside JSON):
{
  "summary": "Short friendly summary in Turkish explaining the planned edits",
  "steps": [
    {
      "title": "Short step label (max 40 chars)",
      "description": "What this step changes",
      "tool": "<tool_name>",
      "targetClipId": "<optional clip id>",
      "targetTime": 0,
      "args": { ... }
    }
  ]
}

Available tools & args:
- seek_playhead: { "time": number }
- split_clip: { "clipId"?: string, "time": number }
- trim_clip: { "clipId": string, "startTime"?: number, "duration"?: number }
- delete_clip: { "clipId": string }
- duplicate_clip: { "clipId": string, "startTime"?: number }
- reverse_clip: { "clipId": string, "reversed": boolean }
- freeze_frame: { "clipId": string, "frozen": boolean }
- set_transform: { "clipId": string, "x"?: number, "y"?: number, "scaleX"?: number, "scaleY"?: number, "rotation"?: number, "opacity"?: number }
- add_keyframe: { "clipId": string, "prop": "x"|"y"|"scaleX"|"scaleY"|"rotation"|"opacity", "time": number, "value": number, "easing"?: "easeInOut"|"bounce"|"spring" }
- set_speed: { "clipId": string, "speed": number }
- set_speed_curve: { "clipId": string, "preset": "montage"|"hero"|"bullet"|"jump"|"flashIn"|"flashOut"|"none" }
- apply_filter: { "clipId"?: string, "filterId": string, "intensity": number }
- adjust_color: { "clipId"?: string, "brightness"?: number, "contrast"?: number, "saturation"?: number, "temperature"?: number, "vignette"?: number, "grain"?: number }
- add_effect: { "clipId"?: string, "effectId": string, "intensity"?: number, "speed"?: number, "startTime"?: number, "duration"?: number }
- add_transition: { "clipId": string, "transitionId": string, "duration"?: number }
- add_text: { "text": string, "startTime"?: number, "duration"?: number, "templateId"?: string, "animationIn"?: string, "y"?: number, "karaokeMode"?: boolean }
- update_text: { "clipId": string, "text"?: string, "color"?: string, "fontSize"?: number }
- add_captions_batch: { "segments": [{ "text": string, "startTime": number, "duration": number }] }
- add_sticker: { "stickerId": string, "startTime"?: number, "duration"?: number, "x"?: number, "y"?: number }
- set_chroma_key: { "clipId": string, "enabled": boolean, "color"?: string, "strength"?: number }
- set_mask: { "clipId": string, "type": "none"|"linear"|"mirror"|"circle"|"rect"|"heart"|"star", "feather"?: number }
- set_audio_volume: { "clipId"?: string, "volume": number, "muted"?: boolean }
- set_audio_fade: { "clipId"?: string, "fadeIn"?: number, "fadeOut"?: number }
- set_voice_effect: { "clipId": string, "voiceEffect": "none"|"deep"|"chipmunk"|"robot"|"echo"|"megaphone"|"vinyl" }
- add_sfx: { "presetId": "whoosh"|"glitch_zap"|"boom_drop"|"pop_click"|"riser"|"shutter"|"bell_ding"|"cash_chime"|"lofi_beat"|"trap_pulse"|"synth_wave"|"cinema_pad", "startTime"?: number }
- auto_cut_silence: { "clipId"?: string }
- beat_sync_clips: {}
- set_aspect_ratio: { "aspectRatio": "16:9"|"9:16"|"1:1"|"4:5"|"4:3"|"21:9" }
- set_canvas_bg: { "mode": "solid"|"gradient"|"blur"|"pattern", "color1"?: string, "color2"?: string }
- apply_smart_template: { "style": "viral_reels"|"cinematic"|"cyberpunk"|"vlog" }`;

export async function testAIConnection(cfg: AIConfig): Promise<{ ok: boolean; latencyMs: number; detail: string }> {
  const start = performance.now();
  if (cfg.provider === 'offline') {
    return {
      ok: true,
      latencyMs: 1,
      detail: 'Dahili Akıllı AI hazır — internet veya API anahtarı olmadan doğrudan çalışır.',
    };
  }

  try {
    if (cfg.provider === 'gemini') {
      const url = `${cfg.baseUrl.replace(/\/$/, '')}/models?key=${encodeURIComponent(cfg.apiKey.trim())}`;
      const res = await nativeHttpFetch({ url, method: 'GET' });
      const ms = Math.round(performance.now() - start);
      return res.ok
        ? { ok: true, latencyMs: ms, detail: `Gemini bağlantısı başarılı (${ms} ms)` }
        : { ok: false, latencyMs: ms, detail: res.error || `HTTP ${res.status}` };
    }

    if (cfg.provider === 'claude') {
      const res = await nativeHttpFetch({
        url: `${cfg.baseUrl.replace(/\/$/, '')}/messages`,
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': cfg.apiKey.trim(),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: cfg.model || 'claude-sonnet-4-20250514',
          max_tokens: 16,
          messages: [{ role: 'user', content: 'ping' }],
        }),
      });
      const ms = Math.round(performance.now() - start);
      return res.ok
        ? { ok: true, latencyMs: ms, detail: `Claude bağlantısı başarılı (${ms} ms)` }
        : { ok: false, latencyMs: ms, detail: res.error || `HTTP ${res.status}` };
    }

    // OpenAI / Local Ollama / Custom OpenAI-compatible
    const base = cfg.baseUrl.replace(/\/$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;
    const res = await nativeHttpFetch({ url: `${base}/models`, method: 'GET', headers });
    const ms = Math.round(performance.now() - start);
    return res.ok
      ? { ok: true, latencyMs: ms, detail: `AI sunucusuna bağlanıldı (${ms} ms)` }
      : { ok: false, latencyMs: ms, detail: res.error || `HTTP ${res.status}` };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - start),
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function generateAIPlan(
  prompt: string,
  cfg: AIConfig,
  project: ProjectState,
  currentTime: number,
  selectedClipId: string | null,
  visionFrameBase64?: string
): Promise<AIExecutionPlan> {
  if (cfg.provider === 'offline') {
    return buildOfflineSmartPlan(prompt, project, currentTime, selectedClipId);
  }

  const contextJson = buildProjectContextSummary(project, currentTime, selectedClipId);
  const userContent = `User Request:\n${prompt}\n\nLive Project State:\n${contextJson}`;

  let rawText = '';

  if (cfg.provider === 'gemini') {
    const parts: unknown[] = [{ text: `${SYSTEM_PROMPT}\n\n${userContent}` }];
    if (cfg.sendVisionFrame && visionFrameBase64) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: visionFrameBase64.replace(/^data:image\/\w+;base64,/, ''),
        },
      });
    }
    const url = `${cfg.baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(cfg.model || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;
    const res = await nativeHttpFetch({
      url,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) throw new Error(res.error || `Gemini hata: ${res.status}`);
    const data = JSON.parse(res.body) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else if (cfg.provider === 'claude') {
    const content: unknown[] = [{ type: 'text', text: userContent }];
    if (cfg.sendVisionFrame && visionFrameBase64) {
      content.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: 'image/jpeg',
          data: visionFrameBase64.replace(/^data:image\/\w+;base64,/, ''),
        },
      });
    }
    const res = await nativeHttpFetch({
      url: `${cfg.baseUrl.replace(/\/$/, '')}/messages`,
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model || 'claude-sonnet-4-20250514',
        max_tokens: 1800,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content }],
      }),
    });
    if (!res.ok) throw new Error(res.error || `Claude hata: ${res.status}`);
    const data = JSON.parse(res.body) as { content?: Array<{ text?: string }> };
    rawText = data.content?.[0]?.text || '';
  } else {
    // OpenAI, Ollama, Custom
    const base = cfg.baseUrl.replace(/\/$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.apiKey.trim()) headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;

    const uContent: unknown =
      cfg.sendVisionFrame && visionFrameBase64 && cfg.provider !== 'local'
        ? [
            { type: 'text', text: userContent },
            { type: 'image_url', image_url: { url: visionFrameBase64 } },
          ]
        : userContent;

    const res = await nativeHttpFetch({
      url: `${base}/chat/completions`,
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model || 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: uContent },
        ],
      }),
    });
    if (!res.ok) throw new Error(res.error || `AI API hata: ${res.status}`);
    const data = JSON.parse(res.body) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawText = data.choices?.[0]?.message?.content || '';
  }

  return parseRawAIPlan(rawText, prompt, cfg.provider);
}

function parseRawAIPlan(rawText: string, prompt: string, provider: AIProviderId): AIExecutionPlan {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const jsonSlice = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const parsed = JSON.parse(jsonSlice) as {
    summary?: string;
    steps?: Array<Partial<AIExecutionStep>>;
  };

  const steps: AIExecutionStep[] = (parsed.steps || []).map((s, idx) => ({
    id: uid(`step${idx}`),
    title: s.title || `Adım ${idx + 1}`,
    description: s.description || s.tool || '',
    tool: s.tool || 'seek_playhead',
    args: s.args || {},
    targetClipId: s.targetClipId,
    targetTime: typeof s.targetTime === 'number' ? s.targetTime : undefined,
    status: 'pending',
  }));

  return {
    id: uid('plan'),
    prompt,
    summary: parsed.summary || 'AI kurgu planı hazır.',
    provider,
    steps,
    createdAt: Date.now(),
  };
}

/**
 * Rich Deterministic Offline Smart AI Planner (Turkish + English natural language parser)
 * So AI Studio + Live Step-by-Step Tracking works 100% offline with zero API keys.
 */
export function buildOfflineSmartPlan(
  prompt: string,
  project: ProjectState,
  currentTime: number,
  selectedClipId: string | null
): AIExecutionPlan {
  const p = prompt.toLowerCase();
  const steps: AIExecutionStep[] = [];
  const mainClips = project.clips
    .filter((c) => c.type === 'video' || c.type === 'image')
    .sort((a, b) => a.startTime - b.startTime);
  const targetClip =
    project.clips.find((c) => c.id === selectedClipId) ||
    mainClips.find((c) => currentTime >= c.startTime && currentTime <= c.startTime + c.duration) ||
    mainClips[0];

  const addStep = (
    title: string,
    description: string,
    tool: string,
    args: Record<string, unknown>,
    targetTime = currentTime,
    targetClipId = targetClip?.id
  ) => {
    steps.push({
      id: uid('step'),
      title,
      description,
      tool,
      args,
      targetClipId,
      targetTime,
      status: 'pending',
    });
  };

  // Aspect ratio keywords
  if (p.includes('9:16') || p.includes('reels') || p.includes('tiktok') || p.includes('shorts') || p.includes('dikey')) {
    addStep('9:16 Dikey Format', 'Tuval Reels/TikTok 9:16 boyutuna geçiriliyor', 'set_aspect_ratio', { aspectRatio: '9:16' }, 0);
    addStep('Bulanık Arka Plan', 'Kenar boşlukları bulanık arka planla dolduruluyor', 'set_canvas_bg', { mode: 'blur', blurAmount: 28 }, 0);
  } else if (p.includes('1:1') || p.includes('kare') || p.includes('instagram')) {
    addStep('1:1 Kare Format', 'Tuval 1:1 kare formata geçiriliyor', 'set_aspect_ratio', { aspectRatio: '1:1' }, 0);
  } else if (p.includes('16:9') || p.includes('youtube') || p.includes('yatay')) {
    addStep('16:9 YouTube Formatı', 'Tuval 16:9 sinema formatına alınıyor', 'set_aspect_ratio', { aspectRatio: '16:9' }, 0);
  }

  // Split / Cut keywords
  if (p.includes('kes') || p.includes('böl') || p.includes('split')) {
    const timeMatch = p.match(/(\d+(?:[.,]\d+)?)\s*(?:sn|saniye|s\b)/);
    const splitT = timeMatch ? parseFloat(timeMatch[1].replace(',', '.')) : Math.max(1.5, currentTime || 2.5);
    addStep('Oynatma İmleci Konumla', `${splitT.toFixed(1)}s noktasına gidiliyor`, 'seek_playhead', { time: splitT }, splitT);
    addStep('Klibi İkiye Böl', `${splitT.toFixed(1)}s konumunda hassas kesim yapılıyor`, 'split_clip', { time: splitT }, splitT);
  }

  // Auto-cut silence
  if (p.includes('sessiz') || p.includes('silence')) {
    addStep('Sessizlikleri Kes', 'Ses dalgasındaki boşluklar otomatik kırpılıyor', 'auto_cut_silence', {}, 0);
  }

  // Beat sync
  if (p.includes('ritim') || p.includes('beat')) {
    addStep('Beat Sync Eşitle', 'Klip kesimleri müzik ritim noktalarına hizalanıyor', 'beat_sync_clips', {}, 0);
  }

  // Smart Viral / Cinema / Cyberpunk presets
  if (p.includes('sinematik') || p.includes('cinema') || p.includes('film')) {
    addStep('Sinema Renk LUT', 'Turkuaz & Turuncu sinematik renk derecesi uygulanıyor', 'apply_filter', { filterId: 'teal_orange', intensity: 88 }, targetClip?.startTime || 0);
    addStep('2.35:1 Sinema Barı', 'Üst ve alt sinematik letterbox barları ekleniyor', 'add_effect', { effectId: 'letterbox', intensity: 90, startTime: 0, duration: 12 }, 0);
    addStep('Vinyet & Kontrast', 'Sinematik vinyet ve derinlik artırılıyor', 'adjust_color', { contrast: 14, vignette: 32, saturation: 8 }, targetClip?.startTime || 0);
  } else if (p.includes('cyber') || p.includes('neon') || p.includes('siber')) {
    addStep('Cyberpunk Renk Tonu', 'Cyberpunk neon LUT filtresi uygulanıyor', 'apply_filter', { filterId: 'cyberpunk', intensity: 92 }, 0);
    addStep('Neon Kenar Efekti', 'Parlayan neon kenar çizgileri ekleniyor', 'add_effect', { effectId: 'neon_edge', intensity: 72, startTime: 0, duration: 4 }, 1);
  }

  // Specific Effects
  if (p.includes('glitch')) {
    addStep('Dijital Glitch Efekti', 'Zaman çizgisine Glitch efekti ekleniyor', 'add_effect', { effectId: 'digital_glitch', intensity: 78, speed: 65, startTime: currentTime, duration: 2.5 }, currentTime);
    addStep('Glitch SFX Sesi', 'Efektle senkron glitch ses efekti yerleştiriliyor', 'add_sfx', { presetId: 'glitch_zap', startTime: currentTime }, currentTime);
  }
  if (p.includes('vhs') || p.includes('retro')) {
    addStep('VHS Kaset Efekti', '90lar VHS tarama ve renk kayması ekleniyor', 'add_effect', { effectId: 'vhs_tape', intensity: 80, startTime: currentTime, duration: 4 }, currentTime);
  }
  if (p.includes('kar') || p.includes('snow')) {
    addStep('Kar Yağışı Efekti', 'Sahneye animasyonlu kar parçacıkları ekleniyor', 'add_effect', { effectId: 'snowfall', intensity: 75, startTime: 0, duration: 6 }, 0);
  }
  if (p.includes('yağmur') || p.includes('rain')) {
    addStep('Yağmur Efekti', 'Atmosferik yağmur damlaları ekleniyor', 'add_effect', { effectId: 'rain_drops', intensity: 80, startTime: 0, duration: 6 }, 0);
  }
  if (p.includes('sarsıntı') || p.includes('shake') || p.includes('zoom')) {
    addStep('Ritim Zoom Efekti', 'Dinamik nabız yakınlaştırma ekleniyor', 'add_effect', { effectId: 'zoom_pulse', intensity: 75, startTime: currentTime, duration: 3 }, currentTime);
  }

  // Speed / Slow-mo / Speed Ramp
  if (p.includes('hız') || p.includes('ramp') || p.includes('yavaş') || p.includes('slow')) {
    if (p.includes('yavaş') || p.includes('slow')) {
      addStep('0.5x Ağır Çekim', 'Seçili klip akıcı ağır çekime alınıyor', 'set_speed', { speed: 0.5 }, targetClip?.startTime || 0);
    } else {
      addStep('Hero Hız Rampası', 'Hız eğrisi (Hero Speed Ramp) uygulanıyor', 'set_speed_curve', { preset: 'hero' }, targetClip?.startTime || 0);
    }
  }

  // Text / Title / Captions
  if (p.includes('başlık') || p.includes('yazı') || p.includes('metin') || p.includes('title') || p.includes('altyazı') || p.includes('karaoke')) {
    const quoted = prompt.match(/["“']([^"”']+)["”']/);
    const txt = quoted ? quoted[1] : p.includes('altyazı') ? 'CutCraft Pro ile Otomatik Altyazı' : 'YENİ BÖLÜM BAŞLIYOR';
    addStep(
      'Animasyonlu Metin Ekle',
      `"${txt}" metni sahneye ekleniyor`,
      'add_text',
      {
        text: txt,
        startTime: Math.max(0, currentTime),
        duration: 3.2,
        templateId: p.includes('neon') ? 'neon_cyber' : 'karaoke_live',
        animationIn: 'pop_up',
        karaokeMode: true,
        y: p.includes('altyazı') ? 0.34 : -0.22,
      },
      currentTime
    );
  }

  // Transitions
  if (p.includes('geçiş') || p.includes('transition')) {
    addStep('Dinamik Geçiş Ekle', 'Klip birleşimine Whip Left geçişi ekleniyor', 'add_transition', { transitionId: 'whip_left', duration: 0.55 }, targetClip?.startTime || 0);
    addStep('Whoosh Geçiş Sesi', 'Geçiş noktasına Whoosh ses efekti konuluyor', 'add_sfx', { presetId: 'whoosh', startTime: Math.max(0, (targetClip?.startTime || 1) - 0.25) }, targetClip?.startTime || 0);
  }

  // Audio / Music / Voice
  if (p.includes('müzik') || p.includes('beat') || p.includes('ses')) {
    if (p.includes('kıs') || p.includes('düşür') || p.includes('lower')) {
      addStep('Arka Plan Sesini Düşür', 'Ses seviyesi %35 düzeyine indiriliyor', 'set_audio_volume', { volume: 0.35 }, 0);
    } else if (p.includes('ekle') || p.includes('trap') || p.includes('lofi')) {
      addStep('Müzik Pisti Ekle', 'Projeye enerjik arka plan ritmi ekleniyor', 'add_sfx', { presetId: p.includes('trap') ? 'trap_pulse' : 'lofi_beat', startTime: 0 }, 0);
    }
  }

  // Default comprehensive smart viral edit when prompt is broad (e.g. "Videoyu viral yap" / "Otomatik düzenle")
  if (steps.length === 0) {
    addStep('Sinematik Renk Derecesi', 'Canlı kontrast ve turkuaz-turuncu renk dengesi uygulanıyor', 'apply_filter', { filterId: 'teal_orange', intensity: 82 }, 0);
    addStep('Viral Açılış Başlığı', 'Karaoke vurgulu açılış metni yerleştiriliyor', 'add_text', { text: 'CUTCRAFT AI KURGU', startTime: 0.2, duration: 3.0, templateId: 'karaoke_live', animationIn: 'pop_up', karaokeMode: true, y: -0.24 }, 0.4);
    addStep('Dinamik Ritim Zoom', 'Giriş sahnesine ritim zoom efekti ekleniyor', 'add_effect', { effectId: 'zoom_pulse', intensity: 68, startTime: 0.5, duration: 2.5 }, 1.2);
    addStep('Whoosh Ses Efekti', 'Başlangıç geçişine Whoosh SFX ekleniyor', 'add_sfx', { presetId: 'whoosh', startTime: 0.1 }, 0.2);
    addStep('Öne Çıkan Sticker', 'Canlı rozet çıkartması yerleştiriliyor', 'add_sticker', { stickerId: 'sparkle_ai', startTime: 0.4, duration: 2.8, x: 0.34, y: -0.32 }, 1.5);
  }

  return {
    id: uid('plan'),
    prompt,
    summary: `${steps.length} adımlı canlı AI kurgu planı oluşturuldu. Canlı Takip ile adım adım uygulanıyor.`,
    provider: 'offline',
    steps,
    createdAt: Date.now(),
  };
}
