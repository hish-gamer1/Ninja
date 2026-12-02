interface HandPoint {
  x: number;
  y: number;
  z: number;
}

const FINGERS = [
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];
const HOLD_MS = 1000;
const MAX_FRAME_GAP_MS = 250;

function distance(first: HandPoint, second: HandPoint): number {
  return Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z);
}

export function isOpenPalm(landmarks: readonly HandPoint[]): boolean {
  if (landmarks.length < 21) return false;

  const wrist = landmarks[0];
  return FINGERS.every(([baseIndex, firstJointIndex, secondJointIndex, tipIndex]) => {
    const base = landmarks[baseIndex];
    const firstJoint = landmarks[firstJointIndex];
    const secondJoint = landmarks[secondJointIndex];
    const tip = landmarks[tipIndex];
    const fingerLength = distance(base, firstJoint) + distance(firstJoint, secondJoint) + distance(secondJoint, tip);

    return fingerLength > 0 &&
      distance(base, tip) >= 0.9 * fingerLength &&
      distance(wrist, tip) > distance(wrist, secondJoint);
  });
}

export class StartGestureHold {
  private startedAt: number | null = null;
  private lastPalmAt: number | null = null;

  public update(openPalm: boolean | undefined, now: number): number {
    if (openPalm === false || (this.lastPalmAt !== null && now - this.lastPalmAt > MAX_FRAME_GAP_MS)) {
      this.startedAt = null;
      this.lastPalmAt = null;
    }

    if (openPalm) {
      this.startedAt ??= now;
      this.lastPalmAt = now;
    }

    if (this.startedAt === null || this.lastPalmAt === null) return 0;
    return Math.min(100, Math.floor(((this.lastPalmAt - this.startedAt) / HOLD_MS) * 10) * 10);
  }
}
