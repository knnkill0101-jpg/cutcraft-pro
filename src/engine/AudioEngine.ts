import type { Clip, MediaAsset, VoiceEffectType } from '../types/editor';

export interface SfxPresetDef {
  id: string;
  nameTr: string;
  nameEn: string;
  category: 'trans' | 'gaming' | 'vlog' | 'cinema' | 'music';
  duration: number;
}

export const BUILTIN_AUDIO_PRESETS: SfxPresetDef[] = [
  // Transitions & Swoosh (6)
  { id: 'whoosh', nameTr: 'Hızlı Geçiş (Whoosh)', nameEn: 'Whoosh Swoosh', category: 'trans', duration: 0.7 },
  { id: 'riser', nameTr: 'Gerilim Yükselici', nameEn: 'Riser Swell', category: 'trans', duration: 2.0 },
  { id: 'glitch_zap', nameTr: 'Glitch Çarpma', nameEn: 'Glitch Zap', category: 'trans', duration: 0.5 },
  { id: 'record_scratch', nameTr: 'Plak Durdurma', nameEn: 'Record Scratch', category: 'trans', duration: 0.65 },
  { id: 'snap_whip', nameTr: 'Kamçı Şaklatma', nameEn: 'Whip Snap', category: 'trans', duration: 0.45 },
  { id: 'reverse_suck', nameTr: 'Ters Emme Geçiş', nameEn: 'Reverse Vacuum', category: 'trans', duration: 0.9 },

  // Gaming (6)
  { id: 'laser_pew', nameTr: 'Lazer Atışı (Pew)', nameEn: 'Laser Pew', category: 'gaming', duration: 0.45 },
  { id: 'coin_collect', nameTr: 'Altın Toplama', nameEn: 'Coin Pickup', category: 'gaming', duration: 0.5 },
  { id: 'level_up', nameTr: 'Seviye Atlama', nameEn: 'Level Up', category: 'gaming', duration: 1.1 },
  { id: 'sword_slash', nameTr: 'Kılıç Darbesi', nameEn: 'Sword Slash', category: 'gaming', duration: 0.55 },
  { id: 'power_shield', nameTr: 'Kalkan Güçlenmesi', nameEn: 'Power Shield', category: 'gaming', duration: 0.95 },
  { id: 'hit_marker', nameTr: 'Vuruş İşareti (Hit)', nameEn: 'Hit Marker', category: 'gaming', duration: 0.2 },

  // Vlog & Social (6)
  { id: 'pop_click', nameTr: 'Balon Pop', nameEn: 'Bubble Pop', category: 'vlog', duration: 0.25 },
  { id: 'shutter', nameTr: 'Kamera Deklanşör', nameEn: 'Camera Shutter', category: 'vlog', duration: 0.35 },
  { id: 'bell_ding', nameTr: 'Bildirim Zili', nameEn: 'Notification Ding', category: 'vlog', duration: 0.9 },
  { id: 'cash_chime', nameTr: 'Başarı Çanı', nameEn: 'Success Chime', category: 'vlog', duration: 0.8 },
  { id: 'typing_keys', nameTr: 'Klavye Yazma', nameEn: 'Keyboard Type', category: 'vlog', duration: 1.4 },
  { id: 'applause', nameTr: 'Kalabalık Alkış', nameEn: 'Crowd Applause', category: 'vlog', duration: 2.2 },

  // Cinema & Atmosphere (5)
  { id: 'boom_drop', nameTr: 'Sinematik Bas Patlama', nameEn: 'Cinema Boom', category: 'cinema', duration: 1.6 },
  { id: 'bass_hit', nameTr: 'Sub-Bas Vuruş (808)', nameEn: '808 Bass Hit', category: 'cinema', duration: 1.2 },
  { id: 'heartbeat', nameTr: 'Kalp Atışı', nameEn: 'Heartbeat', category: 'cinema', duration: 1.8 },
  { id: 'clock_tick', nameTr: 'Saat Tik-Tak', nameEn: 'Clock Tick', category: 'cinema', duration: 2.0 },
  { id: 'rain_ambience', nameTr: 'Yağmur Atmosferi', nameEn: 'Rain Ambience', category: 'cinema', duration: 3.0 },

  // Music Loops (5)
  { id: 'lofi_beat', nameTr: 'Lo-Fi Chill Beat (10s)', nameEn: 'Lo-Fi Chill Beat (10s)', category: 'music', duration: 10 },
  { id: 'trap_pulse', nameTr: 'Enerjik Trap Beat (10s)', nameEn: 'Energetic Trap (10s)', category: 'music', duration: 10 },
  { id: 'synth_wave', nameTr: 'Synthwave Arp (10s)', nameEn: 'Synthwave Arp (10s)', category: 'music', duration: 10 },
  { id: 'phonk_drift', nameTr: 'Phonk Drift Bas (10s)', nameEn: 'Phonk Drift (10s)', category: 'music', duration: 10 },
  { id: 'cinema_pad', nameTr: 'Sinematik Atmosfer (10s)', nameEn: 'Cinema Drone (10s)', category: 'music', duration: 10 },
];

export function extractWaveformFromBuffer(audioBuffer: AudioBuffer, bars = 120): number[] {
  const ch = audioBuffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(ch.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.001;
  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    let peak = 0;
    for (let j = 0; j < blockSize && start + j < ch.length; j += Math.max(1, Math.floor(blockSize / 32))) {
      const v = Math.abs(ch[start + j]);
      if (v > peak) peak = v;
    }
    if (peak > maxPeak) maxPeak = peak;
    peaks.push(peak);
  }
  return peaks.map((p) => Math.min(1, p / maxPeak));
}

export async function analyzeMediaWaveform(blob: Blob, bars = 100): Promise<{ waveform: number[]; duration: number }> {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return { waveform: defaultWaveform(bars), duration: 0 };
    const ctx = new AudioCtx();
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    const waveform = extractWaveformFromBuffer(decoded, bars);
    const duration = decoded.duration;
    void ctx.close();
    return { waveform, duration };
  } catch {
    return { waveform: defaultWaveform(bars), duration: 0 };
  }
}

export function defaultWaveform(bars = 80): number[] {
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    out.push(0.25 + 0.55 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17)));
  }
  return out;
}

/**
 * Detects beat timestamps from a waveform array for CapCut Beat Sync.
 */
export function detectBeatsFromWaveform(waveform: number[], duration: number, sensitivity = 0.62): number[] {
  if (!waveform.length || duration <= 0.2) return [];
  const beats: number[] = [];
  const minGap = 0.28;
  let lastBeat = -10;
  for (let i = 1; i < waveform.length - 1; i++) {
    const v = waveform[i];
    if (v >= sensitivity && v >= waveform[i - 1] && v >= waveform[i + 1]) {
      const t = (i / waveform.length) * duration;
      if (t - lastBeat >= minGap) {
        beats.push(Math.round(t * 100) / 100);
        lastBeat = t;
      }
    }
  }
  return beats;
}

/**
 * Detects silent spans from a waveform array for 1-click Auto Cut Silence.
 */
export function detectSilentRanges(
  waveform: number[],
  duration: number,
  threshold = 0.12,
  minSilenceSec = 0.45
): Array<{ start: number; end: number }> {
  if (!waveform.length || duration <= 0.5) return [];
  const stepSec = duration / waveform.length;
  const ranges: Array<{ start: number; end: number }> = [];
  let silStart: number | null = null;
  for (let i = 0; i < waveform.length; i++) {
    const t = i * stepSec;
    if (waveform[i] <= threshold) {
      if (silStart === null) silStart = t;
    } else if (silStart !== null) {
      if (t - silStart >= minSilenceSec) {
        ranges.push({ start: silStart, end: t });
      }
      silStart = null;
    }
  }
  if (silStart !== null && duration - silStart >= minSilenceSec) {
    ranges.push({ start: silStart, end: duration });
  }
  return ranges;
}

/**
 * Procedurally synthesizes real WAV audio blobs 100% offline for SFX & music loops.
 */
export function synthesizePresetWav(presetId: string): { blob: Blob; waveform: number[]; duration: number } {
  const def = BUILTIN_AUDIO_PRESETS.find((p) => p.id === presetId) || BUILTIN_AUDIO_PRESETS[0];
  const sampleRate = 22050;
  const totalSamples = Math.max(1, Math.floor(sampleRate * def.duration));
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const u = t / def.duration;
    let s = 0;

    switch (def.id) {
      case 'whoosh': {
        const env = Math.sin(u * Math.PI);
        const noise = (Math.random() * 2 - 1) * 0.45;
        const tone = Math.sin(2 * Math.PI * (140 + 420 * u) * t) * 0.35;
        s = (noise + tone) * env;
        break;
      }
      case 'glitch_zap': {
        const env = 1 - u;
        const stepFreq = 180 + ((Math.floor(t * 60) * 197) % 900);
        s = Math.sign(Math.sin(2 * Math.PI * stepFreq * t)) * 0.5 * env;
        break;
      }
      case 'boom_drop': {
        const env = Math.exp(-t * 2.4);
        const freq = 140 * Math.exp(-t * 3.2) + 42;
        const sub = Math.sin(2 * Math.PI * freq * t);
        const punch = (Math.random() * 2 - 1) * Math.exp(-t * 24) * 0.4;
        s = (sub * 0.8 + punch) * env;
        break;
      }
      case 'pop_click': {
        const env = Math.exp(-t * 22);
        s = Math.sin(2 * Math.PI * (340 + 900 * u) * t) * env * 0.85;
        break;
      }
      case 'riser': {
        const env = Math.pow(u, 1.5);
        const freq = 110 + 980 * Math.pow(u, 2);
        s = (Math.sin(2 * Math.PI * freq * t) * 0.55 + (Math.random() * 2 - 1) * 0.2) * env;
        break;
      }
      case 'shutter': {
        const burst1 = t < 0.04 ? (Math.random() * 2 - 1) * 0.8 : 0;
        const burst2 = t > 0.12 && t < 0.16 ? (Math.random() * 2 - 1) * 0.7 : 0;
        s = burst1 + burst2;
        break;
      }
      case 'bell_ding': {
        const env = Math.exp(-t * 4.5);
        s = (Math.sin(2 * Math.PI * 1046.5 * t) * 0.6 + Math.sin(2 * Math.PI * 2093 * t) * 0.3) * env;
        break;
      }
      case 'cash_chime': {
        const env1 = t < 0.14 ? Math.exp(-t * 14) : 0;
        const env2 = t >= 0.14 ? Math.exp(-(t - 0.14) * 6) : 0;
        s = Math.sin(2 * Math.PI * 1318 * t) * env1 * 0.7 + Math.sin(2 * Math.PI * 1975 * t) * env2 * 0.7;
        break;
      }
      case 'lofi_beat': {
        const beatPos = (t * 1.6) % 1; // ~96 BPM
        const kick = Math.sin(2 * Math.PI * (120 * Math.exp(-beatPos * 14) + 45) * beatPos) * Math.exp(-beatPos * 8) * 0.55;
        const chordNotes = [220, 261.63, 329.63, 392];
        const bar = Math.floor(t / 2.5) % 4;
        const shift = [1, 1.122, 0.89, 1.059][bar];
        let pad = 0;
        for (const n of chordNotes) pad += Math.sin(2 * Math.PI * n * shift * t) * 0.08;
        s = kick + pad * (0.7 + 0.3 * Math.sin(t * 2));
        break;
      }
      case 'trap_pulse': {
        const step = (t * 2.333) % 1; // 140 BPM
        const kick = Math.sin(2 * Math.PI * (150 * Math.exp(-step * 18) + 42) * step) * Math.exp(-step * 7) * 0.65;
        const hat = ((t * 9.333) % 1) < 0.08 ? (Math.random() * 2 - 1) * 0.25 : 0;
        const arpNotes = [220, 261.6, 329.6, 440];
        const arp = Math.sin(2 * Math.PI * arpNotes[Math.floor(t * 4.666) % 4] * t) * 0.16;
        s = kick + hat + arp;
        break;
      }
      case 'synth_wave': {
        const notes = [130.81, 164.81, 196.0, 246.94, 261.63, 196.0, 164.81, 146.83];
        const idx = Math.floor(t * 6) % notes.length;
        const bass = Math.sign(Math.sin(2 * Math.PI * (notes[idx] * 0.5) * t)) * 0.22;
        const lead = Math.sin(2 * Math.PI * notes[idx] * 2 * t) * 0.24;
        s = bass + lead;
        break;
      }
      case 'record_scratch': {
        const freq = 420 - 300 * Math.abs(Math.sin(u * Math.PI * 3));
        s = Math.sin(2 * Math.PI * freq * t + Math.sin(t * 95) * 2) * (1 - u) * 0.7;
        break;
      }
      case 'snap_whip': {
        const env = Math.exp(-t * 18);
        s = ((Math.random() * 2 - 1) * 0.65 + Math.sin(2 * Math.PI * (900 - 650 * u) * t) * 0.5) * env;
        break;
      }
      case 'reverse_suck': {
        const env = Math.pow(u, 2.2);
        s = ((Math.random() * 2 - 1) * 0.35 + Math.sin(2 * Math.PI * (90 + 780 * env) * t) * 0.5) * env;
        break;
      }
      case 'laser_pew': {
        const freq = 1400 * Math.exp(-u * 3.8) + 120;
        s = Math.sin(2 * Math.PI * freq * t) * (1 - u) * 0.75;
        break;
      }
      case 'coin_collect': {
        const f = u < 0.28 ? 987.77 : 1318.51;
        s = Math.sin(2 * Math.PI * f * t) * Math.exp(-u * 4.5) * 0.7;
        break;
      }
      case 'level_up': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        const n = notes[Math.min(3, Math.floor(u * 4))];
        s = Math.sin(2 * Math.PI * n * t) * (1 - u * 0.4) * 0.65;
        break;
      }
      case 'sword_slash': {
        const env = Math.exp(-u * 6);
        const metallic = Math.sin(2 * Math.PI * (2400 - 1100 * u) * t) * 0.4;
        const swoosh = (Math.random() * 2 - 1) * 0.55;
        s = (metallic + swoosh) * env;
        break;
      }
      case 'power_shield': {
        const f = 220 + 620 * u;
        s = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * (f * 1.5) * t)) * Math.sin(u * Math.PI) * 0.48;
        break;
      }
      case 'hit_marker': {
        const env = Math.exp(-t * 32);
        s = (Math.sin(2 * Math.PI * 1850 * t) * 0.6 + (Math.random() * 2 - 1) * 0.5) * env;
        break;
      }
      case 'typing_keys': {
        const step = (t * 9) % 1;
        const click = step < 0.08 ? Math.sin(2 * Math.PI * 1200 * step) * 0.6 + (Math.random() * 2 - 1) * 0.3 : 0;
        s = click;
        break;
      }
      case 'applause': {
        const band = (Math.random() * 2 - 1) * 0.42 * (0.65 + 0.35 * Math.sin(t * 9));
        s = band * Math.min(1, u * 4) * Math.min(1, (1 - u) * 3);
        break;
      }
      case 'bass_hit': {
        const env = Math.exp(-t * 3.1);
        const freq = 95 * Math.exp(-t * 6) + 38;
        s = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 1.8) * env * 0.85;
        break;
      }
      case 'heartbeat': {
        const cycle = (t * 1.2) % 1;
        const lub = cycle < 0.16 ? Math.sin(2 * Math.PI * 58 * cycle) * Math.exp(-cycle * 18) : 0;
        const dub = cycle > 0.24 && cycle < 0.4 ? Math.sin(2 * Math.PI * 48 * (cycle - 0.24)) * Math.exp(-(cycle - 0.24) * 18) : 0;
        s = (lub + dub) * 0.9;
        break;
      }
      case 'clock_tick': {
        const beat = (t * 2) % 1;
        const freq = Math.floor(t * 2) % 2 === 0 ? 1600 : 1200;
        s = beat < 0.03 ? Math.sin(2 * Math.PI * freq * beat) * Math.exp(-beat * 90) * 0.8 : 0;
        break;
      }
      case 'rain_ambience': {
        const white = (Math.random() * 2 - 1) * 0.26;
        const drop = ((t * 17) % 1) < 0.02 ? Math.sin(2 * Math.PI * 1900 * t) * 0.14 : 0;
        s = (white + drop) * Math.min(1, u * 5) * Math.min(1, (1 - u) * 4);
        break;
      }
      case 'phonk_drift': {
        const beat = (t * 2.15) % 1;
        const cowbell = [540, 810, 640, 540][Math.floor(t * 4.3) % 4];
        const kick = Math.sin(2 * Math.PI * (140 * Math.exp(-beat * 16) + 40) * beat) * Math.exp(-beat * 7) * 0.7;
        const cb = Math.sin(2 * Math.PI * cowbell * t) * Math.exp(-((t * 4.3) % 1) * 9) * 0.28;
        s = Math.tanh(kick + cb);
        break;
      }
      default: {
        // Cinema drone
        const f1 = Math.sin(2 * Math.PI * 65.4 * t) * 0.35;
        const f2 = Math.sin(2 * Math.PI * 98.0 * t) * 0.25;
        const f3 = Math.sin(2 * Math.PI * 196.0 * t) * 0.14 * (0.5 + 0.5 * Math.sin(t * 0.8));
        s = (f1 + f2 + f3) * Math.min(1, t * 1.5) * Math.min(1, (def.duration - t) * 1.5);
        break;
      }
    }

    samples[i] = Math.max(-0.98, Math.min(0.98, s));
  }

  const wavBlob = encodePcmToWavBlob(samples, sampleRate);
  const bars = Math.min(120, Math.max(24, Math.round(def.duration * 12)));
  const blockSize = Math.max(1, Math.floor(samples.length / bars));
  const waveform: number[] = [];
  for (let i = 0; i < bars; i++) {
    let peak = 0;
    const start = i * blockSize;
    for (let j = 0; j < blockSize && start + j < samples.length; j += Math.max(1, Math.floor(blockSize / 16))) {
      const v = Math.abs(samples[start + j]);
      if (v > peak) peak = v;
    }
    waveform.push(Math.min(1, peak));
  }
  return { blob: wavBlob, waveform, duration: def.duration };
}

export function encodePcmToWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Live Web Audio multi-clip playback & DSP mixer (EQ, Pan, Voice FX, Fade, Noise Reduction).
 */
export class LiveAudioMixer {
  private ctx: AudioContext | null = null;
  private activeNodes = new Map<
    string,
    {
      el: HTMLMediaElement;
      source: MediaElementAudioSourceNode;
      gain: GainNode;
      pan: StereoPannerNode;
      eqFilters: BiquadFilterNode[];
      hpFilter: BiquadFilterNode;
    }
  >();

  ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    return this.ctx;
  }

  attachMediaElement(assetId: string, el: HTMLMediaElement): void {
    const ctx = this.ensureContext();
    if (!ctx || this.activeNodes.has(assetId)) return;
    try {
      const source = ctx.createMediaElementSource(el);
      const hpFilter = ctx.createBiquadFilter();
      hpFilter.type = 'highpass';
      hpFilter.frequency.value = 20;

      const freqs = [60, 230, 910, 3600, 14000];
      const eqFilters = freqs.map((f, idx) => {
        const bq = ctx.createBiquadFilter();
        bq.type = idx === 0 ? 'lowshelf' : idx === freqs.length - 1 ? 'highshelf' : 'peaking';
        bq.frequency.value = f;
        bq.Q.value = 1.0;
        return bq;
      });

      const pan = ctx.createStereoPanner();
      const gain = ctx.createGain();

      let head: AudioNode = source;
      head.connect(hpFilter);
      head = hpFilter;
      for (const f of eqFilters) {
        head.connect(f);
        head = f;
      }
      head.connect(pan);
      pan.connect(gain);
      gain.connect(ctx.destination);

      this.activeNodes.set(assetId, { el, source, gain, pan, eqFilters, hpFilter });
    } catch {
      // Fallback: native HTMLMediaElement volume still applies
    }
  }

  updateClipAudio(clip: Clip, asset: MediaAsset, localTime: number, playing: boolean, trackMuted: boolean): void {
    const node = this.activeNodes.get(asset.id);
    if (!node) return;
    let vol = clip.muted || trackMuted ? 0 : Math.max(0, Math.min(2, clip.volume));
    if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
      vol *= Math.max(0, localTime / clip.fadeIn);
    }
    const rem = clip.duration - localTime;
    if (clip.fadeOut > 0 && rem < clip.fadeOut) {
      vol *= Math.max(0, rem / clip.fadeOut);
    }
    if (!playing) vol = 0;

    node.gain.gain.value = vol;
    node.pan.pan.value = Math.max(-1, Math.min(1, clip.pan));
    node.hpFilter.frequency.value = clip.noiseReduction ? 140 : 20;

    // EQ + Voice FX tonal shaping
    const eq = [clip.eq.band60, clip.eq.band230, clip.eq.band910, clip.eq.band3600, clip.eq.band14k];
    const vfxBoost = voiceEffectEqDelta(clip.voiceEffect);
    for (let i = 0; i < 5; i++) {
      node.eqFilters[i].gain.value = Math.max(-18, Math.min(18, eq[i] + vfxBoost[i]));
    }
    if (clip.voiceEffect === 'tremolo' && playing) {
      node.gain.gain.value = vol * (0.45 + 0.55 * Math.abs(Math.sin(localTime * 18)));
    }
  }

  muteUnused(activeAssetIds: Set<string>): void {
    for (const [id, node] of this.activeNodes.entries()) {
      if (!activeAssetIds.has(id)) {
        node.gain.gain.value = 0;
        if (!node.el.paused) node.el.pause();
      }
    }
  }
}

function voiceEffectEqDelta(fx: VoiceEffectType): [number, number, number, number, number] {
  switch (fx) {
    case 'deep':
      return [10, 6, -4, -8, -10];
    case 'chipmunk':
      return [-10, -6, 4, 9, 10];
    case 'megaphone':
      return [-12, -4, 11, 8, -9];
    case 'robot':
      return [-6, 8, -6, 9, -4];
    case 'vinyl':
      return [-5, 3, 2, -6, -11];
    default:
      return [0, 0, 0, 0, 0];
  }
}
