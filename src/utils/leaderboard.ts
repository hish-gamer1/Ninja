import type { LeaderboardEntry } from '../types/game';

const LEADERBOARD_KEY = 'gesture_ninja_leaderboard_v1';
const USERNAME_KEY = 'gesture_ninja_username';
const SESSION_KEY = 'gesture_ninja_session_username_set';

export function loadSavedUsername(): string {
  try {
    return (localStorage.getItem(USERNAME_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveUsername(username: string): string {
  const clean = username.trim().slice(0, 20);
  try {
    if (clean) {
      localStorage.setItem(USERNAME_KEY, clean);
      sessionStorage.setItem(SESSION_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function hasConfirmedSessionUsername(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1' && loadSavedUsername().length > 0;
  } catch {
    return false;
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortLeaderboard(
      parsed.filter(
        (item): item is LeaderboardEntry =>
          Boolean(item) &&
          typeof item.username === 'string' &&
          typeof item.score === 'number'
      )
    );
  } catch {
    return [];
  }
}

function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.bestCombo !== a.bestCombo) return b.bestCombo - a.bestCombo;
    if (b.fruitsSliced !== a.fruitsSliced) return b.fruitsSliced - a.fruitsSliced;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function upsertLeaderboardScore(input: {
  username: string;
  score: number;
  fruitsSliced: number;
  bestCombo: number;
  mode: 'arcade' | 'relaxed';
}): LeaderboardEntry[] {
  const cleanName = input.username.trim().slice(0, 20);
  const current = loadLeaderboard();
  if (!cleanName || input.score <= 0) {
    return current;
  }

  const nowIso = new Date().toISOString();
  const existingIdx = current.findIndex(
    (entry) => entry.username.toLowerCase() === cleanName.toLowerCase()
  );

  let updated: LeaderboardEntry[];
  if (existingIdx >= 0) {
    const existing = current[existingIdx];
    const shouldReplace =
      input.score > existing.score ||
      (input.score === existing.score && input.fruitsSliced > existing.fruitsSliced);

    if (!shouldReplace) {
      return current;
    }

    updated = current.map((entry, idx) =>
      idx === existingIdx
        ? {
            ...entry,
            username: cleanName,
            score: input.score,
            fruitsSliced: input.fruitsSliced,
            bestCombo: Math.max(existing.bestCombo, input.bestCombo),
            mode: input.mode,
            updatedAt: nowIso,
          }
        : entry
    );
  } else {
    updated = [
      ...current,
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        username: cleanName,
        score: input.score,
        fruitsSliced: input.fruitsSliced,
        bestCombo: input.bestCombo,
        mode: input.mode,
        updatedAt: nowIso,
      },
    ];
  }

  const sorted = sortLeaderboard(updated).slice(0, 25);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage errors
  }
  return sorted;
}

export function getPlayerRank(entries: LeaderboardEntry[], username: string): number | null {
  if (!username.trim()) return null;
  const idx = entries.findIndex(
    (e) => e.username.toLowerCase() === username.trim().toLowerCase()
  );
  return idx >= 0 ? idx + 1 : null;
}
