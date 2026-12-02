import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { AccessibilitySettings, CameraStatus, ControlMode } from '../types/game';
import { AccessibilityControls } from './AccessibilityControls';

interface PauseModalProps {
  settings: AccessibilitySettings;
  controlMode: ControlMode;
  cameraStatus: CameraStatus;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onSelectControlMode: (mode: ControlMode) => void;
  onRequestWebcam: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  controlMode,
  cameraStatus,
  onResume,
  onRestart,
  onMainMenu,
  onUpdateSettings,
  onSelectControlMode,
  onRequestWebcam,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#120926]/95 p-6 shadow-2xl sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="pause-title" className="font-display text-3xl font-extrabold text-white">
              Game Paused
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Adjust sensitivity or controls anytime, then jump right back in.
            </p>
          </div>
        </div>

        <AccessibilityControls
          settings={settings}
          controlMode={controlMode}
          cameraStatus={cameraStatus}
          compact
          onUpdateSettings={onUpdateSettings}
          onSelectControlMode={onSelectControlMode}
          onRequestWebcam={onRequestWebcam}
        />

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onResume();
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-base font-extrabold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playGameStart();
              onRestart();
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onMainMenu();
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-base font-semibold text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Home className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
