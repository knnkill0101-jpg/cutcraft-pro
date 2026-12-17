export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '4:3' | '21:9';

export type TrackType = 'video' | 'overlay' | 'effect' | 'text' | 'sticker' | 'audio';

export type ClipType = 'video' | 'image' | 'audio' | 'text' | 'sticker' | 'effect' | 'adjustment';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion';

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bounce' | 'elastic' | 'spring';

export interface Keyframe {
  id: string;
  time: number; // relative to clip start (0..duration)
  value: number;
  easing: EasingType;
}

export type KeyframeableProp =
  | 'x'
  | 'y'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'opacity'
  | 'volume'
  | 'maskX'
  | 'maskY'
  | 'maskWidth'
  | 'maskHeight'
  | 'maskRotation';

export interface SpeedCurvePoint {
  t: number; // normalized 0..1 of clip timeline
  speed: number; // 0.1..10
}

export interface CropRect {
  left: number;   // 0..0.9
  top: number;    // 0..0.9
  right: number;  // 0..0.9
  bottom: number; // 0..0.9
}

export interface TransformProps {
  x: number;        // normalized offset from center (-1..1 of canvas width)
  y: number;        // normalized offset from center (-1..1 of canvas height)
  scaleX: number;   // 1 = fit/original
  scaleY: number;   // 1 = fit/original
  uniformScale: boolean;
  rotation: number; // degrees
  opacity: number;  // 0..1
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
}

export interface ChromaKeyProps {
  enabled: boolean;
  color: string;     // hex e.g. #00ff00
  strength: number;  // 0..100
  shadow: number;    // 0..100
  feather: number;   // 0..100
}

export interface LumaKeyProps {
  enabled: boolean;
  threshold: number; // 0..100
  tolerance: number; // 0..100
  invert: boolean;
}

export type MaskShape = 'none' | 'linear' | 'mirror' | 'circle' | 'rect' | 'heart' | 'star';

export interface MaskProps {
  type: MaskShape;
  x: number;        // -0.5..0.5
  y: number;        // -0.5..0.5
  width: number;    // 0.05..2
  height: number;   // 0.05..2
  rotation: number; // degrees
  feather: number;  // 0..100
  invert: boolean;
  cornerRadius: number; // 0..50
}

export interface ColorAdjustProps {
  brightness: number;   // -100..100
  contrast: number;     // -100..100
  saturation: number;   // -100..100
  exposure: number;     // -100..100
  highlights: number;   // -100..100
  shadows: number;      // -100..100
  temperature: number;  // -100..100
  tint: number;         // -100..100
  hue: number;          // -180..180
  vignette: number;     // 0..100
  sharpen: number;      // 0..100
  fade: number;         // 0..100
  grain: number;        // 0..100
  clarity: number;      // 0..100
}

export type HslColorBand = 'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'purple' | 'magenta';

export type HslBandValues = {
  hue: number;        // -100..100
  saturation: number; // -100..100
  luminance: number;  // -100..100
};

export type HslAdjustMap = Record<HslColorBand, HslBandValues>;

export interface AppliedEffect {
  uid: string;
  effectId: string;
  name: string;
  intensity: number; // 0..100
  speed: number;     // 0..100
  color: string;     // optional accent color
}

export interface TransitionSpec {
  id: string;
  duration: number; // seconds (0.1..3)
}

export interface AnimationSpec {
  id: string;
  duration: number; // seconds
}

export type VoiceEffectType =
  | 'none'
  | 'deep'
  | 'chipmunk'
  | 'robot'
  | 'echo'
  | 'megaphone'
  | 'vinyl'
  | 'tremolo';

export interface AudioEQ {
  band60: number;   // -12..12 dB
  band230: number;  // -12..12 dB
  band910: number;  // -12..12 dB
  band3600: number; // -12..12 dB
  band14k: number;  // -12..12 dB
}

export interface KaraokeWord {
  word: string;
  startOffset: number; // relative to clip start
  endOffset: number;
}

export interface TextStyleProps {
  text: string;
  fontFamily: string;
  fontSize: number; // px on 1080 reference
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  color: string;
  gradientEnabled: boolean;
  gradientTo: string;
  strokeColor: string;
  strokeWidth: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetY: number;
  bgColor: string;
  bgOpacity: number; // 0..1
  bgRadius: number;
  bgPadding: number;
  glowColor: string;
  glowSize: number;
  letterSpacing: number;
  lineHeight: number;
  templateId: string;
  isSubtitle: boolean;
  karaokeMode: boolean;
  karaokeHighlightColor: string;
  karaokeWords: KaraokeWord[];
}

export interface Clip {
  id: string;
  trackId: string;
  assetId?: string;
  type: ClipType;
  name: string;
  startTime: number;      // timeline seconds
  duration: number;       // timeline seconds
  sourceStart: number;    // source media offset seconds
  sourceDuration: number; // total source media duration seconds
  speed: number;          // 0.1..100
  speedCurvePreset: string; // 'none' | 'montage' | 'hero' | 'bullet' | 'jump' | 'flashIn' | 'flashOut' | 'custom'
  speedCurve: SpeedCurvePoint[];
  reversed: boolean;
  frozen: boolean;
  volume: number;         // 0..2
  muted: boolean;
  fadeIn: number;         // seconds
  fadeOut: number;        // seconds
  pan: number;            // -1..1
  eq: AudioEQ;
  voiceEffect: VoiceEffectType;
  noiseReduction: boolean;
  transform: TransformProps;
  blendMode: BlendMode;
  chromaKey: ChromaKeyProps;
  lumaKey: LumaKeyProps;
  mask: MaskProps;
  colorAdjust: ColorAdjustProps;
  hsl: HslAdjustMap;
  filter: { id: string; intensity: number };
  effects: AppliedEffect[];
  transitionIn?: TransitionSpec;
  transitionOut?: TransitionSpec;
  animationIn?: AnimationSpec;
  animationOut?: AnimationSpec;
  animationCombo?: AnimationSpec;
  keyframes: Partial<Record<KeyframeableProp, Keyframe[]>>;
  textStyle?: TextStyleProps;
  stickerId?: string;
  linkedClipId?: string;
  locked?: boolean;
  visible?: boolean;
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  order: number;
  muted: boolean;
  hidden: boolean;
  locked: boolean;
  height: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'video' | 'image' | 'audio';
  mime: string;
  duration: number; // seconds (images default to 5s)
  width: number;
  height: number;
  sizeBytes: number;
  objectUrl: string;
  thumbnails: string[]; // data URLs
  waveform: number[];   // normalized 0..1 peaks
  isSample?: boolean;
  sampleTheme?: string;
  blobData?: Blob;
}

export interface CanvasBackground {
  mode: 'solid' | 'gradient' | 'blur' | 'pattern';
  color1: string;
  color2: string;
  blurAmount: number;
  patternId: string;
}

export interface Marker {
  id: string;
  time: number;
  label: string;
  color: string;
  isBeat?: boolean;
}

export interface ProjectMeta {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  fps: 24 | 30 | 50 | 60;
  resolution: '480p' | '720p' | '1080p' | '2k' | '4k';
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
}

export interface ProjectState {
  meta: ProjectMeta;
  background: CanvasBackground;
  tracks: Track[];
  clips: Clip[];
  assets: MediaAsset[];
  markers: Marker[];
  snapEnabled: boolean;
  rippleEnabled: boolean;
  magneticEnabled: boolean;
  zoomPxPerSec: number;
}

export type AIProviderId = 'offline' | 'gemini' | 'openai' | 'claude' | 'local' | 'custom';

export type AILiveMode = 'live' | 'fast' | 'approve';

export interface AIConfig {
  provider: AIProviderId;
  apiKey: string;
  baseUrl: string;
  model: string;
  sendVisionFrame: boolean;
  liveMode: AILiveMode;
  stepDelayMs: number;
  externalBridgeEnabled: boolean;
  externalBridgePort: number;
  externalBridgeToken: string;
}

export type AIStepStatus = 'pending' | 'running' | 'done' | 'skipped' | 'error';

export interface AIExecutionStep {
  id: string;
  title: string;
  description: string;
  tool: string;
  args: Record<string, unknown>;
  targetClipId?: string;
  targetTime?: number;
  status: AIStepStatus;
  resultNote?: string;
}

export interface AIExecutionPlan {
  id: string;
  prompt: string;
  summary: string;
  provider: AIProviderId;
  steps: AIExecutionStep[];
  createdAt: number;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  plan?: AIExecutionPlan;
  timestamp: number;
}

export interface AILiveState {
  activePlan: AIExecutionPlan | null;
  running: boolean;
  paused: boolean;
  currentStepIndex: number;
  highlightClipId: string | null;
  highlightBadge: string;
  waitingApprovalStepId: string | null;
  lastUndoSnapshotId: string | null;
}

export interface NativeSaveResult {
  ok: boolean;
  path?: string;
  error?: string;
}

export interface NativeFetchResponse {
  ok: boolean;
  status: number;
  body: string;
  error?: string;
}

declare global {
  interface Window {
    CutCraftDesktop?: {
      isDesktop: boolean;
      platform: string;
      openExternalUrl: (url: string) => Promise<boolean>;
      pickSaveBegin: (filename: string, mime?: string) => Promise<{ sessionId: string } | null>;
      pickSaveChunk: (sessionId: string, chunkBase64: string) => Promise<boolean>;
      pickSaveFinish: (sessionId: string) => Promise<NativeSaveResult>;
      saveSmallFile: (bytes: Uint8Array, filename: string) => Promise<boolean>;
      aiFetch: (req: {
        url: string;
        method?: string;
        headers?: Record<string, string>;
        body?: string;
      }) => Promise<NativeFetchResponse>;
      getBridgeStatus: () => Promise<{
        running: boolean;
        port: number;
        token: string;
        url: string;
      }>;
      setBridgeEnabled: (enabled: boolean, port?: number) => Promise<{
        running: boolean;
        port: number;
        token: string;
        url: string;
      }>;
      onOpenNativeFile: (cb: (payload: { name: string; bytes: Uint8Array }) => void) => void;
      onOpenAboutModal: (cb: () => void) => void;
      onExternalAICommand: (
        cb: (payload: { requestId: string; plan?: unknown; prompt?: string; tool?: string; args?: Record<string, unknown> }) => void
      ) => void;
      sendExternalAIResult: (requestId: string, ok: boolean, data: unknown) => void;
      pushBridgeStateSnapshot: (snapshot: unknown) => void;
    };
    CutCraftAndroid?: {
      saveFileBegin?: (filename: string, mime: string) => string;
      saveFileChunk?: (sessionId: string, base64Chunk: string) => boolean;
      saveFileFinish?: (sessionId: string, shareAfter: boolean) => boolean;
      saveFile?: (base64Data: string, filename: string, mime: string) => void;
      shareFile?: (base64Data: string, filename: string, mime: string) => void;
      openExternalUrl?: (url: string) => void;
      aiFetchAsync?: (callbackId: string, url: string, method: string, headersJson: string, body: string) => void;
    };
    webkit?: {
      messageHandlers?: {
        cutcraftFile?: { postMessage: (msg: unknown) => void };
        cutcraftExternal?: { postMessage: (msg: unknown) => void };
        cutcraftAI?: { postMessage: (msg: unknown) => void };
      };
    };
    __cutcraftNativeCallback?: (callbackId: string, responseJson: string) => void;
    __CC_GET_LANG?: () => string;
    __CC_SET_LANG?: (code: string) => void;
  }
}
