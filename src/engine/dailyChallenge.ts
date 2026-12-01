import { generateMazeLevel } from './mazeGenerator';
import { hashStringToSeed } from './rng';
import { GameMode, MazePuzzle, PlayerProgress } from './types';

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateString(dt);
}

export function getRecentDateStrings(days: number = 14): string[] {
  const list: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    list.push(getLocalDateString(dt));
  }
  return list;
}

export function generateDailyPuzzle(dateStr: string = getLocalDateString()): MazePuzzle {
  const seed = hashStringToSeed(`NEON_DAILY_${dateStr}`);
  const modes: GameMode[] = [
    'classic',
    'time_attack',
    'dark_mode',
    'mirror_maze',
    'no_mistake',
    'boss_challenge',
  ];
  const mode = modes[seed % modes.length];
  const syntheticLevel = 22 + (seed % 26); // Challenging 6x6 to 8x8 range
  return generateMazeLevel(
    syntheticLevel,
    mode,
    seed,
    `Daily Matrix · ${dateStr}`
  );
}

export function getDailyLoginReward(streak: number): number {
  const dayInCycle = ((Math.max(1, streak) - 1) % 7) + 1;
  return 25 + dayInCycle * 15;
}

export function computeUpdatedDailyStreak(
  progress: PlayerProgress,
  completedDateStr: string
): number {
  const yesterday = getPreviousDateString(completedDateStr);
  const hadYesterday = Boolean(progress.dailyHistory[yesterday]?.completed);
  if (progress.dailyHistory[completedDateStr]?.completed) {
    return Math.max(1, progress.dailyStreak);
  }
  return hadYesterday ? progress.dailyStreak + 1 : 1;
}
