import type { AspectRatio, MediaAsset, ProjectState } from '../types/editor';
import { createBaseClip, createDefaultTracks, uid } from './Keyframes';
import { SPEED_CURVE_PRESETS } from './SpeedEngine';
import { createGreenScreenSampleDataUrl, createThumbnailForTheme } from './SampleMediaGenerator';
import { synthesizePresetWav } from './AudioEngine';
import { buildKaraokeWords, defaultTextStyle, TEXT_TEMPLATES } from './TextAndStickers';

export interface VideoTemplateDef {
  id: string;
  nameTr: string;
  nameEn: string;
  aspectRatio: AspectRatio;
  durationLabel: string;
  badgeTr: string;
  gradient: string;
  descTr: string;
}

export const VIDEO_TEMPLATES: VideoTemplateDef[] = [
  {
    id: 'tiktok_beat',
    nameTr: 'TikTok Ritim Kurgu',
    nameEn: 'TikTok Beat Sync',
    aspectRatio: '9:16',
    durationLabel: '9.5s',
    badgeTr: 'Viral Beat',
    gradient: 'linear-gradient(135deg, #00e5ff, #7c5cff)',
    descTr: 'Trap beat uyumlu hızlı kesimler, zoom nabzı ve neon karaoke başlık.',
  },
  {
    id: 'gaming_pvp',
    nameTr: 'Oyun & PvP Highlight',
    nameEn: 'Gaming PvP Edit',
    aspectRatio: '16:9',
    durationLabel: '9.0s',
    badgeTr: 'Oyuncu Özel',
    gradient: 'linear-gradient(135deg, #ef4444, #f59e0b)',
    descTr: 'Killfeed başlık, nişangah sticker, kamera sarsıntısı ve sinematik patlama sesi.',
  },
  {
    id: 'cinema_vlog',
    nameTr: 'Sinematik 2.35:1 Vlog',
    nameEn: 'Cinema Vlog',
    aspectRatio: '16:9',
    durationLabel: '10.0s',
    badgeTr: 'Sinema LUT',
    gradient: 'linear-gradient(135deg, #0ea5e9, #f97316)',
    descTr: 'Turkuaz & Turuncu LUT, 2.35:1 sinema barı ve sıcak geçişler.',
  },
  {
    id: 'velocity_edit',
    nameTr: 'Velocity Hız Rampası',
    nameEn: 'Velocity Speed Ramp',
    aspectRatio: '9:16',
    durationLabel: '8.0s',
    badgeTr: 'Hız Eğrisi',
    gradient: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
    descTr: 'Montaj & Kahraman hız eğrileri, flaş geçişleri ve kombo zoom.',
  },
  {
    id: 'retro_vhs',
    nameTr: 'Retro 90s VHS Kaset',
    nameEn: '90s VHS Tape',
    aspectRatio: '4:5',
    durationLabel: '9.0s',
    badgeTr: 'Nostalji',
    gradient: 'linear-gradient(135deg, #f59e0b, #be185d)',
    descTr: 'Kodak Portra renk tonu, VHS tarih damgası, piksel çizgisi ve Lo-Fi ritim.',
  },
  {
    id: 'neon_promo',
    nameTr: 'Neon Siber Tanıtım',
    nameEn: 'Cyber Neon Promo',
    aspectRatio: '9:16',
    durationLabel: '8.5s',
    badgeTr: 'Reels / Shorts',
    gradient: 'linear-gradient(135deg, #06b6d4, #d946ef)',
    descTr: 'RGB Split, neon kenar efekti, parlak tanıtım başlığı ve synthwave.',
  },
  {
    id: 'podcast_karaoke',
    nameTr: 'Podcast Karaoke Altyazı',
    nameEn: 'Podcast Captions',
    aspectRatio: '9:16',
    durationLabel: '9.0s',
    badgeTr: 'Konuşma / Reels',
    gradient: 'linear-gradient(135deg, #10b981, #06b6d4)',
    descTr: 'Kelime kelime parlayan otomatik karaoke altyazı ve bulanık tuval.',
  },
  {
    id: 'product_showcase',
    nameTr: 'Ürün & Marka Vitrin',
    nameEn: 'Product Showcase',
    aspectRatio: '4:5',
    durationLabel: '8.0s',
    badgeTr: 'E-Ticaret',
    gradient: 'linear-gradient(135deg, #fde047, #f97316)',
    descTr: 'Temiz zoom girişi, altın ışıltılı başlık, bildirim sesi ve vurgu etiketi.',
  },
  {
    id: 'travel_montage',
    nameTr: 'Seyahat & Doğa Montajı',
    nameEn: 'Travel Montage',
    aspectRatio: '16:9',
    durationLabel: '10.0s',
    badgeTr: 'Keşfet',
    gradient: 'linear-gradient(135deg, #3b82f6, #14b8a6)',
    descTr: 'Altın dağlar ve okyanus sahneleri, Altın Saat LUT ve yumuşak çözülme.',
  },
  {
    id: 'slowmo_drama',
    nameTr: 'Dramatik Slow-Motion',
    nameEn: 'Dramatic Slow-Mo',
    aspectRatio: '9:16',
    durationLabel: '8.5s',
    badgeTr: 'Ağır Çekim',
    gradient: 'linear-gradient(135deg, #334155, #0f172a)',
    descTr: '0.45x ağır çekim, Leica siyah-beyaz görünüm, vinyet ve atmosferik drone.',
  },
  {
    id: 'photo_slideshow',
    nameTr: 'Hızlı Kare Slayt Show',
    nameEn: 'Square Slideshow',
    aspectRatio: '1:1',
    durationLabel: '8.0s',
    badgeTr: '1:1 Kare',
    gradient: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
    descTr: 'Instagram kare gönderi için dinamik kaydırmalı geçişli 3 sahneli kurgu.',
  },
  {
    id: 'before_after',
    nameTr: 'Öncesi / Sonrası Renk',
    nameEn: 'Before / After Grade',
    aspectRatio: '9:16',
    durationLabel: '8.0s',
    badgeTr: 'LUT Karşılaştır',
    gradient: 'linear-gradient(135deg, #22c55e, #0ea5e9)',
    descTr: 'Ham görüntü ile sinematik renk derecelendirmesini doğrusal geçişle kıyaslar.',
  },
];

function makeSampleVideoAsset(name: string, sampleTheme: string, duration = 5): MediaAsset {
  return {
    id: uid('asset'),
    name,
    kind: 'video',
    mime: 'video/procedural',
    duration,
    width: 1280,
    height: 720,
    sizeBytes: 0,
    objectUrl: '',
    thumbnails: createThumbnailForTheme(sampleTheme),
    waveform: [],
    isSample: true,
    sampleTheme,
  };
}

function makeSampleAudioAsset(presetId: string, name: string): MediaAsset {
  const synth = synthesizePresetWav(presetId);
  return {
    id: uid('asset'),
    name,
    kind: 'audio',
    mime: 'audio/wav',
    duration: synth.duration,
    width: 0,
    height: 0,
    sizeBytes: synth.blob.size,
    objectUrl: URL.createObjectURL(synth.blob),
    thumbnails: [],
    waveform: synth.waveform,
    isSample: true,
    blobData: synth.blob,
  };
}

export function buildTemplateProject(templateId: string): ProjectState {
  const def = VIDEO_TEMPLATES.find((t) => t.id === templateId) || VIDEO_TEMPLATES[0];
  const tracks = createDefaultTracks();

  const aCyber = makeSampleVideoAsset('Siber Şehir', 'cyber_city', 5);
  const aOcean = makeSampleVideoAsset('Gün Batımı Okyanus', 'sunset_ocean', 5);
  const aNeon = makeSampleVideoAsset('Neon Stüdyo', 'neon_studio', 4);
  const aGaming = makeSampleVideoAsset('Oyun Arenası', 'gaming_arena', 5);
  const aSpace = makeSampleVideoAsset('Uzay Galaksisi', 'space_galaxy', 5);
  const aMountain = makeSampleVideoAsset('Altın Dağlar', 'golden_mountains', 5);

  const audioPresetId =
    def.id === 'tiktok_beat' || def.id === 'velocity_edit'
      ? 'trap_pulse'
      : def.id === 'gaming_pvp' || def.id === 'neon_promo'
        ? 'synth_wave'
        : def.id === 'slowmo_drama'
          ? 'cinema_pad'
          : 'lofi_beat';

  const aMusic = makeSampleAudioAsset(audioPresetId, `${def.nameTr} Ses`);
  const aSfx = makeSampleAudioAsset(def.id === 'gaming_pvp' ? 'boom_drop' : 'whoosh', 'Efekt Sesi');

  const clips: ProjectState['clips'] = [];
  let aspectRatio = def.aspectRatio;

  // Main 3-scene base
  const themePick: Array<[MediaAsset, string, string]> =
    def.id === 'gaming_pvp'
      ? [
          [aGaming, 'Arena Giriş', 'camera_shake'],
          [aCyber, 'Kritik Vuruş', 'rgb_split'],
          [aSpace, 'Zafer Anı', 'neon_edge'],
        ]
      : def.id === 'travel_montage' || def.id === 'cinema_vlog'
        ? [
            [aMountain, 'Zirve Manzara', 'none'],
            [aOcean, 'Okyanus Sahil', 'none'],
            [aSpace, 'Gece Gökyüzü', 'none'],
          ]
        : [
            [aCyber, 'Sahne 1', 'none'],
            [aNeon, 'Sahne 2', 'none'],
            [aOcean, 'Sahne 3', 'none'],
          ];

  const dur1 = def.id === 'velocity_edit' ? 2.6 : 3.2;
  const dur2 = def.id === 'velocity_edit' ? 2.6 : 3.2;
  const dur3 = def.id === 'velocity_edit' ? 2.8 : 3.1;

  const v1 = createBaseClip({
    trackId: 'track_video',
    assetId: themePick[0][0].id,
    type: 'video',
    name: themePick[0][1],
    startTime: 0,
    duration: dur1,
    sourceDuration: themePick[0][0].duration,
    transitionOut: {
      id: def.id === 'velocity_edit' || def.id === 'tiktok_beat' ? 'fade_white' : 'whip_left',
      duration: 0.45,
    },
    animationIn: { id: def.id === 'product_showcase' ? 'zoom_in' : 'fade_in', duration: 0.45 },
    animationCombo:
      def.id === 'tiktok_beat' ? { id: 'zoom_pulse', duration: dur1 } : undefined,
  });

  const v2 = createBaseClip({
    trackId: 'track_video',
    assetId: themePick[1][0].id,
    type: 'video',
    name: themePick[1][1],
    startTime: dur1,
    duration: dur2,
    sourceDuration: themePick[1][0].duration,
    transitionIn: {
      id: def.id === 'velocity_edit' ? 'pull_in' : def.id === 'retro_vhs' ? 'glitch_cut' : 'dissolve',
      duration: 0.45,
    },
    transitionOut: { id: 'whip_right', duration: 0.45 },
  });

  const v3 = createBaseClip({
    trackId: 'track_video',
    assetId: themePick[2][0].id,
    type: 'video',
    name: themePick[2][1],
    startTime: dur1 + dur2,
    duration: dur3,
    sourceDuration: themePick[2][0].duration,
    transitionIn: { id: 'iris_circle', duration: 0.5 },
    animationOut: { id: 'fade_out', duration: 0.45 },
  });

  // Template-specific grading, FX, speed, overlays & titles
  if (def.id === 'gaming_pvp') {
    v1.effects.push({ uid: uid('fx'), effectId: 'camera_shake', name: 'Kamera Sarsıntısı', intensity: 65, speed: 75, color: '#ef4444' });
    v2.effects.push({ uid: uid('fx'), effectId: 'rgb_split', name: 'RGB Split', intensity: 70, speed: 60, color: '#00e5ff' });
    clips.push(
      createBaseClip({
        trackId: 'track_sticker',
        type: 'sticker',
        name: 'Nişangah',
        startTime: 0.5,
        duration: 4.5,
        stickerId: 'crosshair',
        animationCombo: { id: 'zoom_pulse', duration: 4.5 },
      })
    );
  } else if (def.id === 'cinema_vlog') {
    [v1, v2, v3].forEach((c) => {
      c.filter = { id: 'teal_orange', intensity: 88 };
    });
    clips.push(
      createBaseClip({
        trackId: 'track_effect',
        type: 'effect',
        name: '2.35:1 Sinema Barı',
        startTime: 0,
        duration: dur1 + dur2 + dur3,
        effects: [{ uid: uid('fx'), effectId: 'letterbox', name: '2.35:1 Sinema Barı', intensity: 85, speed: 30, color: '#000' }],
      })
    );
  } else if (def.id === 'velocity_edit') {
    const pMontage = SPEED_CURVE_PRESETS.find((x) => x.id === 'montage');
    const pHero = SPEED_CURVE_PRESETS.find((x) => x.id === 'hero');
    if (pMontage) {
      v1.speedCurvePreset = pMontage.id;
      v1.speedCurve = [...pMontage.points];
    }
    if (pHero) {
      v2.speedCurvePreset = pHero.id;
      v2.speedCurve = [...pHero.points];
    }
    v2.animationCombo = { id: 'train_zoom', duration: dur2 };
  } else if (def.id === 'retro_vhs') {
    [v1, v2, v3].forEach((c) => {
      c.filter = { id: 'kodak_portra', intensity: 86 };
    });
    clips.push(
      createBaseClip({
        trackId: 'track_effect',
        type: 'effect',
        name: 'VHS Tarih Damgası',
        startTime: 0,
        duration: dur1 + dur2 + dur3,
        effects: [
          { uid: uid('fx'), effectId: 'vhs_tape', name: 'VHS Kaset', intensity: 70, speed: 60, color: '#f43f5e' },
          { uid: uid('fx'), effectId: 'vhs_datestamp', name: 'VHS REC Damgası', intensity: 90, speed: 50, color: '#f59e0b' },
        ],
      })
    );
  } else if (def.id === 'neon_promo') {
    v1.effects.push({ uid: uid('fx'), effectId: 'neon_edge', name: 'Neon Kenar', intensity: 75, speed: 55, color: '#00e5ff' });
    v2.effects.push({ uid: uid('fx'), effectId: 'rgb_split', name: 'RGB Split', intensity: 72, speed: 70, color: '#d946ef' });
  } else if (def.id === 'slowmo_drama') {
    v1.speed = 0.45;
    v2.speed = 0.45;
    [v1, v2, v3].forEach((c) => {
      c.filter = { id: 'leica_mono', intensity: 92 };
      c.colorAdjust.vignette = 55;
    });
  } else if (def.id === 'travel_montage') {
    [v1, v2, v3].forEach((c) => {
      c.filter = { id: 'golden_hour', intensity: 82 };
    });
  } else if (def.id === 'before_after') {
    v2.filter = { id: 'cyberpunk', intensity: 95 };
    v2.mask.type = 'linear';
    v2.mask.width = 0.5;
  }

  clips.push(v1, v2, v3);

  // Title + Karaoke caption track
  const headlineText =
    def.id === 'gaming_pvp'
      ? 'MONSTER KILL!'
      : def.id === 'product_showcase'
        ? 'YENİ KOLEKSİYON'
        : def.id === 'podcast_karaoke'
          ? 'Başarı her gün attığın küçük adımlardır'
          : def.nameTr.toUpperCase();

  const tplMatch =
    TEXT_TEMPLATES.find((t) =>
      def.id === 'gaming_pvp' ? t.id === 'gaming_killfeed' : t.id === 'karaoke_live'
    ) || TEXT_TEMPLATES[0];

  const tStyle = { ...defaultTextStyle(headlineText), ...(tplMatch.style || {}) };
  tStyle.karaokeMode = true;
  tStyle.karaokeWords = buildKaraokeWords(headlineText, 4.2);

  const txtClip = createBaseClip({
    trackId: 'track_text',
    type: 'text',
    name: headlineText.slice(0, 20),
    startTime: 0.25,
    duration: 4.2,
    animationIn: { id: 'pop_up', duration: 0.45 },
    animationOut: { id: 'fade_out', duration: 0.35 },
    textStyle: tStyle,
  });
  txtClip.transform.y = def.id === 'podcast_karaoke' ? 0.25 : -0.25;
  clips.push(txtClip);

  // Audio tracks
  clips.push(
    createBaseClip({
      trackId: 'track_audio',
      assetId: aMusic.id,
      type: 'audio',
      name: aMusic.name,
      startTime: 0,
      duration: Math.min(aMusic.duration, dur1 + dur2 + dur3),
      sourceDuration: aMusic.duration,
      volume: 0.85,
      fadeIn: 0.4,
      fadeOut: 0.8,
    }),
    createBaseClip({
      trackId: 'track_audio',
      assetId: aSfx.id,
      type: 'audio',
      name: aSfx.name,
      startTime: dur1 - 0.15,
      duration: aSfx.duration,
      sourceDuration: aSfx.duration,
      volume: 0.9,
    })
  );

  // Sample chroma asset available in library
  const chromaUrl = createGreenScreenSampleDataUrl();
  const aChroma: MediaAsset = {
    id: uid('asset'),
    name: 'Yeşil Ekran Rozet (Chroma)',
    kind: 'image',
    mime: 'image/png',
    duration: 4,
    width: 360,
    height: 360,
    sizeBytes: chromaUrl.length,
    objectUrl: chromaUrl,
    thumbnails: [chromaUrl],
    waveform: [],
    isSample: true,
  };

  return {
    meta: {
      id: uid('proj'),
      name: `${def.nameTr} — Şablon`,
      aspectRatio,
      fps: 30,
      resolution: '1080p',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      thumbnail: themePick[0][0].thumbnails[0],
    },
    background: {
      mode: def.id === 'podcast_karaoke' ? 'blur' : 'solid',
      color1: '#05070b',
      color2: '#131b2e',
      blurAmount: 24,
      patternId: 'dots',
    },
    tracks,
    clips,
    assets: [themePick[0][0], themePick[1][0], themePick[2][0], aChroma, aMusic, aSfx],
    markers: [
      { id: uid('mk'), time: dur1, label: 'Kesim 1', color: '#00e5ff', isBeat: true },
      { id: uid('mk'), time: dur1 + dur2, label: 'Kesim 2', color: '#7c5cff', isBeat: true },
    ],
    snapEnabled: true,
    rippleEnabled: false,
    magneticEnabled: true,
    zoomPxPerSec: 85,
  };
}
