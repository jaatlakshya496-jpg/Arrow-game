import { BoosterType, GameMode, LevelCompleteResult, MazePuzzle } from './types';

export const BOOSTER_PRICES: Record<BoosterType, number> = {
  hint: 40,
  undo: 25,
  reveal: 90,
  freeze: 60,
};

export function calculateStars(
  puzzle: MazePuzzle,
  timeSeconds: number,
  movesUsed: number,
  mistakes: number
): number {
  const optimalMoves = Math.max(1, puzzle.solutionPath.length - 1);
  const extraMoves = Math.max(0, movesUsed - optimalMoves);

  if (puzzle.mode === 'time_attack' && puzzle.timeLimitSeconds) {
    const ratio = timeSeconds / puzzle.timeLimitSeconds;
    if (ratio <= 0.52 && mistakes === 0) return 3;
    if (ratio <= 0.78 && mistakes <= 2) return 2;
    return 1;
  }

  if (mistakes === 0 && timeSeconds <= puzzle.parTimeSeconds * 1.15 && extraMoves <= 4) {
    return 3;
  }
  if (mistakes <= 2 && timeSeconds <= puzzle.parTimeSeconds * 1.85) {
    return 2;
  }
  return 1;
}

export function calculateLevelReward(
  puzzle: MazePuzzle,
  timeSeconds: number,
  movesUsed: number,
  mistakes: number,
  isDaily: boolean,
  isFirstClear: boolean,
  previousBestScore: number
): LevelCompleteResult {
  const stars = calculateStars(puzzle, timeSeconds, movesUsed, mistakes);
  const modeMultiplier =
    puzzle.mode === 'boss_challenge'
      ? 2.2
      : puzzle.category === 'Extreme'
        ? 1.5
        : puzzle.mode === 'no_mistake' || puzzle.mode === 'mirror_maze' || puzzle.mode === 'dark_mode'
          ? 1.35
          : 1.0;

  const baseCoins = Math.round((15 + puzzle.difficultyRating * 4) * modeMultiplier);
  const perfectBonus = mistakes === 0 ? Math.round(15 * modeMultiplier) : 0;
  const speedBonus =
    timeSeconds <= puzzle.parTimeSeconds * 0.75 ? Math.round(12 * modeMultiplier) : 0;
  const dailyBonus = isDaily ? 60 : 0;
  const firstClearBonus = isFirstClear ? 10 : 0;

  const coinsEarned = baseCoins + perfectBonus + speedBonus + dailyBonus + firstClearBonus;

  const score = Math.max(
    100,
    Math.round(
      (stars * 500 +
        Math.max(0, puzzle.parTimeSeconds * 2 - timeSeconds) * 18 -
        mistakes * 90) *
        modeMultiplier
    )
  );

  return {
    levelNumber: puzzle.levelNumber,
    mode: puzzle.mode,
    isDaily,
    stars,
    coinsEarned,
    baseCoins: baseCoins + dailyBonus + firstClearBonus,
    perfectBonus,
    speedBonus,
    timeSeconds,
    movesUsed,
    mistakes,
    score,
    isNewBest: score > previousBestScore,
  };
}

export function getModeCoinLabel(mode: GameMode): string {
  switch (mode) {
    case 'classic':
      return '1.0x';
    case 'time_attack':
      return '1.2x';
    case 'no_mistake':
      return '1.35x';
    case 'dark_mode':
      return '1.35x';
    case 'mirror_maze':
      return '1.35x';
    case 'boss_challenge':
      return '2.2x';
  }
}
