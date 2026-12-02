import React from 'react';
import {
  AlertTriangle,
  Camera,
  Hand,
  Loader2,
  MousePointer2,
  Play,
  Trophy,
  User,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { AccessibilitySettings, CameraStatus, ControlMode } from '../types/game';
import { AccessibilityControls } from './AccessibilityControls';

interface StartScreenProps {
  username: string;
  bestScore: number;
  leaderboardCount: number;
  controlMode: ControlMode;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  handDetected: boolean;
  gestureProgress: number;
  settings: AccessibilitySettings;
  onMouseStart: () => void;
  onRequestWebcam: () => void;
  onSelectControlMode: (mode: ControlMode) => void;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onChangeUsername: () => void;
  onOpenLeaderboard: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  username,
  bestScore,
  leaderboardCount,
  controlMode,
  cameraStatus,
  cameraError,
  handDetected,
  gestureProgress,
  settings,
  onMouseStart,
  onRequestWebcam,
  onSelectControlMode,
  onUpdateSettings,
  onChangeUsername,
  onOpenLeaderboard,
}) => {
  const isWebcamReady = cameraStatus === 'ready';
  const isWebcamLoading = cameraStatus === 'requesting' || cameraStatus === 'loading_model';

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div className="mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-stretch gap-6 rounded-3xl border border-white/12 bg-[#110824]/92 p-6 shadow-2xl backdrop-blur-xl lg:grid-cols-12 lg:p-9">
        {/* Left Column: Title, Instructions, Camera Access & Primary Play Action */}
        <div className="flex flex-col justify-between gap-6 lg:col-span-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-cyan-300">
                <span>AI Webcam Hand Tracking</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Accessible Arcade</span>
                {bestScore > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-mono-num">
                      <Trophy className="h-3.5 w-3.5" />
                      Best {bestScore}
                    </span>
                  </>
                )}
              </div>

              {username && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onChangeUsername();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  <User className="h-3.5 w-3.5 text-cyan-300" />
                  <span>{username}</span>
                  <span className="text-cyan-300">· Change</span>
                </button>
              )}
            </div>

            <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              GESTURE{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                NINJA
              </span>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Slice flying neon fruits in mid-air using your webcam and real-time hand tracking, or
              play smoothly by clicking and dragging your mouse.
            </p>

            {/* Clear 3-Step Instructions */}
            <ol className="mt-6 space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-3">
                <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-400/20 text-xs font-bold text-cyan-300">
                  1
                </span>
                <span>
                  {controlMode === 'mouse'
                    ? 'Hold your mouse button down and drag across the screen to swing your glowing sword trail.'
                    : 'Show an open palm to start. Once you’re in, point your index finger to control the blade.'}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-fuchsia-500/20 text-xs font-bold text-fuchsia-300">
                  2
                </span>
                <span>
                  Swipe quickly through fruits to split them and chain 3+ hits in one swipe for
                  Combo Bonuses.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-xs font-bold text-rose-300">
                  3
                </span>
                <span>
                  Avoid dark sparking bombs. In Arcade mode you have 3 lives; switch to Relaxed mode
                  for endless stress-free slicing.
                </span>
              </li>
            </ol>
          </div>

          {/* Camera Status & Large Primary CTA Buttons */}
          <div className="space-y-3 border-t border-white/10 pt-5">
            {controlMode === 'webcam' && (
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                {cameraStatus === 'idle' && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm text-slate-300">
                      Webcam access is needed for AI hand tracking.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onRequestWebcam();
                      }}
                      className="flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-fuchsia-500 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
                    >
                      <Camera className="h-4 w-4" />
                      <span>Enable Webcam</span>
                    </button>
                  </div>
                )}

                {isWebcamLoading && (
                  <div className="flex items-center gap-3 text-sm font-medium text-cyan-200">
                    <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                    <span>
                      {cameraStatus === 'requesting'
                        ? 'Waiting for webcam permission...'
                        : 'Loading Google MediaPipe Hand Landmarker...'}
                    </span>
                  </div>
                )}

                {isWebcamReady && (
                  <div className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-200">
                      <Hand aria-hidden="true" className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">Start gesture</p>
                      <p className="font-display text-lg font-bold text-white">Show an open palm</p>
                      <p className="text-sm text-slate-300">Face your palm toward the camera and hold for one second to start.</p>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Start gesture hold"
                      aria-valuenow={gestureProgress}
                      className="col-span-2 mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"
                    >
                      <div
                        className="h-full origin-left rounded-full bg-gradient-to-r from-cyan-400 to-lime-300 transition-transform duration-100 motion-reduce:transition-none"
                        style={{ transform: `scaleX(${gestureProgress / 100})` }}
                      />
                    </div>
                    <p role="status" className="col-span-2 text-xs font-semibold text-cyan-200">
                      {gestureProgress > 0
                        ? 'Palm recognized — keep holding'
                        : handDetected ? 'Hand in view — extend your fingers' : 'Waiting for your hand…'}
                    </p>
                  </div>
                )}

                {(cameraStatus === 'denied' || cameraStatus === 'error') && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5 text-sm text-rose-200">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      <span>
                        {cameraError ||
                          'Webcam access was denied or unavailable. You can play right away using Mouse Drag Controls.'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onSelectControlMode('mouse');
                        }}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap"
                      >
                        <MousePointer2 className="h-4 w-4" />
                        <span>Switch to Mouse Controls</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onRequestWebcam();
                        }}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Retry Webcam</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              {controlMode === 'mouse' ? (
                <button
                  type="button"
                  onClick={onMouseStart}
                  className="flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-7 py-3.5 text-lg font-extrabold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-transform hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start Game</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cameraStatus === 'idle' ? onRequestWebcam : onMouseStart}
                  className={`flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 text-base font-extrabold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
                    isWebcamReady
                      ? 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                      : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                  }`}
                >
                  {cameraStatus === 'idle' ? (
                    <>
                      <Camera className="h-5 w-5" />
                      <span>Enable Webcam to Play</span>
                    </>
                  ) : (
                    <>
                      <MousePointer2 className="h-5 w-5" />
                      <span>Play with Mouse Instead</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenLeaderboard();
                }}
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-base font-bold text-amber-200 transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <Trophy className="h-5 w-5 text-amber-300" />
                <span>Leaderboard</span>
                {leaderboardCount > 0 && (
                  <span className="font-mono-num text-xs text-slate-400">
                    ({leaderboardCount})
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Accessibility & Play Options */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-black/25 p-5 sm:p-6 lg:col-span-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Setup & Accessibility
            </h2>
            <p className="mt-1 mb-5 text-sm text-slate-400">
              Tailor motion sensitivity, seated reach, and play pace before or during your run.
            </p>
            <AccessibilityControls
              settings={settings}
              controlMode={controlMode}
              cameraStatus={cameraStatus}
              onUpdateSettings={onUpdateSettings}
              onSelectControlMode={onSelectControlMode}
              onRequestWebcam={onRequestWebcam}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
