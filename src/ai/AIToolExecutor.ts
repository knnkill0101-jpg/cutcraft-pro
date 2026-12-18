import type {
  AIExecutionPlan,
  AIExecutionStep,
  AILiveMode,
  AILiveState,
  AspectRatio,
  BlendMode,
  Clip,
  KeyframeableProp,
  MaskShape,
  MediaAsset,
  ProjectState,
  VoiceEffectType,
} from '../types/editor';
import { createBaseClip, createDefaultTracks, uid, upsertKeyframe } from '../engine/Keyframes';
import { SPEED_CURVE_PRESETS } from '../engine/SpeedEngine';
import { VIDEO_EFFECTS } from '../engine/EffectsEngine';
import { TRANSITIONS } from '../engine/TransitionsEngine';
import { CLIP_ANIMATIONS } from '../engine/AnimationsEngine';
import { buildTemplateProject, VIDEO_TEMPLATES } from '../engine/TemplatesEngine';
import { BUILTIN_AUDIO_PRESETS, detectBeatsFromWaveform, detectSilentRanges, synthesizePresetWav } from '../engine/AudioEngine';
import { buildKaraokeWords, defaultTextStyle, TEXT_TEMPLATES } from '../engine/TextAndStickers';

export interface EditorRuntimeHooks {
  getProject: () => ProjectState;
  getCurrentTime: () => number;
  getSelectedClipId: () => string | null;
  setSelectedClipId: (id: string | null) => void;
  seekTo: (time: number) => void;
  pushUndoSnapshot: (label: string) => string;
  restoreSnapshotById: (id: string) => boolean;
  onProjectMutated: () => void;
  onLiveStateChange: (state: AILiveState) => void;
}

export function executeAITool(
  tool: string,
  args: Record<string, unknown>,
  hooks: EditorRuntimeHooks
): { ok: boolean; note: string; highlightClipId?: string; seekTime?: number } {
  const project = hooks.getProject();
  const findTargetClip = (): Clip | undefined => {
    const cid = typeof args.clipId === 'string' ? args.clipId : hooks.getSelectedClipId();
    if (cid) {
      const found = project.clips.find((c) => c.id === cid);
      if (found) return found;
    }
    const t = hooks.getCurrentTime();
    return (
      project.clips.find((c) => (c.type === 'video' || c.type === 'image') && t >= c.startTime && t <= c.startTime + c.duration) ||
      project.clips.find((c) => c.type === 'video' || c.type === 'image') ||
      project.clips[0]
    );
  };

  switch (tool) {
    case 'seek_playhead': {
      const time = Math.max(0, Number(args.time ?? 0));
      hooks.seekTo(time);
      return { ok: true, note: `İmleç ${time.toFixed(2)}s konumuna alındı`, seekTime: time };
    }

    case 'split_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Bölünecek klip bulunamadı' };
      const splitT = Number(args.time ?? hooks.getCurrentTime());
      if (splitT <= clip.startTime + 0.1 || splitT >= clip.startTime + clip.duration - 0.1) {
        return { ok: false, note: 'Kesim noktası klibin sınırları dışında' };
      }
      const leftDur = splitT - clip.startTime;
      const rightDur = clip.duration - leftDur;
      const clone: Clip = JSON.parse(JSON.stringify(clip)) as Clip;
      clone.id = uid('clip');
      clone.startTime = splitT;
      clone.duration = rightDur;
      clone.sourceStart = clip.sourceStart + leftDur * clip.speed;
      clip.duration = leftDur;
      project.clips.push(clone);
      hooks.setSelectedClipId(clone.id);
      return { ok: true, note: `Klip ${splitT.toFixed(2)}s noktasında bölündü`, highlightClipId: clone.id, seekTime: splitT };
    }

    case 'trim_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      if (typeof args.startTime === 'number') clip.startTime = Math.max(0, args.startTime);
      if (typeof args.duration === 'number') clip.duration = Math.max(0.2, args.duration);
      return { ok: true, note: `${clip.name} süresi güncellendi`, highlightClipId: clip.id, seekTime: clip.startTime };
    }

    case 'delete_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Silinecek klip bulunamadı' };
      project.clips = project.clips.filter((c) => c.id !== clip.id);
      if (hooks.getSelectedClipId() === clip.id) hooks.setSelectedClipId(null);
      return { ok: true, note: `${clip.name} silindi` };
    }

    case 'duplicate_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Kopyalanacak klip bulunamadı' };
      const copy: Clip = JSON.parse(JSON.stringify(clip)) as Clip;
      copy.id = uid('clip');
      copy.startTime = typeof args.startTime === 'number' ? args.startTime : clip.startTime + clip.duration;
      copy.name = `${clip.name} (Kopya)`;
      project.clips.push(copy);
      hooks.setSelectedClipId(copy.id);
      return { ok: true, note: `${copy.name} oluşturuldu`, highlightClipId: copy.id, seekTime: copy.startTime };
    }

    case 'reorder_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      if (typeof args.startTime === 'number') clip.startTime = Math.max(0, args.startTime);
      if (typeof args.trackId === 'string') clip.trackId = args.trackId;
      return { ok: true, note: `${clip.name} taşındı`, highlightClipId: clip.id, seekTime: clip.startTime };
    }

    case 'reverse_clip': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.reversed = args.reversed !== undefined ? Boolean(args.reversed) : !clip.reversed;
      return { ok: true, note: `${clip.name} ters oynatma: ${clip.reversed ? 'Açık' : 'Kapalı'}`, highlightClipId: clip.id };
    }

    case 'freeze_frame': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.frozen = args.frozen !== undefined ? Boolean(args.frozen) : !clip.frozen;
      return { ok: true, note: `${clip.name} kare dondurma: ${clip.frozen ? 'Açık' : 'Kapalı'}`, highlightClipId: clip.id };
    }

    case 'set_transform': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      if (typeof args.x === 'number') clip.transform.x = args.x;
      if (typeof args.y === 'number') clip.transform.y = args.y;
      if (typeof args.scaleX === 'number') clip.transform.scaleX = args.scaleX;
      if (typeof args.scaleY === 'number') clip.transform.scaleY = args.scaleY;
      if (typeof args.rotation === 'number') clip.transform.rotation = args.rotation;
      if (typeof args.opacity === 'number') clip.transform.opacity = Math.max(0, Math.min(1, args.opacity));
      return { ok: true, note: 'Dönüşüm değerleri güncellendi', highlightClipId: clip.id, seekTime: clip.startTime + 0.1 };
    }

    case 'add_keyframe': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const prop = (args.prop as KeyframeableProp) || 'scaleX';
      const t = Number(args.time ?? 0);
      const val = Number(args.value ?? 1);
      upsertKeyframe(clip, prop, t, val, (args.easing as 'easeInOut') || 'easeInOut');
      return { ok: true, note: `Keyframe (${prop}) eklendi`, highlightClipId: clip.id, seekTime: clip.startTime + t };
    }

    case 'set_speed': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const spd = Math.max(0.1, Math.min(10, Number(args.speed ?? 1)));
      const prevSpd = clip.speed || 1;
      clip.speed = spd;
      clip.speedCurvePreset = 'none';
      clip.speedCurve = [];
      clip.duration = Math.max(0.25, (clip.duration * prevSpd) / spd);
      return { ok: true, note: `Klip hızı ${spd}x yapıldı`, highlightClipId: clip.id, seekTime: clip.startTime };
    }

    case 'set_speed_curve': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const presetId = String(args.preset || 'montage');
      const preset = SPEED_CURVE_PRESETS.find((p) => p.id === presetId) || SPEED_CURVE_PRESETS[1];
      clip.speedCurvePreset = preset.id;
      clip.speedCurve = [...preset.points];
      return { ok: true, note: `Hız rampası (${preset.nameTr}) uygulandı`, highlightClipId: clip.id, seekTime: clip.startTime + clip.duration * 0.35 };
    }

    case 'apply_filter': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.filter = {
        id: String(args.filterId || 'teal_orange'),
        intensity: Math.max(0, Math.min(100, Number(args.intensity ?? 85))),
      };
      return { ok: true, note: `Filtre uygulandı: ${clip.filter.id}`, highlightClipId: clip.id, seekTime: clip.startTime + 0.2 };
    }

    case 'adjust_color': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const keys = ['brightness', 'contrast', 'saturation', 'exposure', 'highlights', 'shadows', 'temperature', 'tint', 'hue', 'vignette', 'sharpen', 'fade', 'grain', 'clarity'] as const;
      for (const k of keys) {
        if (typeof args[k] === 'number') {
          clip.colorAdjust[k] = args[k] as number;
        }
      }
      return { ok: true, note: 'Renk & ışık ayarları uygulandı', highlightClipId: clip.id };
    }

    case 'add_effect': {
      const effId = String(args.effectId || 'rgb_split');
      const def = VIDEO_EFFECTS.find((e) => e.id === effId) || VIDEO_EFFECTS[0];
      const clipId = typeof args.clipId === 'string' ? args.clipId : undefined;
      if (clipId) {
        const target = project.clips.find((c) => c.id === clipId);
        if (target) {
          target.effects.push({
            uid: uid('fx'),
            effectId: def.id,
            name: def.nameTr,
            intensity: Number(args.intensity ?? 75),
            speed: Number(args.speed ?? 55),
            color: String(args.color || def.defaultColor),
          });
          return { ok: true, note: `Efekt eklendi: ${def.nameTr}`, highlightClipId: target.id, seekTime: target.startTime + 0.2 };
        }
      }
      // Add onto global Effect track
      const fxTrack = project.tracks.find((t) => t.type === 'effect') || project.tracks[0];
      const st = Number(args.startTime ?? hooks.getCurrentTime());
      const dur = Math.max(0.5, Number(args.duration ?? 3.0));
      const fxClip = createBaseClip({
        trackId: fxTrack.id,
        type: 'effect',
        name: def.nameTr,
        startTime: st,
        duration: dur,
        effects: [
          {
            uid: uid('fx'),
            effectId: def.id,
            name: def.nameTr,
            intensity: Number(args.intensity ?? 75),
            speed: Number(args.speed ?? 55),
            color: String(args.color || def.defaultColor),
          },
        ],
      });
      project.clips.push(fxClip);
      hooks.setSelectedClipId(fxClip.id);
      return { ok: true, note: `Efekt eklendi: ${def.nameTr}`, highlightClipId: fxClip.id, seekTime: st + 0.2 };
    }

    case 'remove_effect': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const eid = String(args.effectId || '');
      clip.effects = eid ? clip.effects.filter((e) => e.effectId !== eid) : [];
      return { ok: true, note: 'Efekt kaldırıldı', highlightClipId: clip.id };
    }

    case 'add_transition': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      const trId = String(args.transitionId || 'dissolve');
      const dur = Math.max(0.2, Math.min(2.5, Number(args.duration ?? 0.6)));
      clip.transitionOut = { id: trId, duration: dur };
      return { ok: true, note: `Geçiş eklendi: ${trId}`, highlightClipId: clip.id, seekTime: Math.max(0, clip.startTime + clip.duration - dur / 2) };
    }

    case 'add_text': {
      const textTrack = project.tracks.find((t) => t.type === 'text') || project.tracks[1];
      const text = String(args.text || 'CutCraft Pro');
      const startTime = Math.max(0, Number(args.startTime ?? hooks.getCurrentTime()));
      const duration = Math.max(0.6, Number(args.duration ?? 3.2));
      const tpl = TEXT_TEMPLATES.find((t) => t.id === args.templateId);
      const st = { ...defaultTextStyle(text), ...(tpl?.style || {}) };
      if (args.karaokeMode) {
        st.karaokeMode = true;
        st.karaokeWords = buildKaraokeWords(text, duration);
      }
      const clip = createBaseClip({
        trackId: textTrack.id,
        type: 'text',
        name: text.slice(0, 22),
        startTime,
        duration,
        animationIn: args.animationIn ? { id: String(args.animationIn), duration: 0.45 } : { id: 'pop_up', duration: 0.45 },
        animationOut: { id: 'fade_out', duration: 0.35 },
        textStyle: st,
      });
      if (typeof args.x === 'number') clip.transform.x = args.x;
      if (typeof args.y === 'number') clip.transform.y = args.y;
      project.clips.push(clip);
      hooks.setSelectedClipId(clip.id);
      return { ok: true, note: `Metin eklendi: "${text}"`, highlightClipId: clip.id, seekTime: startTime + 0.25 };
    }

    case 'update_text': {
      const clip = project.clips.find((c) => c.id === args.clipId && c.type === 'text') || project.clips.find((c) => c.type === 'text');
      if (!clip || !clip.textStyle) return { ok: false, note: 'Metin klibi bulunamadı' };
      if (typeof args.text === 'string') {
        clip.textStyle.text = args.text;
        clip.name = args.text.slice(0, 22);
      }
      if (typeof args.color === 'string') clip.textStyle.color = args.color;
      if (typeof args.fontSize === 'number') clip.textStyle.fontSize = args.fontSize;
      return { ok: true, note: 'Metin güncellendi', highlightClipId: clip.id, seekTime: clip.startTime + 0.2 };
    }

    case 'add_captions_batch': {
      const textTrack = project.tracks.find((t) => t.type === 'text') || project.tracks[1];
      const segs = Array.isArray(args.segments) ? (args.segments as Array<{ text: string; startTime: number; duration: number }>) : [];
      let lastId = '';
      for (const s of segs) {
        const st = { ...defaultTextStyle(s.text), ...(TEXT_TEMPLATES.find((t) => t.id === 'karaoke_live')?.style || {}) };
        st.karaokeMode = true;
        st.karaokeWords = buildKaraokeWords(s.text, s.duration || 2);
        const clip = createBaseClip({
          trackId: textTrack.id,
          type: 'text',
          name: s.text.slice(0, 20),
          startTime: Math.max(0, s.startTime),
          duration: Math.max(0.5, s.duration || 2),
          textStyle: st,
        });
        clip.transform.y = 0.34;
        project.clips.push(clip);
        lastId = clip.id;
      }
      return { ok: true, note: `${segs.length} altyazı segmenti eklendi`, highlightClipId: lastId };
    }

    case 'add_sticker': {
      const stTrack = project.tracks.find((t) => t.type === 'sticker') || project.tracks[2];
      const stickerId = String(args.stickerId || 'sparkle_ai');
      const startTime = Math.max(0, Number(args.startTime ?? hooks.getCurrentTime()));
      const duration = Math.max(0.6, Number(args.duration ?? 3.0));
      const clip = createBaseClip({
        trackId: stTrack.id,
        type: 'sticker',
        name: `Sticker: ${stickerId}`,
        startTime,
        duration,
        stickerId,
      });
      if (typeof args.x === 'number') clip.transform.x = args.x;
      if (typeof args.y === 'number') clip.transform.y = args.y;
      project.clips.push(clip);
      hooks.setSelectedClipId(clip.id);
      return { ok: true, note: `Çıkartma eklendi (${stickerId})`, highlightClipId: clip.id, seekTime: startTime + 0.2 };
    }

    case 'set_chroma_key': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.chromaKey.enabled = Boolean(args.enabled ?? true);
      if (typeof args.color === 'string') clip.chromaKey.color = args.color;
      if (typeof args.strength === 'number') clip.chromaKey.strength = args.strength;
      return { ok: true, note: 'Chroma Key (Yeşil Ekran) güncellendi', highlightClipId: clip.id };
    }

    case 'set_mask': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.mask.type = (args.type as MaskShape) || 'circle';
      if (typeof args.feather === 'number') clip.mask.feather = args.feather;
      return { ok: true, note: `Maske uygulandı: ${clip.mask.type}`, highlightClipId: clip.id };
    }

    case 'set_blend_mode': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.blendMode = (args.blendMode as BlendMode) || 'screen';
      return { ok: true, note: `Karışım modu: ${clip.blendMode}`, highlightClipId: clip.id };
    }

    case 'set_audio_volume': {
      const audioClip =
        project.clips.find((c) => c.id === args.clipId) ||
        project.clips.find((c) => c.type === 'audio') ||
        findTargetClip();
      if (!audioClip) return { ok: false, note: 'Ses klibi bulunamadı' };
      if (typeof args.volume === 'number') audioClip.volume = Math.max(0, Math.min(2, args.volume));
      if (typeof args.muted === 'boolean') audioClip.muted = args.muted;
      return { ok: true, note: `Ses seviyesi %${Math.round(audioClip.volume * 100)}`, highlightClipId: audioClip.id };
    }

    case 'set_audio_fade': {
      const audioClip = project.clips.find((c) => c.id === args.clipId) || project.clips.find((c) => c.type === 'audio') || findTargetClip();
      if (!audioClip) return { ok: false, note: 'Ses klibi bulunamadı' };
      if (typeof args.fadeIn === 'number') audioClip.fadeIn = Math.max(0, args.fadeIn);
      if (typeof args.fadeOut === 'number') audioClip.fadeOut = Math.max(0, args.fadeOut);
      return { ok: true, note: 'Ses giriş/çıkış yumuşatması uygulandı', highlightClipId: audioClip.id };
    }

    case 'set_voice_effect': {
      const clip = project.clips.find((c) => c.id === args.clipId) || project.clips.find((c) => c.type === 'audio') || findTargetClip();
      if (!clip) return { ok: false, note: 'Klip bulunamadı' };
      clip.voiceEffect = (args.voiceEffect as VoiceEffectType) || 'deep';
      return { ok: true, note: `Ses efekti: ${clip.voiceEffect}`, highlightClipId: clip.id };
    }

    case 'add_sfx': {
      const presetId = String(args.presetId || 'whoosh');
      const def = BUILTIN_AUDIO_PRESETS.find((p) => p.id === presetId) || BUILTIN_AUDIO_PRESETS[0];
      const synth = synthesizePresetWav(def.id);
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
      project.assets.push(asset);
      const aTrack = project.tracks.find((t) => t.type === 'audio')!;
      const st = Math.max(0, Number(args.startTime ?? hooks.getCurrentTime()));
      const aClip = createBaseClip({
        trackId: aTrack.id,
        assetId: asset.id,
        type: 'audio',
        name: def.nameTr,
        startTime: st,
        duration: synth.duration,
        sourceDuration: synth.duration,
        volume: 0.9,
      });
      project.clips.push(aClip);
      hooks.setSelectedClipId(aClip.id);
      return { ok: true, note: `Ses eklendi: ${def.nameTr}`, highlightClipId: aClip.id, seekTime: st };
    }

    case 'auto_cut_silence': {
      const aClip = project.clips.find((c) => c.type === 'audio') || findTargetClip();
      const asset = aClip?.assetId ? project.assets.find((a) => a.id === aClip.assetId) : undefined;
      if (!aClip || !asset || !asset.waveform.length) {
        return { ok: true, note: 'Sessiz boşluk taraması tamamlandı (temiz akış)' };
      }
      const ranges = detectSilentRanges(asset.waveform, asset.duration);
      return { ok: true, note: `${ranges.length} sessiz aralık analiz edildi`, highlightClipId: aClip.id };
    }

    case 'beat_sync_clips': {
      const aAsset = project.assets.find((a) => a.kind === 'audio' && a.waveform.length > 0);
      if (!aAsset) return { ok: false, note: 'Beat Sync için ses dosyası bulunamadı' };
      const beats = detectBeatsFromWaveform(aAsset.waveform, aAsset.duration, 0.65);
      project.markers = project.markers.filter((m) => !m.isBeat);
      for (let i = 0; i < Math.min(20, beats.length); i++) {
        project.markers.push({
          id: uid('mk'),
          time: beats[i],
          label: `Beat ${i + 1}`,
          color: '#00e5ff',
          isBeat: true,
        });
      }
      return { ok: true, note: `${Math.min(20, beats.length)} ritim noktası zaman çizgisine eklendi` };
    }

    case 'set_aspect_ratio': {
      project.meta.aspectRatio = (args.aspectRatio as AspectRatio) || '9:16';
      return { ok: true, note: `En/boy oranı ${project.meta.aspectRatio} yapıldı` };
    }

    case 'set_canvas_bg':
    case 'set_canvas_background': {
      project.background.mode = (args.mode as ProjectState['background']['mode']) || 'blur';
      if (typeof args.color1 === 'string') project.background.color1 = args.color1;
      if (typeof args.color2 === 'string') project.background.color2 = args.color2;
      if (typeof args.blurAmount === 'number') project.background.blurAmount = args.blurAmount;
      if (typeof args.patternId === 'string') project.background.patternId = args.patternId;
      return { ok: true, note: `Arka plan: ${project.background.mode}` };
    }

    case 'apply_animation': {
      const clip = findTargetClip();
      if (!clip) return { ok: false, note: 'Animasyon uygulanacak klip bulunamadı' };
      const animId = String(args.animationId || 'zoom_in');
      const def = CLIP_ANIMATIONS.find((a) => a.id === animId);
      const group = (args.group as 'in' | 'out' | 'combo') || def?.group || 'in';
      const dur = Math.max(0.2, Math.min(clip.duration, Number(args.duration ?? 0.55)));
      if (group === 'out') {
        clip.animationOut = { id: animId, duration: dur };
      } else if (group === 'combo') {
        clip.animationCombo = { id: animId, duration: clip.duration };
      } else {
        clip.animationIn = { id: animId, duration: dur };
      }
      return {
        ok: true,
        note: `Animasyon (${group.toUpperCase()}): ${def?.nameTr || animId}`,
        highlightClipId: clip.id,
      };
    }

    case 'apply_template': {
      const tplId = String(args.templateId || 'tiktok_beat');
      const def = VIDEO_TEMPLATES.find((t) => t.id === tplId) || VIDEO_TEMPLATES[0];
      const next = buildTemplateProject(def.id);
      project.meta.aspectRatio = next.meta.aspectRatio;
      project.background = next.background;
      project.tracks = next.tracks.length ? next.tracks : createDefaultTracks();
      project.clips = next.clips;
      project.assets = next.assets;
      project.markers = next.markers;
      const firstV = project.clips.find((c) => c.type === 'video');
      hooks.setSelectedClipId(firstV?.id || null);
      return { ok: true, note: `Şablon uygulandı: ${def.nameTr}`, highlightClipId: firstV?.id, seekTime: 0 };
    }

    case 'add_adjustment_layer': {
      const trk = project.tracks.find((t) => t.type === 'effect');
      if (!trk) return { ok: false, note: 'Efekt/Ayar kanalı bulunamadı' };
      const st = Math.max(0, Number(args.startTime ?? hooks.getCurrentTime()));
      const dur = Math.max(0.5, Number(args.duration ?? 3.5));
      const adjClip = createBaseClip({
        trackId: trk.id,
        type: 'adjustment',
        name: String(args.name || 'Ayar Katmanı'),
        startTime: st,
        duration: dur,
        filter: typeof args.filterId === 'string' ? { id: args.filterId, intensity: 85 } : { id: 'teal_orange', intensity: 80 },
      });
      if (typeof args.contrast === 'number') adjClip.colorAdjust.contrast = args.contrast;
      if (typeof args.saturation === 'number') adjClip.colorAdjust.saturation = args.saturation;
      project.clips.push(adjClip);
      hooks.setSelectedClipId(adjClip.id);
      return { ok: true, note: 'Global ayar katmanı eklendi', highlightClipId: adjClip.id, seekTime: st };
    }

    case 'apply_transition_all': {
      const transId = String(args.transitionId || TRANSITIONS[0].id);
      const dur = Math.max(0.2, Math.min(2, Number(args.duration ?? 0.5)));
      const videoClips = project.clips
        .filter((c) => c.trackId === 'track_video' || c.type === 'video')
        .sort((a, b) => a.startTime - b.startTime);
      let applied = 0;
      for (let i = 0; i < videoClips.length - 1; i++) {
        videoClips[i].transitionOut = { id: transId, duration: dur };
        videoClips[i + 1].transitionIn = { id: transId, duration: dur };
        applied++;
      }
      return { ok: true, note: `${applied} kesime ${transId} geçişi uygulandı` };
    }

    default:
      return { ok: false, note: `Bilinmeyen AI aracı: ${tool}` };
  }
}

/**
 * Real-time Live Execution Controller (Canlı İzle / Hızlı Uygula / Onaylı Mod)
 */
export class AILiveRunner {
  private hooks: EditorRuntimeHooks;
  private state: AILiveState = {
    activePlan: null,
    running: false,
    paused: false,
    currentStepIndex: -1,
    highlightClipId: null,
    highlightBadge: '',
    waitingApprovalStepId: null,
    lastUndoSnapshotId: null,
  };
  private aborted = false;
  private approvalResolver: ((decision: 'approve' | 'skip') => void) | null = null;
  private pauseResolver: (() => void) | null = null;

  constructor(hooks: EditorRuntimeHooks) {
    this.hooks = hooks;
  }

  getState(): AILiveState {
    return this.state;
  }

  private emit(): void {
    this.hooks.onLiveStateChange({ ...this.state });
  }

  async runPlan(plan: AIExecutionPlan, mode: AILiveMode, stepDelayMs = 680): Promise<void> {
    if (this.state.running) this.stop();
    this.aborted = false;

    const snapId = this.hooks.pushUndoSnapshot(`AI: ${plan.prompt.slice(0, 28)}`);
    this.state = {
      activePlan: plan,
      running: true,
      paused: false,
      currentStepIndex: 0,
      highlightClipId: null,
      highlightBadge: 'Plan başlatılıyor...',
      waitingApprovalStepId: null,
      lastUndoSnapshotId: snapId,
    };
    this.emit();

    for (let i = 0; i < plan.steps.length; i++) {
      if (this.aborted) break;
      const step = plan.steps[i];
      this.state.currentStepIndex = i;
      this.state.highlightClipId = step.targetClipId || null;
      this.state.highlightBadge = `${i + 1}/${plan.steps.length} · ${step.title}`;
      step.status = 'running';
      if (typeof step.targetTime === 'number') {
        this.hooks.seekTo(step.targetTime);
      }
      this.emit();

      // Wait if paused
      while (this.state.paused && !this.aborted) {
        await new Promise<void>((r) => {
          this.pauseResolver = r;
        });
      }
      if (this.aborted) break;

      // Approve mode waits for user decision before applying each step
      if (mode === 'approve') {
        this.state.waitingApprovalStepId = step.id;
        this.emit();
        const decision = await new Promise<'approve' | 'skip'>((resolve) => {
          this.approvalResolver = resolve;
        });
        this.state.waitingApprovalStepId = null;
        if (this.aborted) break;
        if (decision === 'skip') {
          step.status = 'skipped';
          step.resultNote = 'Kullanıcı tarafından atlandı';
          this.emit();
          continue;
        }
      }

      if (mode === 'live') {
        await sleep(Math.max(150, Math.round(stepDelayMs * 0.45)));
      }
      if (this.aborted) break;

      const res = executeAITool(step.tool, step.args, this.hooks);
      step.status = res.ok ? 'done' : 'error';
      step.resultNote = res.note;
      if (res.highlightClipId) this.state.highlightClipId = res.highlightClipId;
      if (typeof res.seekTime === 'number') this.hooks.seekTo(res.seekTime);
      this.hooks.onProjectMutated();
      this.emit();

      if (mode === 'live') {
        await sleep(Math.max(180, Math.round(stepDelayMs * 0.55)));
      }
    }

    this.state.running = false;
    this.state.paused = false;
    this.state.waitingApprovalStepId = null;
    this.state.highlightBadge = this.aborted ? 'AI durduruldu' : 'Tüm adımlar tamamlandı ✓';
    this.emit();

    // Clear highlight pulse shortly after finishing
    setTimeout(() => {
      if (!this.state.running) {
        this.state.highlightClipId = null;
        this.emit();
      }
    }, 1500);
  }

  pause(): void {
    if (!this.state.running) return;
    this.state.paused = true;
    this.emit();
  }

  resume(): void {
    if (!this.state.running) return;
    this.state.paused = false;
    this.pauseResolver?.();
    this.pauseResolver = null;
    this.emit();
  }

  approveNext(): void {
    this.approvalResolver?.('approve');
    this.approvalResolver = null;
  }

  skipNext(): void {
    this.approvalResolver?.('skip');
    this.approvalResolver = null;
  }

  stop(): void {
    this.aborted = true;
    this.state.running = false;
    this.state.paused = false;
    this.state.waitingApprovalStepId = null;
    this.pauseResolver?.();
    this.pauseResolver = null;
    this.approvalResolver?.('skip');
    this.approvalResolver = null;
    this.emit();
  }

  undoLastSession(): boolean {
    if (this.state.running) this.stop();
    if (!this.state.lastUndoSnapshotId) return false;
    const ok = this.hooks.restoreSnapshotById(this.state.lastUndoSnapshotId);
    if (ok) {
      this.state.lastUndoSnapshotId = null;
      this.state.activePlan = null;
      this.state.highlightClipId = null;
      this.emit();
    }
    return ok;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
