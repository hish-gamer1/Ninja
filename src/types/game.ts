export type GameStatus = 'START' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type ControlMode = 'webcam' | 'mouse';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'loading_model'
  | 'ready'
  | 'denied'
  | 'error';

export type FruitKind =
  | 'watermelon'
  | 'orange'
  | 'apple'
  | 'lemon'
  | 'dragonfruit'
  | 'kiwi'
  | 'pineapple';

export type EntityKind = FruitKind | 'bomb';

export interface AccessibilitySettings {
  sensitivity: number; // 1 (requires fast swipe) to 10 (very responsive/gentle swipe)
  seatedMode: boolean; // Maps compact ergonomic chest/lap zone to full canvas
  oneHandMode: boolean; // Automatically tracks primary visible hand (left or right)
  relaxedMode: boolean; // No countdown, no lives lost, no bombs, calm pace
  soundEnabled: boolean;
  showCameraPreview: boolean;
  reducedMotion: boolean;
}

export interface GameStats {
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  fruitsSliced: number;
  bestCombo: number;
  currentWave: number;
  lastComboCount: number;
}

export interface ActiveEntity {
  id: number;
  kind: EntityKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  vr: number;
  sliced: boolean;
  enteredScreen: boolean;
  points: number;
}

export interface SlicedHalf {
  id: number;
  kind: FruitKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  vr: number;
  sliceAngle: number;
  side: -1 | 1;
  alpha: number;
}

export interface JuiceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface JuiceSplatter {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  blobs: Array<{ dx: number; dy: number; r: number }>;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  time: number;
  speed: number;
  isSlicing: boolean;
}

export interface SlashWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  score: number;
  fruitsSliced: number;
  bestCombo: number;
  mode: 'arcade' | 'relaxed';
  updatedAt: string;
}
