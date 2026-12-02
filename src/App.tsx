/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameOverModal } from './components/GameOverModal';
import { HudBar } from './components/HudBar';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PauseModal } from './components/PauseModal';
import { StartScreen } from './components/StartScreen';
import { UsernameModal } from './components/UsernameModal';
import { GameCanvas } from './game/GameCanvas';
import { MediaPipeHandTracker } from './tracking/handTracker';
import type {
  AccessibilitySettings,
  CameraStatus,
  ControlMode,
  GameStats,
  GameStatus,
  LeaderboardEntry,
} from './types/game';
import {
  getPlayerRank,
  hasConfirmedSessionUsername,
  loadLeaderboard,
  loadSavedUsername,
  saveUsername,
  upsertLeaderboardScore,
} from './utils/leaderboard';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  sensitivity: 6,
  seatedMode: false,
  oneHandMode: true,
  relaxedMode: false,
  soundEnabled: true,
  showCameraPreview: true,
  reducedMotion: false,
};

function loadInitialSettings(): AccessibilitySettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  try {
    const raw = localStorage.getItem('gesture_ninja_settings');
    if (raw) {
      return {
        ...DEFAULT_SETTINGS,
        ...JSON.parse(raw),
        reducedMotion: prefersReduced || Boolean(JSON.parse(raw).reducedMotion),
      };
    }
  } catch {
    // Ignore parse/storage errors
  }
  return { ...DEFAULT_SETTINGS, reducedMotion: prefersReduced };
}

function loadBestScore(): number {
  try {
    const val = Number(localStorage.getItem('gesture_ninja_best_score') || '0');
    return Number.isNaN(val) ? 0 : val;
  } catch {
    return 0;
  }
}

export default function App() {
  const [status, setStatus] = useState<GameStatus>('START');
  const [controlMode, setControlMode] = useState<ControlMode>('webcam');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [gestureProgress, setGestureProgress] = useState(0);
  const [settings, setSettings] = useState<AccessibilitySettings>(loadInitialSettings);
  const [resetSignal, setResetSignal] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [username, setUsername] = useState<string>(() => loadSavedUsername());
  const [showUsernameModal, setShowUsernameModal] = useState<boolean>(
    () => !hasConfirmedSessionUsername()
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const canVerifyStart = status === 'START' && controlMode === 'webcam' && cameraStatus === 'ready' &&
    Boolean(username.trim()) && !showUsernameModal && !showLeaderboard;

  const [stats, setStats] = useState<GameStats>(() => ({
    score: 0,
    bestScore: loadBestScore(),
    lives: 3,
    maxLives: 3,
    fruitsSliced: 0,
    bestCombo: 0,
    currentWave: 1,
    lastComboCount: 0,
  }));

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<MediaPipeHandTracker | null>(null);
  if (!trackerRef.current) {
    trackerRef.current = new MediaPipeHandTracker();
  }

  const runStartBestRef = useRef<number>(loadBestScore());

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    try {
      localStorage.setItem('gesture_ninja_settings', JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    trackerRef.current?.resetSmoothing();
  }, []);

  useEffect(() => {
    return () => {
      stopWebcam();
      trackerRef.current?.dispose();
    };
  }, [stopWebcam]);

  const requestWebcam = useCallback(async () => {
    if (cameraStatus === 'requesting' || cameraStatus === 'loading_model') return;
    soundEngine.unlock();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setCameraError(
        'Camera API is not available in this browser context. You can play using Mouse Controls.'
      );
      return;
    }

    setCameraStatus('requesting');
    setCameraError(null);

    try {
      stopWebcam();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        throw new Error('Video element unavailable');
      }

      video.srcObject = stream;
      await new Promise<void>((resolve) => {
        if (video.readyState >= 2) {
          resolve();
          return;
        }
        const onLoaded = () => {
          video.removeEventListener('loadeddata', onLoaded);
          resolve();
        };
        video.addEventListener('loadeddata', onLoaded);
      });
      await video.play();

      setCameraStatus('loading_model');
      await trackerRef.current!.initialize();
      setCameraStatus('ready');
    } catch (err) {
      stopWebcam();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setCameraError(
          'Webcam permission was denied. Allow camera access or switch to Mouse Controls to play immediately.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraStatus('error');
        setCameraError(
          'No webcam was detected on this device. Switch to Mouse Controls to play.'
        );
      } else {
        setCameraStatus('error');
        setCameraError(
          'Could not start webcam hand tracking. You can switch to Mouse Controls anytime.'
        );
      }
    }
  }, [cameraStatus, stopWebcam]);

  const handleUpdateSettings = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordScoreToLeaderboard = useCallback(
    (finalStats: GameStats) => {
      if (!username.trim() || finalStats.score <= 0) return;
      const updated = upsertLeaderboardScore({
        username,
        score: finalStats.score,
        fruitsSliced: finalStats.fruitsSliced,
        bestCombo: finalStats.bestCombo,
        mode: settings.relaxedMode ? 'relaxed' : 'arcade',
      });
      setLeaderboard(updated);
    },
    [settings.relaxedMode, username]
  );

  const beginRun = useCallback(() => {
    if (!username.trim()) {
      setShowUsernameModal(true);
      return;
    }
    runStartBestRef.current = stats.bestScore;
    setIsNewBest(false);
    setResetSignal((n) => n + 1);
    setStatus('PLAYING');
    soundEngine.playGameStart();
  }, [stats.bestScore, username]);

  const handleMouseStart = useCallback(() => {
    setControlMode('mouse');
    beginRun();
  }, [beginRun]);

  const handleGestureProgress = useCallback((progress: number) => {
    setGestureProgress(progress);
    if (progress === 100 && canVerifyStart) beginRun();
  }, [beginRun, canVerifyStart]);

  const handleGameOver = useCallback(
    (finalStats: GameStats) => {
      setStats(finalStats);
      setIsNewBest(finalStats.score > 0 && finalStats.score > runStartBestRef.current);
      recordScoreToLeaderboard(finalStats);
      setStatus('GAME_OVER');
    },
    [recordScoreToLeaderboard]
  );

  const handleTogglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleMainMenu = useCallback(() => {
    if (stats.score > 0) {
      recordScoreToLeaderboard(stats);
    }
    setResetSignal((n) => n + 1);
    setStatus('START');
  }, [recordScoreToLeaderboard, stats]);

  const handleRestart = useCallback(() => {
    if (controlMode === 'webcam') {
      soundEngine.playUiClick();
      handleMainMenu();
      return;
    }
    recordScoreToLeaderboard(stats);
    beginRun();
  }, [beginRun, controlMode, handleMainMenu, recordScoreToLeaderboard, stats]);

  const handleSaveUsername = useCallback((nextName: string) => {
    const saved = saveUsername(nextName);
    setUsername(saved);
    setShowUsernameModal(false);
  }, []);

  // Global keyboard shortcut for Pause (P or Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showUsernameModal || showLeaderboard) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (status === 'PLAYING' || status === 'PAUSED') {
          e.preventDefault();
          handleTogglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, handleTogglePause, showUsernameModal, showLeaderboard]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070310] text-slate-100">
      {/* Hidden video element feeding real-time frames to MediaPipe HandLandmarker */}
      <video ref={videoRef} playsInline muted className="hidden" />

      <GameCanvas
        status={status}
        controlMode={controlMode}
        cameraStatus={cameraStatus}
        canVerifyStart={canVerifyStart}
        settings={settings}
        videoRef={videoRef}
        handTracker={trackerRef.current}
        resetSignal={resetSignal}
        onStatsChange={setStats}
        onGameOver={handleGameOver}
        onHandDetectedChange={setHandDetected}
        onGestureProgressChange={handleGestureProgress}
      />

      {(status === 'PLAYING' || status === 'PAUSED') && (
        <HudBar
          status={status}
          stats={stats}
          controlMode={controlMode}
          cameraStatus={cameraStatus}
          handDetected={handDetected}
          settings={settings}
          onTogglePause={handleTogglePause}
          onToggleSound={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          onOpenSettings={() => setStatus('PAUSED')}
        />
      )}

      {status === 'START' && (
        <StartScreen
          username={username}
          bestScore={stats.bestScore}
          leaderboardCount={leaderboard.length}
          controlMode={controlMode}
          cameraStatus={cameraStatus}
          cameraError={cameraError}
          handDetected={handDetected}
          gestureProgress={canVerifyStart ? gestureProgress : 0}
          settings={settings}
          onMouseStart={handleMouseStart}
          onRequestWebcam={requestWebcam}
          onSelectControlMode={setControlMode}
          onUpdateSettings={handleUpdateSettings}
          onChangeUsername={() => setShowUsernameModal(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {status === 'PAUSED' && (
        <PauseModal
          settings={settings}
          controlMode={controlMode}
          cameraStatus={cameraStatus}
          onResume={() => setStatus('PLAYING')}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
          onUpdateSettings={handleUpdateSettings}
          onSelectControlMode={setControlMode}
          onRequestWebcam={requestWebcam}
        />
      )}

      {status === 'GAME_OVER' && (
        <GameOverModal
          username={username}
          stats={stats}
          isNewBest={isNewBest}
          leaderboard={leaderboard}
          playerRank={getPlayerRank(leaderboard, username)}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {showUsernameModal && (
        <UsernameModal
          initialUsername={username}
          canCancel={username.trim().length >= 2}
          onSubmit={handleSaveUsername}
          onCancel={() => setShowUsernameModal(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={leaderboard}
          currentUsername={username}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
    </main>
  );
}
