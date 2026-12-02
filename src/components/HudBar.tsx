import React from 'react';
import {
  Heart,
  Pause,
  Play,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type {
  AccessibilitySettings,
  CameraStatus,
  ControlMode,
  GameStats,
  GameStatus,
} from '../types/game';

interface HudBarProps {
  status: GameStatus;
  stats: GameStats;
  controlMode: ControlMode;
  cameraStatus: CameraStatus;
  handDetected: boolean;
  settings: AccessibilitySettings;
  onTogglePause: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export const HudBar: React.FC<HudBarProps> = ({
  status,
  stats,
  controlMode,
  cameraStatus,
  handDetected,
  settings,
  onTogglePause,
  onToggleSound,
  onOpenSettings,
}) => {
  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-4 sm:px-7">
        {/* Left: Score & Best Score */}
        <div className="pointer-events-auto flex items-center gap-6 rounded-2xl border border-white/12 bg-[#120A26]/85 px-5 py-2.5 shadow-xl backdrop-blur-md">
          <div>
            <div className="text-xs font-medium text-slate-400">Score</div>
            <div className="font-mono-num text-2xl leading-tight font-bold text-cyan-300 sm:text-3xl">
              {stats.score}
            </div>
          </div>

          <div className="h-8 w-px bg-white/10" />

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span>Best</span>
            </div>
            <div className="font-mono-num text-lg leading-tight font-bold text-amber-300 sm:text-xl">
              {stats.bestScore}
            </div>
          </div>

          {!settings.relaxedMode && (
            <>
              <div className="hidden h-8 w-px bg-white/10 sm:block" />
              <div className="hidden sm:block">
                <div className="text-xs font-medium text-slate-400">Wave</div>
                <div className="font-mono-num text-lg leading-tight font-bold text-fuchsia-300">
                  {stats.currentWave}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Center: Lives (Arcade) or Relaxed Mode Indicator */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/12 bg-[#120A26]/85 px-4 py-2.5 shadow-xl backdrop-blur-md">
          {settings.relaxedMode ? (
            <span className="text-sm font-semibold text-lime-300 whitespace-nowrap">
              Relaxed Mode · Endless
            </span>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5" aria-label={`Lives remaining: ${stats.lives} of ${stats.maxLives}`}>
                {Array.from({ length: stats.maxLives }).map((_, idx) => {
                  const active = idx < stats.lives;
                  return (
                    <Heart
                      key={idx}
                      className={`h-6 w-6 transition-transform ${
                        active
                          ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.65)]'
                          : 'fill-white/5 text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono-num text-sm font-bold text-slate-200">
                {stats.lives}/{stats.maxLives}
              </span>
            </div>
          )}
        </div>

        {/* Right: Large Accessible Action Controls */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onToggleSound();
            }}
            aria-label={settings.soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#120A26]/85 text-slate-100 shadow-lg backdrop-blur-md transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-5 w-5 text-cyan-300" />
            ) : (
              <VolumeX className="h-5 w-5 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenSettings();
            }}
            aria-label="Open accessibility settings"
            className="flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-[#120A26]/85 px-4 text-sm font-semibold text-slate-100 shadow-lg backdrop-blur-md transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <SlidersHorizontal className="h-4 w-4 text-fuchsia-300" />
            <span className="hidden md:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onTogglePause();
            }}
            aria-label={status === 'PAUSED' ? 'Resume game' : 'Pause game'}
            className="flex h-12 min-w-[112px] items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-400/15 px-5 text-sm font-bold text-cyan-100 shadow-lg backdrop-blur-md transition-colors hover:bg-cyan-400/25 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {status === 'PAUSED' ? (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Helpful contextual prompt during gameplay */}
      {status === 'PLAYING' && controlMode === 'webcam' && cameraStatus === 'ready' && !handDetected && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-amber-400/40 bg-[#120A26]/90 px-5 py-2.5 text-center text-sm font-medium text-amber-200 shadow-xl backdrop-blur-md">
          Hold one hand up to the webcam and swipe with your index finger
        </div>
      )}

      {status === 'PLAYING' && controlMode === 'mouse' && (
        <div className="pointer-events-none fixed bottom-5 left-5 z-20 rounded-xl border border-white/12 bg-[#120A26]/80 px-4 py-2 text-xs font-medium text-slate-300 backdrop-blur-md">
          Hold left mouse button and drag across fruits to slice
        </div>
      )}
    </>
  );
};
