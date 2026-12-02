import React from 'react';
import { Award, Home, Medal, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { GameStats, LeaderboardEntry } from '../types/game';

interface GameOverModalProps {
  username: string;
  stats: GameStats;
  isNewBest: boolean;
  leaderboard: LeaderboardEntry[];
  playerRank: number | null;
  onRestart: () => void;
  onMainMenu: () => void;
  onOpenLeaderboard: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  username,
  stats,
  isNewBest,
  leaderboard,
  playerRank,
  onRestart,
  onMainMenu,
  onOpenLeaderboard,
}) => {
  const topThree = leaderboard.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#120926]/95 p-7 text-center shadow-2xl sm:p-8">
        {isNewBest && (
          <div className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
            <Award className="h-4 w-4" />
            <span>New Personal Best!</span>
          </div>
        )}

        <h2 id="gameover-title" className="font-display text-4xl font-extrabold text-white">
          Game Over
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          {username ? `${username}'s final run summary` : 'Final run summary'}
          {playerRank !== null && (
            <span className="font-semibold text-cyan-300"> · Ranked #{playerRank}</span>
          )}
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-5">
          <div className="text-xs font-medium text-slate-400">Final Score</div>
          <div className="font-mono-num mt-1 text-5xl font-extrabold text-cyan-300">
            {stats.score}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                <span>Best</span>
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-amber-300">
                {stats.bestScore}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Fruits</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-lime-300">
                {stats.fruitsSliced}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Max Combo</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-fuchsia-300">
                {stats.bestCombo > 0 ? `${stats.bestCombo}x` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Top 3 Permanent Leaderboard Preview */}
        {topThree.length > 0 && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-4 text-left">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Top Rankings</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onOpenLeaderboard();
                }}
                className="text-xs font-semibold text-cyan-300 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                View Full Leaderboard
              </button>
            </div>
            <div className="space-y-1.5">
              {topThree.map((entry, idx) => {
                const isYou =
                  username.trim().toLowerCase() === entry.username.toLowerCase();
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                      isYou ? 'bg-cyan-400/12 text-white' : 'bg-white/5 text-slate-200'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Medal
                        className={`h-4 w-4 shrink-0 ${
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                              ? 'text-slate-300'
                              : 'text-orange-300'
                        }`}
                      />
                      <span className="truncate font-semibold">{entry.username}</span>
                      {isYou && <span className="text-xs text-cyan-300">(You)</span>}
                    </div>
                    <span className="font-mono-num font-bold text-cyan-300">
                      {entry.score}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              soundEngine.playGameStart();
              onRestart();
            }}
            className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-6 py-3 text-base font-extrabold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.3)] transition-transform hover:scale-[1.01] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onMainMenu();
            }}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-base font-semibold text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Home className="h-5 w-5" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
