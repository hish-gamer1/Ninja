import React from 'react';
import { Medal, Trophy, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { LeaderboardEntry } from '../types/game';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  currentUsername: string;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  currentUsername,
  onClose,
}) => {
  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-3xl border border-white/15 bg-[#120926]/95 p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Trophy className="h-4 w-4" />
              <span>All-Time Local Rankings</span>
            </div>
            <h2 id="leaderboard-title" className="font-display text-3xl font-extrabold text-white">
              Leaderboard
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close leaderboard"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-8 text-center">
              <Trophy className="mx-auto h-9 w-9 text-slate-500" />
              <p className="mt-3 text-base font-semibold text-slate-200">
                No scores recorded yet
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Play a round to claim the #1 spot on the permanent leaderboard.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isCurrentPlayer =
                  currentUsername.trim().toLowerCase() === entry.username.toLowerCase();

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 ${
                      isCurrentPlayer
                        ? 'border-cyan-400/50 bg-cyan-400/10'
                        : 'border-white/10 bg-black/25'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                          rank === 1
                            ? 'bg-amber-400/20 text-amber-300'
                            : rank === 2
                              ? 'bg-slate-300/20 text-slate-200'
                              : rank === 3
                                ? 'bg-orange-400/20 text-orange-300'
                                : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {rank <= 3 ? <Medal className="h-4 w-4" /> : `#${rank}`}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 truncate text-base font-bold text-white">
                          <span className="truncate">{entry.username}</span>
                          {isCurrentPlayer && (
                            <span className="text-xs font-semibold text-cyan-300">(You)</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span>{entry.mode === 'relaxed' ? 'Relaxed' : 'Arcade'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{entry.fruitsSliced} fruits</span>
                          {entry.bestCombo > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num">{entry.bestCombo}x combo</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(entry.updatedAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono-num text-xl font-extrabold text-cyan-300">
                        {entry.score}
                      </div>
                      <div className="text-xs text-slate-400">pts</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-6 py-2.5 text-base font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
