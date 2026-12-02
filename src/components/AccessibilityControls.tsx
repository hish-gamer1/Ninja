import React from 'react';
import {
  Accessibility,
  Camera,
  Eye,
  Hand,
  Minus,
  MousePointer2,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { AccessibilitySettings, CameraStatus, ControlMode } from '../types/game';

interface AccessibilityControlsProps {
  settings: AccessibilitySettings;
  controlMode: ControlMode;
  cameraStatus: CameraStatus;
  compact?: boolean;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onSelectControlMode: (mode: ControlMode) => void;
  onRequestWebcam: () => void;
}

export const AccessibilityControls: React.FC<AccessibilityControlsProps> = ({
  settings,
  controlMode,
  cameraStatus,
  compact = false,
  onUpdateSettings,
  onSelectControlMode,
  onRequestWebcam,
}) => {
  const toggleSetting = (key: keyof AccessibilitySettings) => {
    soundEngine.playUiClick();
    onUpdateSettings({ [key]: !settings[key] } as Partial<AccessibilitySettings>);
  };

  const adjustSensitivity = (delta: number) => {
    soundEngine.playUiClick();
    const next = Math.max(1, Math.min(10, settings.sensitivity + delta));
    onUpdateSettings({ sensitivity: next });
  };

  return (
    <div className="space-y-5">
      {/* Control Input Selector */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-200">Control Method</span>
          <span className="text-xs text-slate-400">
            {controlMode === 'webcam' ? 'Index finger tracking' : 'Click & drag to slice'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectControlMode('webcam');
              if (cameraStatus !== 'ready') {
                onRequestWebcam();
              }
            }}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              controlMode === 'webcam'
                ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Camera className="h-4 w-4 shrink-0" />
            <span>Webcam AI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onSelectControlMode('mouse');
            }}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              controlMode === 'mouse'
                ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <MousePointer2 className="h-4 w-4 shrink-0" />
            <span>Mouse Drag</span>
          </button>
        </div>
      </div>

      {/* Game Pace / Mode Selector */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-200">Play Mode</span>
          <span className="text-xs text-slate-400">
            {settings.relaxedMode ? 'No timer, no lives lost' : '3 lives · Bombs · Escalating pace'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onUpdateSettings({ relaxedMode: false });
            }}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              !settings.relaxedMode
                ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-100'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Arcade</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onUpdateSettings({ relaxedMode: true });
            }}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              settings.relaxedMode
                ? 'border-lime-400 bg-lime-400/15 text-lime-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Accessibility className="h-4 w-4 shrink-0" />
            <span>Relaxed</span>
          </button>
        </div>
      </div>

      {/* Gesture Sensitivity Slider with Large +/- Stepper Buttons */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="sensitivity-slider" className="text-sm font-semibold text-slate-200">
            Gesture Sensitivity
          </label>
          <span className="font-mono-num text-sm font-bold text-cyan-300">
            {settings.sensitivity} / 10
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Decrease sensitivity"
            onClick={() => adjustSensitivity(-1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            id="sensitivity-slider"
            type="range"
            min={1}
            max={10}
            step={1}
            value={settings.sensitivity}
            onChange={(e) => onUpdateSettings({ sensitivity: Number(e.target.value) })}
            className="arcade-slider w-full"
          />
          <button
            type="button"
            aria-label="Increase sensitivity"
            onClick={() => adjustSensitivity(1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-slate-400">
          <span>Requires fast swipe</span>
          <span>Gentle motion slices</span>
        </div>
      </div>

      {/* Accessibility Toggles */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <button
          type="button"
          role="switch"
          aria-checked={settings.seatedMode}
          onClick={() => toggleSetting('seatedMode')}
          className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
            settings.seatedMode
              ? 'border-cyan-400/60 bg-cyan-400/10 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Accessibility className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>Seated Play</span>
          </span>
          <span className="text-xs font-semibold text-cyan-300">
            {settings.seatedMode ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={settings.oneHandMode}
          onClick={() => toggleSetting('oneHandMode')}
          className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
            settings.oneHandMode
              ? 'border-cyan-400/60 bg-cyan-400/10 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Hand className="h-4 w-4 shrink-0 text-fuchsia-300" />
            <span>One-Hand Auto</span>
          </span>
          <span className="text-xs font-semibold text-cyan-300">
            {settings.oneHandMode ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={settings.soundEnabled}
          onClick={() => toggleSetting('soundEnabled')}
          className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
            settings.soundEnabled
              ? 'border-cyan-400/60 bg-cyan-400/10 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 shrink-0 text-lime-300" />
            ) : (
              <VolumeX className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <span>Sound FX</span>
          </span>
          <span className="text-xs font-semibold text-cyan-300">
            {settings.soundEnabled ? 'On' : 'Muted'}
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={settings.showCameraPreview}
          onClick={() => toggleSetting('showCameraPreview')}
          className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
            settings.showCameraPreview
              ? 'border-cyan-400/60 bg-cyan-400/10 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <Eye className="h-4 w-4 shrink-0 text-amber-300" />
            <span>Hand Preview</span>
          </span>
          <span className="text-xs font-semibold text-cyan-300">
            {settings.showCameraPreview ? 'Shown' : 'Hidden'}
          </span>
        </button>
      </div>
    </div>
  );
};
