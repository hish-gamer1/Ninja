import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { isOpenPalm } from './startGesture';

export interface HandDetectionFrame {
  detected: boolean;
  openPalm: boolean;
  /** Normalized mirrored coordinates in [0, 1] mapped to the game arena */
  x: number;
  y: number;
  /** Raw mirrored index fingertip in [0, 1] for camera preview overlay */
  rawX: number;
  rawY: number;
  /** All 21 mirrored landmarks for skeleton preview */
  landmarks: NormalizedLandmark[] | null;
}

export const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const LOCAL_MODEL_PATH = '/mediapipe/hand_landmarker.task';
const CDN_WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export class MediaPipeHandTracker {
  private landmarker: HandLandmarker | null = null;
  private lastVideoTime = -1;
  private smoothX: number | null = null;
  private smoothY: number | null = null;
  private initPromise: Promise<void> | null = null;

  public async initialize(): Promise<void> {
    if (this.landmarker) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      } catch {
        vision = await FilesetResolver.forVisionTasks(CDN_WASM_PATH);
      }

      const createWithOptions = async (modelPath: string, delegate: 'GPU' | 'CPU') => {
        return HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate,
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.45,
          minHandPresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      };

      try {
        this.landmarker = await createWithOptions(LOCAL_MODEL_PATH, 'GPU');
      } catch {
        try {
          this.landmarker = await createWithOptions(LOCAL_MODEL_PATH, 'CPU');
        } catch {
          try {
            this.landmarker = await createWithOptions(CDN_MODEL_PATH, 'GPU');
          } catch {
            this.landmarker = await createWithOptions(CDN_MODEL_PATH, 'CPU');
          }
        }
      }
    })();

    return this.initPromise;
  }

  public resetSmoothing(): void {
    this.smoothX = null;
    this.smoothY = null;
    this.lastVideoTime = -1;
  }

  public detectFrame(
    video: HTMLVideoElement,
    seatedMode: boolean,
    sensitivity: number
  ): HandDetectionFrame | null {
    if (!this.landmarker) return null;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    if (video.currentTime === this.lastVideoTime) {
      return null;
    }
    this.lastVideoTime = video.currentTime;

    const result = this.landmarker.detectForVideo(video, performance.now());
    const hand = result.landmarks?.[0];

    if (!hand || hand.length < 9) {
      this.smoothX = null;
      this.smoothY = null;
      return {
        detected: false,
        openPalm: false,
        x: 0.5,
        y: 0.5,
        rawX: 0.5,
        rawY: 0.5,
        landmarks: null,
      };
    }

    // Index fingertip is landmark 8; mirror horizontally for natural webcam feel
    const tip = hand[8];
    const mirroredRawX = Math.max(0, Math.min(1, 1 - tip.x));
    const mirroredRawY = Math.max(0, Math.min(1, tip.y));

    let mappedX = mirroredRawX;
    let mappedY = mirroredRawY;

    if (seatedMode) {
      // Ergonomic seated box: comfortable wrist/forearm motion covers 100% of arena
      const xMin = 0.24;
      const xMax = 0.76;
      const yMin = 0.26;
      const yMax = 0.84;
      mappedX = (mirroredRawX - xMin) / (xMax - xMin);
      mappedY = (mirroredRawY - yMin) / (yMax - yMin);
      mappedX = Math.max(0, Math.min(1, mappedX));
      mappedY = Math.max(0, Math.min(1, mappedY));
    } else {
      // Slight edge margin so corners of the screen are effortless to reach
      const pad = 0.08;
      mappedX = Math.max(0, Math.min(1, (mirroredRawX - pad) / (1 - 2 * pad)));
      mappedY = Math.max(0, Math.min(1, (mirroredRawY - pad) / (1 - 2 * pad)));
    }

    // Adaptive smoothing: low lag when moving fast, steady when hovering
    if (this.smoothX === null || this.smoothY === null) {
      this.smoothX = mappedX;
      this.smoothY = mappedY;
    } else {
      const dist = Math.hypot(mappedX - this.smoothX, mappedY - this.smoothY);
      const baseAlpha = 0.38 + (sensitivity / 10) * 0.25;
      const adaptiveAlpha = Math.min(0.92, baseAlpha + dist * 2.2);
      this.smoothX = this.smoothX + (mappedX - this.smoothX) * adaptiveAlpha;
      this.smoothY = this.smoothY + (mappedY - this.smoothY) * adaptiveAlpha;
    }

    const mirroredLandmarks = hand.map((lm) => ({
      ...lm,
      x: 1 - lm.x,
    }));

    return {
      detected: true,
      openPalm: isOpenPalm(result.worldLandmarks?.[0] ?? hand),
      x: this.smoothX,
      y: this.smoothY,
      rawX: mirroredRawX,
      rawY: mirroredRawY,
      landmarks: mirroredLandmarks,
    };
  }

  public dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.initPromise = null;
    this.resetSmoothing();
  }
}
