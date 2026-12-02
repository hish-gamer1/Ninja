import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Trophy, User } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface UsernameModalProps {
  initialUsername: string;
  canCancel: boolean;
  onSubmit: (username: string) => void;
  onCancel?: () => void;
}

export const UsernameModal: React.FC<UsernameModalProps> = ({
  initialUsername,
  canCancel,
  onSubmit,
  onCancel,
}) => {
  const [value, setValue] = useState(initialUsername);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setError('Please enter at least 2 characters for your ninja name.');
      return;
    }
    soundEngine.playUiClick();
    onSubmit(trimmed.slice(0, 20));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="username-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#120926]/95 p-7 shadow-2xl sm:p-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-cyan-300">
          <Trophy className="h-4 w-4 text-amber-300" />
          <span>Permanent Arcade Leaderboard</span>
        </div>

        <h2
          id="username-modal-title"
          className="font-display text-3xl font-extrabold text-white"
        >
          Enter Your Username
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Your high scores will be saved under this name on the permanent leaderboard.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="ninja-username-input"
              className="mb-2 block text-sm font-semibold text-slate-200"
            >
              Player Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                id="ninja-username-input"
                type="text"
                maxLength={20}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. NeonBlade"
                className="min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 pr-4 pl-12 text-base font-medium text-white placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
              />
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-rose-300" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button
              type="submit"
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-6 py-3 text-base font-extrabold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition-transform hover:scale-[1.01] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <span>Continue</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            {canCancel && onCancel && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onCancel();
                }}
                className="flex min-h-[52px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-base font-semibold text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
