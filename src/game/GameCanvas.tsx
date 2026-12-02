import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  HAND_CONNECTIONS,
  type HandDetectionFrame,
  MediaPipeHandTracker,
} from '../tracking/handTracker';
import { StartGestureHold } from '../tracking/startGesture';
import type {
  AccessibilitySettings,
  ActiveEntity,
  CameraStatus,
  ControlMode,
  FloatingCallout,
  FruitKind,
  GameStats,
  GameStatus,
  JuiceParticle,
  JuiceSplatter,
  SlashWave,
  SlicedHalf,
  TrailPoint,
} from '../types/game';
import { drawSlicedHalf, drawWholeEntity, FRUIT_CONFIG } from './fruitRenderer';

interface GameCanvasProps {
  status: GameStatus;
  controlMode: ControlMode;
  cameraStatus: CameraStatus;
  canVerifyStart: boolean;
  settings: AccessibilitySettings;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  handTracker: MediaPipeHandTracker;
  resetSignal: number;
  onStatsChange: (stats: GameStats) => void;
  onGameOver: (finalStats: GameStats) => void;
  onHandDetectedChange: (detected: boolean) => void;
  onGestureProgressChange: (progress: number) => void;
}

const FRUIT_KINDS: FruitKind[] = [
  'watermelon',
  'orange',
  'apple',
  'lemon',
  'dragonfruit',
  'kiwi',
  'pineapple',
];

function segmentCircleIntersects(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(cx - x1, cy - y1) <= r;
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  return Math.hypot(cx - closestX, cy - closestY) <= r;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  status,
  controlMode,
  cameraStatus,
  canVerifyStart,
  settings,
  videoRef,
  handTracker,
  resetSignal,
  onStatsChange,
  onGameOver,
  onHandDetectedChange,
  onGestureProgressChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keep latest props in refs so the 60fps loop never restarts unnecessarily
  const statusRef = useRef(status);
  const controlModeRef = useRef(controlMode);
  const cameraStatusRef = useRef(cameraStatus);
  const canVerifyStartRef = useRef(canVerifyStart);
  const settingsRef = useRef(settings);
  const onStatsChangeRef = useRef(onStatsChange);
  const onGameOverRef = useRef(onGameOver);
  const onHandDetectedRef = useRef(onHandDetectedChange);
  const onGestureProgressRef = useRef(onGestureProgressChange);

  statusRef.current = status;
  controlModeRef.current = controlMode;
  cameraStatusRef.current = cameraStatus;
  canVerifyStartRef.current = canVerifyStart;
  settingsRef.current = settings;
  onStatsChangeRef.current = onStatsChange;
  onGameOverRef.current = onGameOver;
  onHandDetectedRef.current = onHandDetectedChange;
  onGestureProgressRef.current = onGestureProgressChange;

  const gameStateRef = useRef({
    entities: [] as ActiveEntity[],
    halves: [] as SlicedHalf[],
    particles: [] as JuiceParticle[],
    splatters: [] as JuiceSplatter[],
    callouts: [] as FloatingCallout[],
    slashWaves: [] as SlashWave[],
    trail: [] as TrailPoint[],
    nextId: 1,
    spawnTimer: 0.45,
    elapsedPlayTime: 0,
    score: 0,
    bestScore: 0,
    lives: 3,
    maxLives: 3,
    fruitsSliced: 0,
    bestCombo: 0,
    currentWave: 1,
    lastComboCount: 0,
    comboWindowCount: 0,
    comboWindowTimer: 0,
    comboLastX: 0,
    comboLastY: 0,
    shakeTime: 0,
    shakeMagnitude: 0,
    flashAlpha: 0,
    flashColor: '#F43F5E',
    // Blade cursor state (driven by MediaPipe Webcam OR Mouse Drag)
    bladeX: 640,
    bladeY: 360,
    prevBladeX: 640,
    prevBladeY: 360,
    bladeVisible: false,
    isSlicing: false,
    handDetected: false,
    // Mouse drag state
    mouseDown: false,
    mouseHovered: false,
    pointerX: 640,
    pointerY: 360,
    pendingMousePoints: [] as Array<{ x: number; y: number; time: number }>,
  });

  // Load persisted best score once
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('gesture_ninja_best_score') || '0');
      if (!Number.isNaN(saved) && saved > 0) {
        gameStateRef.current.bestScore = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Reset board when resetSignal increments
  useEffect(() => {
    const g = gameStateRef.current;
    g.entities = [];
    g.halves = [];
    g.particles = [];
    g.splatters = [];
    g.callouts = [];
    g.slashWaves = [];
    g.trail = [];
    g.spawnTimer = 0.35;
    g.elapsedPlayTime = 0;
    g.score = 0;
    g.lives = 3;
    g.fruitsSliced = 0;
    g.bestCombo = 0;
    g.currentWave = 1;
    g.lastComboCount = 0;
    g.comboWindowCount = 0;
    g.comboWindowTimer = 0;
    g.shakeTime = 0;
    g.flashAlpha = 0;
    g.mouseDown = false;
    g.pendingMousePoints = [];

    const canvas = canvasRef.current;
    if (canvas) {
      g.bladeX = canvas.width * 0.5;
      g.bladeY = canvas.height * 0.55;
      g.prevBladeX = g.bladeX;
      g.prevBladeY = g.bladeY;
    }

    onStatsChangeRef.current({
      score: 0,
      bestScore: g.bestScore,
      lives: 3,
      maxLives: 3,
      fruitsSliced: 0,
      bestCombo: 0,
      currentWave: 1,
      lastComboCount: 0,
    });
  }, [resetSignal]);

  // Reset active mouse drag whenever game leaves PLAYING state
  useEffect(() => {
    if (status !== 'PLAYING') {
      gameStateRef.current.mouseDown = false;
      gameStateRef.current.isSlicing = false;
      gameStateRef.current.pendingMousePoints = [];
    }
  }, [status]);

  // Mouse / pointer drag listener attached strictly to the game canvas (never interferes with HUD or menus)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const toCanvasCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      return {
        x: Math.max(0, Math.min(canvas.width, (clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(canvas.height, (clientY - rect.top) * scaleY)),
      };
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (controlModeRef.current !== 'mouse' || statusRef.current !== 'PLAYING') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const g = gameStateRef.current;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      g.mouseDown = true;
      g.mouseHovered = true;
      g.pointerX = pt.x;
      g.pointerY = pt.y;
      g.bladeX = pt.x;
      g.bladeY = pt.y;
      g.prevBladeX = pt.x;
      g.prevBladeY = pt.y;
      g.bladeVisible = true;
      g.trail = [
        {
          x: pt.x,
          y: pt.y,
          time: performance.now(),
          speed: 0,
          isSlicing: true,
        },
      ];
      g.pendingMousePoints = [];
    };

    const handleCanvasPointerMove = (e: PointerEvent) => {
      if (controlModeRef.current !== 'mouse') return;
      const g = gameStateRef.current;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      g.pointerX = pt.x;
      g.pointerY = pt.y;
      g.mouseHovered = true;
      if (g.mouseDown && statusRef.current === 'PLAYING') {
        g.pendingMousePoints.push({ x: pt.x, y: pt.y, time: performance.now() });
      }
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (controlModeRef.current !== 'mouse') return;
      const g = gameStateRef.current;
      if (!g.mouseDown || statusRef.current !== 'PLAYING') return;
      if (e.target === canvas) return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      g.pointerX = pt.x;
      g.pointerY = pt.y;
      g.pendingMousePoints.push({ x: pt.x, y: pt.y, time: performance.now() });
    };

    const handlePointerLeave = () => {
      const g = gameStateRef.current;
      g.mouseHovered = false;
    };

    const stopDrag = () => {
      const g = gameStateRef.current;
      g.mouseDown = false;
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handleCanvasPointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handleCanvasPointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      window.removeEventListener('blur', stopDrag);
    };
  }, []);

  // Main animation & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    const gestureHold = new StartGestureHold();
    let gestureProgress = 0;

    const syncStats = () => {
      const g = gameStateRef.current;
      if (g.score > g.bestScore) {
        g.bestScore = g.score;
        try {
          localStorage.setItem('gesture_ninja_best_score', String(g.bestScore));
        } catch {
          // Ignore storage failure
        }
      }
      onStatsChangeRef.current({
        score: g.score,
        bestScore: g.bestScore,
        lives: g.lives,
        maxLives: g.maxLives,
        fruitsSliced: g.fruitsSliced,
        bestCombo: g.bestCombo,
        currentWave: g.currentWave,
        lastComboCount: g.lastComboCount,
      });
    };

    const spawnWave = (width: number, height: number) => {
      const g = gameStateRef.current;
      const relaxed = settingsRef.current.relaxedMode;
      const wave = relaxed ? 1 : Math.min(10, 1 + Math.floor(g.score / 18));
      g.currentWave = wave;

      const minCount = relaxed ? 1 : Math.min(3, 1 + Math.floor(wave / 3));
      const maxCount = relaxed ? 2 : Math.min(5, 2 + Math.floor(wave / 2));
      const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));

      const gravity = relaxed ? 620 : 900 + Math.min(240, wave * 20);
      const bombChance = relaxed ? 0 : Math.min(0.24, 0.08 + wave * 0.02);

      for (let i = 0; i < count; i++) {
        const isBomb = Math.random() < bombChance;
        const kind: FruitKind = FRUIT_KINDS[Math.floor(Math.random() * FRUIT_KINDS.length)];
        const radius = isBomb ? 38 : FRUIT_CONFIG[kind].radius;
        const points = isBomb ? 0 : FRUIT_CONFIG[kind].points;

        // Spawn along middle 76% of bottom edge so fruits arc nicely inward
        const margin = Math.max(90, width * 0.12);
        const x = margin + Math.random() * Math.max(120, width - margin * 2);
        const y = height + radius + i * 28;

        // Target peak height between 18% and 46% from top
        const targetPeakY = height * (0.18 + Math.random() * 0.28);
        const riseDist = Math.max(200, y - targetPeakY);
        const vy = -Math.sqrt(2 * gravity * riseDist);

        // Drift gently toward center
        const centerOffset = width * 0.5 - x;
        const vx = centerOffset * (0.28 + Math.random() * 0.35) + (Math.random() - 0.5) * 140;

        g.entities.push({
          id: g.nextId++,
          kind: isBomb ? 'bomb' : kind,
          x,
          y,
          vx,
          vy,
          radius,
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 4.2,
          sliced: false,
          enteredScreen: false,
          points,
        });
      }
    };

    const sliceEntity = (entity: ActiveEntity, sliceAngle: number) => {
      const g = gameStateRef.current;
      const s = settingsRef.current;
      entity.sliced = true;

      if (entity.kind === 'bomb') {
        soundEngine.playBombExplosion();
        g.comboWindowCount = 0;
        g.comboWindowTimer = 0;

        if (!s.reducedMotion) {
          g.shakeTime = 0.42;
          g.shakeMagnitude = 16;
          g.flashAlpha = 0.55;
          g.flashColor = '#F43F5E';
        }

        // Explosion sparks
        for (let i = 0; i < 36; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 140 + Math.random() * 520;
          g.particles.push({
            x: entity.x,
            y: entity.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 3 + Math.random() * 5,
            color: i % 2 === 0 ? '#FB7185' : '#FACC15',
            alpha: 1,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.35,
          });
        }

        g.callouts.push({
          id: g.nextId++,
          x: entity.x,
          y: entity.y - 20,
          vy: -75,
          text: s.relaxedMode ? 'BOOM!' : '-1 LIFE',
          subtext: s.relaxedMode ? 'Watch out for bombs' : 'Bomb hit!',
          color: '#FB7185',
          alpha: 1,
          scale: 1.15,
        });

        if (!s.relaxedMode) {
          g.lives = Math.max(0, g.lives - 1);
          syncStats();
          if (g.lives <= 0) {
            soundEngine.playGameOver();
            onGameOverRef.current({
              score: g.score,
              bestScore: Math.max(g.score, g.bestScore),
              lives: 0,
              maxLives: g.maxLives,
              fruitsSliced: g.fruitsSliced,
              bestCombo: g.bestCombo,
              currentWave: g.currentWave,
              lastComboCount: g.lastComboCount,
            });
          }
        }
        return;
      }

      // Fruit sliced!
      const fruitKind = entity.kind;
      const palette = FRUIT_CONFIG[fruitKind];

      g.fruitsSliced += 1;
      g.comboWindowCount += 1;
      g.comboWindowTimer = 0.34;
      g.comboLastX = entity.x;
      g.comboLastY = entity.y;

      g.score += entity.points;
      soundEngine.playSlice(fruitKind, g.comboWindowCount);

      if (!s.reducedMotion) {
        g.shakeTime = Math.max(g.shakeTime, 0.08);
        g.shakeMagnitude = Math.max(g.shakeMagnitude, 4);
      }

      // Split into two animated halves perpendicular to slice angle
      const perpAngle = sliceAngle + Math.PI / 2;
      const splitSpeed = 115;

      ([-1, 1] as const).forEach((side) => {
        g.halves.push({
          id: g.nextId++,
          kind: fruitKind,
          x: entity.x + Math.cos(perpAngle) * side * 6,
          y: entity.y + Math.sin(perpAngle) * side * 6,
          vx: entity.vx + Math.cos(perpAngle) * side * splitSpeed,
          vy: entity.vy + Math.sin(perpAngle) * side * splitSpeed - 45,
          radius: entity.radius,
          rotation: entity.rotation,
          vr: entity.vr + side * 3.2,
          sliceAngle: sliceAngle - entity.rotation,
          side,
          alpha: 1,
        });
      });

      // Juice droplets
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 340;
        g.particles.push({
          x: entity.x,
          y: entity.y,
          vx: Math.cos(a) * spd + entity.vx * 0.25,
          vy: Math.sin(a) * spd + entity.vy * 0.25,
          radius: 2.5 + Math.random() * 5.5,
          color: palette.juice,
          alpha: 0.95,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.35,
        });
      }

      // Background splatter stain
      const blobs = Array.from({ length: 6 }, () => {
        const a = Math.random() * Math.PI * 2;
        const d = entity.radius * (0.35 + Math.random() * 0.85);
        return {
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          r: 4 + Math.random() * 11,
        };
      });
      g.splatters.push({
        x: entity.x,
        y: entity.y,
        radius: entity.radius * 0.65,
        color: palette.juice,
        alpha: 0.32,
        blobs,
      });
      if (g.splatters.length > 18) g.splatters.shift();

      g.callouts.push({
        id: g.nextId++,
        x: entity.x,
        y: entity.y - 12,
        vy: -65,
        text: `+${entity.points}`,
        color: palette.juice,
        alpha: 1,
        scale: 1,
      });

      syncStats();
    };

    const drawCameraPreview = (frame: HandDetectionFrame | null) => {
      const preview = previewCanvasRef.current;
      const video = videoRef.current;
      if (!preview || !video || !settingsRef.current.showCameraPreview) return;
      if (controlModeRef.current !== 'webcam' || cameraStatusRef.current !== 'ready') return;

      const pCtx = preview.getContext('2d');
      if (!pCtx) return;

      const pw = preview.width;
      const ph = preview.height;

      pCtx.save();
      pCtx.clearRect(0, 0, pw, ph);

      // Draw mirrored webcam feed
      pCtx.save();
      pCtx.translate(pw, 0);
      pCtx.scale(-1, 1);
      pCtx.drawImage(video, 0, 0, pw, ph);
      pCtx.restore();

      // Subtle dark tint for contrast
      pCtx.fillStyle = 'rgba(9, 5, 20, 0.22)';
      pCtx.fillRect(0, 0, pw, ph);

      // Seated play active tracking zone indicator
      if (settingsRef.current.seatedMode) {
        pCtx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
        pCtx.lineWidth = 1.5;
        pCtx.setLineDash([4, 4]);
        pCtx.strokeRect(pw * 0.24, ph * 0.26, pw * 0.52, ph * 0.58);
        pCtx.setLineDash([]);
      }

      if (frame?.detected && frame.landmarks) {
        pCtx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
        pCtx.lineWidth = 2;
        for (const [a, b] of HAND_CONNECTIONS) {
          const la = frame.landmarks[a];
          const lb = frame.landmarks[b];
          if (!la || !lb) continue;
          pCtx.beginPath();
          pCtx.moveTo(la.x * pw, la.y * ph);
          pCtx.lineTo(lb.x * pw, lb.y * ph);
          pCtx.stroke();
        }

        // Highlight index fingertip (landmark 8)
        const tip = frame.landmarks[8];
        if (tip) {
          pCtx.fillStyle = '#F43F5E';
          pCtx.beginPath();
          pCtx.arc(tip.x * pw, tip.y * ph, 6, 0, Math.PI * 2);
          pCtx.fill();
          pCtx.strokeStyle = '#FFFFFF';
          pCtx.lineWidth = 2;
          pCtx.stroke();
        }
      }
      pCtx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const g = gameStateRef.current;
      const s = settingsRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const currentStatus = statusRef.current;

      // 1. Update Blade Input (MediaPipe Webcam OR Mouse Drag)
      g.prevBladeX = g.bladeX;
      g.prevBladeY = g.bladeY;

      let detectedNow = false;
      let openPalm: boolean | undefined;
      const mouseSegments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

      if (controlModeRef.current === 'webcam' && cameraStatusRef.current === 'ready' && videoRef.current) {
        const frame = handTracker.detectFrame(videoRef.current, s.seatedMode, s.sensitivity);
        drawCameraPreview(frame);
        detectedNow = frame?.detected ?? g.handDetected;
        if (frame) {
          openPalm = frame.openPalm;
          if (frame.detected) {
            g.bladeX = frame.x * w;
            g.bladeY = frame.y * h;
            g.bladeVisible = true;
          } else {
            g.bladeVisible = false;
          }
        }
      } else if (controlModeRef.current === 'mouse') {
        detectedNow = true;
        const queued = g.pendingMousePoints;
        if ((g.mouseDown || queued.length > 0) && currentStatus === 'PLAYING') {
          g.bladeVisible = true;
          if (queued.length > 0) {
            let cursorX = g.bladeX;
            let cursorY = g.bladeY;
            for (const pt of queued) {
              const segDist = Math.hypot(pt.x - cursorX, pt.y - cursorY);
              if (segDist > 0.5) {
                mouseSegments.push({ x1: cursorX, y1: cursorY, x2: pt.x, y2: pt.y });
                const segSpeed = segDist / Math.max(0.004, dt / queued.length);
                g.trail.push({
                  x: pt.x,
                  y: pt.y,
                  time: pt.time,
                  speed: segSpeed,
                  isSlicing: true,
                });
                cursorX = pt.x;
                cursorY = pt.y;
              }
            }
            g.bladeX = cursorX;
            g.bladeY = cursorY;
            g.pendingMousePoints = [];
          }
        } else {
          g.bladeX = g.pointerX;
          g.bladeY = g.pointerY;
          g.bladeVisible = g.mouseHovered && currentStatus === 'PLAYING';
          g.pendingMousePoints = [];
        }
      }

      if (detectedNow !== g.handDetected) {
        g.handDetected = detectedNow;
        onHandDetectedRef.current(detectedNow);
      }

      const nextProgress = gestureHold.update(canVerifyStartRef.current && !document.hidden ? openPalm : false, now);
      if (nextProgress !== gestureProgress) {
        gestureProgress = nextProgress;
        onGestureProgressRef.current(nextProgress);
      }

      // Compute velocity & slicing state
      const distMoved = Math.hypot(g.bladeX - g.prevBladeX, g.bladeY - g.prevBladeY);
      const speedPxPerSec = distMoved / dt;

      const wasSlicing = g.isSlicing;
      if (controlModeRef.current === 'mouse') {
        g.isSlicing = currentStatus === 'PLAYING' && mouseSegments.length > 0;
        if (g.isSlicing && !wasSlicing && speedPxPerSec > 420) {
          soundEngine.playWhoosh(Math.min(1.6, speedPxPerSec / 950));
        }
      } else {
        // Sensitivity 1..10 -> higher sensitivity = lower velocity threshold needed to slice
        const velocityThreshold = Math.max(160, 1140 - s.sensitivity * 96);
        g.isSlicing = g.bladeVisible && speedPxPerSec >= velocityThreshold;

        if (g.isSlicing && !wasSlicing && currentStatus === 'PLAYING') {
          soundEngine.playWhoosh(Math.min(1.6, speedPxPerSec / 900));
        }

        if (g.bladeVisible && distMoved > 1.5) {
          g.trail.push({
            x: g.bladeX,
            y: g.bladeY,
            time: now,
            speed: speedPxPerSec,
            isSlicing: g.isSlicing,
          });
        }
      }

      // Keep trail points for 165ms
      while (g.trail.length > 0 && now - g.trail[0].time > 165) {
        g.trail.shift();
      }

      // 2. Active Gameplay Physics & Slicing
      if (currentStatus === 'PLAYING') {
        g.elapsedPlayTime += dt;
        const gravity = s.relaxedMode ? 620 : 900 + Math.min(240, g.currentWave * 20);

        // Spawn timer
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0) {
          spawnWave(w, h);
          const minInterval = s.relaxedMode ? 1.85 : Math.max(0.85, 1.95 - g.currentWave * 0.11);
          g.spawnTimer = minInterval + Math.random() * 0.75;
        }

        // Combo window expiration
        if (g.comboWindowTimer > 0) {
          g.comboWindowTimer -= dt;
          if (g.comboWindowTimer <= 0) {
            if (g.comboWindowCount >= 3) {
              const bonus = g.comboWindowCount;
              g.score += bonus;
              g.lastComboCount = g.comboWindowCount;
              g.bestCombo = Math.max(g.bestCombo, g.comboWindowCount);
              soundEngine.playCombo(g.comboWindowCount);
              g.callouts.push({
                id: g.nextId++,
                x: Math.max(140, Math.min(w - 140, g.comboLastX)),
                y: Math.max(120, g.comboLastY - 45),
                vy: -55,
                text: `${g.comboWindowCount} FRUIT COMBO!`,
                subtext: `+${bonus} BONUS`,
                color: '#22D3EE',
                alpha: 1,
                scale: 1.28,
              });
              syncStats();
            }
            g.comboWindowCount = 0;
          }
        }

        // Update entities & check blade intersection
        const sliceAngle = Math.atan2(g.bladeY - g.prevBladeY, g.bladeX - g.prevBladeX);
        const remainingEntities: ActiveEntity[] = [];

        for (const ent of g.entities) {
          ent.x += ent.vx * dt;
          ent.y += ent.vy * dt;
          ent.vy += gravity * dt;
          ent.rotation += ent.vr * dt;

          // Keep gently inside side walls
          if (ent.x < ent.radius + 16 && ent.vx < 0) ent.vx *= -0.7;
          if (ent.x > w - ent.radius - 16 && ent.vx > 0) ent.vx *= -0.7;

          if (ent.y < h - 10) ent.enteredScreen = true;

          // Check slice intersection
          if (!ent.sliced && g.isSlicing) {
            if (controlModeRef.current === 'mouse') {
              for (const seg of mouseSegments) {
                if (
                  segmentCircleIntersects(
                    seg.x1,
                    seg.y1,
                    seg.x2,
                    seg.y2,
                    ent.x,
                    ent.y,
                    ent.radius * 1.08
                  )
                ) {
                  const segAngle = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1);
                  sliceEntity(ent, segAngle);
                  break;
                }
              }
            } else if (distMoved > 1) {
              const hit = segmentCircleIntersects(
                g.prevBladeX,
                g.prevBladeY,
                g.bladeX,
                g.bladeY,
                ent.x,
                ent.y,
                ent.radius * 1.08
              );
              if (hit) {
                sliceEntity(ent, sliceAngle);
              }
            }
          }

          if (ent.sliced) continue;

          // Check if fell off bottom after entering screen
          if (ent.enteredScreen && ent.vy > 0 && ent.y > h + ent.radius + 45) {
            if (ent.kind !== 'bomb' && !s.relaxedMode) {
              g.lives = Math.max(0, g.lives - 1);
              soundEngine.playMiss();
              g.callouts.push({
                id: g.nextId++,
                x: Math.max(80, Math.min(w - 80, ent.x)),
                y: h - 42,
                vy: -45,
                text: 'MISSED',
                color: '#F43F5E',
                alpha: 1,
                scale: 0.95,
              });
              syncStats();
              if (g.lives <= 0) {
                soundEngine.playGameOver();
                onGameOverRef.current({
                  score: g.score,
                  bestScore: Math.max(g.score, g.bestScore),
                  lives: 0,
                  maxLives: g.maxLives,
                  fruitsSliced: g.fruitsSliced,
                  bestCombo: g.bestCombo,
                  currentWave: g.currentWave,
                  lastComboCount: g.lastComboCount,
                });
              }
            }
            continue;
          }

          remainingEntities.push(ent);
        }
        g.entities = remainingEntities;

        // Update sliced halves
        g.halves = g.halves.filter((half) => {
          half.x += half.vx * dt;
          half.y += half.vy * dt;
          half.vy += gravity * dt;
          half.rotation += half.vr * dt;
          if (half.y > h + half.radius + 80) return false;
          return true;
        });

        // Update particles
        g.particles = g.particles.filter((p) => {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 420 * dt;
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          return p.life < p.maxLife;
        });

        // Fade splatters
        g.splatters = g.splatters.filter((sp) => {
          sp.alpha -= dt * 0.045;
          return sp.alpha > 0.01;
        });

        // Update floating callouts
        g.callouts = g.callouts.filter((c) => {
          c.y += c.vy * dt;
          c.alpha -= dt * 1.15;
          return c.alpha > 0.01;
        });

        // Update keyboard slash waves
        g.slashWaves = g.slashWaves.filter((sw) => {
          sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 14);
          sw.alpha -= dt * 4.2;
          return sw.alpha > 0.02;
        });
      }

      if (g.shakeTime > 0) g.shakeTime = Math.max(0, g.shakeTime - dt);
      if (g.flashAlpha > 0) g.flashAlpha = Math.max(0, g.flashAlpha - dt * 1.8);

      // 3. Render Scene
      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // Deep dark purple & black arcade backdrop
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, '#1B0E36');
      bgGrad.addColorStop(0.52, '#0D061B');
      bgGrad.addColorStop(1, '#05020A');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle dojo horizon grid lines for depth
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.06)';
      ctx.lineWidth = 1;
      const gridSize = 72;
      for (let gx = (w % gridSize) / 2; gx < w; gx += gridSize) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = (h % gridSize) / 2; gy < h; gy += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Apply screen shake if active
      if (g.shakeTime > 0 && !s.reducedMotion) {
        const sx = (Math.random() - 0.5) * g.shakeMagnitude * 2;
        const sy = (Math.random() - 0.5) * g.shakeMagnitude * 2;
        ctx.translate(sx, sy);
      }

      // Juice splatters on background wall
      for (const sp of g.splatters) {
        ctx.save();
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
        for (const b of sp.blobs) {
          ctx.beginPath();
          ctx.arc(sp.x + b.dx, sp.y + b.dy, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Sliced halves
      for (const half of g.halves) {
        drawSlicedHalf(ctx, half);
      }

      // Whole fruits & bombs
      for (const ent of g.entities) {
        drawWholeEntity(ctx, ent, now);
      }

      // Juice particles
      for (const p of g.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Keyboard crescent slash wave
      for (const sw of g.slashWaves) {
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing Katana Sword Trail
      if (g.trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < g.trail.length; i++) {
          const p0 = g.trail[i - 1];
          const p1 = g.trail[i];
          const progress = i / (g.trail.length - 1);
          const slicingBoost = p1.isSlicing ? 1.55 : 0.7;

          // Outer neon violet/cyan glow
          ctx.strokeStyle = p1.isSlicing
            ? `rgba(34, 211, 238, ${progress * 0.85})`
            : `rgba(168, 85, 247, ${progress * 0.45})`;
          ctx.shadowColor = p1.isSlicing ? '#22D3EE' : '#A855F7';
          ctx.shadowBlur = p1.isSlicing ? 22 : 10;
          ctx.lineWidth = progress * 14 * slicingBoost;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // White-hot blade core when slicing
          if (p1.isSlicing) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${progress * 0.95})`;
            ctx.shadowBlur = 0;
            ctx.lineWidth = progress * 5;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Active Blade Tip Reticle
      if (g.bladeVisible && (currentStatus === 'PLAYING' || currentStatus === 'START')) {
        ctx.save();
        ctx.translate(g.bladeX, g.bladeY);
        const outerR = g.isSlicing ? 18 : 13;
        ctx.strokeStyle = g.isSlicing ? '#22D3EE' : 'rgba(192, 132, 252, 0.85)';
        ctx.shadowColor = g.isSlicing ? '#22D3EE' : '#A855F7';
        ctx.shadowBlur = g.isSlicing ? 20 : 10;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, g.isSlicing ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating Score / Combo Callouts
      for (const c of g.callouts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.alpha);
        ctx.textAlign = 'center';
        ctx.font = `800 ${Math.round(24 * c.scale)}px "Bricolage Grotesque", system-ui, sans-serif`;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);

        if (c.subtext) {
          ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(c.subtext, c.x, c.y + 20);
        }
        ctx.restore();
      }

      // Bomb hit flash overlay
      if (g.flashAlpha > 0) {
        ctx.fillStyle = g.flashColor;
        ctx.globalAlpha = g.flashAlpha;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [handTracker, videoRef]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${
          controlMode === 'mouse' && status === 'PLAYING' ? 'cursor-crosshair touch-none' : ''
        }`}
        aria-label="Gesture Ninja Game Arena"
      />

      {/* Live AI Hand Tracking Corner Preview (only when webcam active & enabled) */}
      {controlMode === 'webcam' && cameraStatus === 'ready' && settings.showCameraPreview && (
        <div className="pointer-events-none fixed right-5 bottom-5 z-20 overflow-hidden rounded-xl border border-white/15 bg-[#0D071D]/90 shadow-2xl backdrop-blur-md">
          <canvas ref={previewCanvasRef} width={208} height={132} className="block" />
          <div className="flex items-center justify-between border-t border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
            <span>Hand Tracking</span>
            <span className="text-cyan-300">
              {settings.seatedMode ? 'Seated Box' : 'Full Frame'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
