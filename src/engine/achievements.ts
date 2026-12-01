import { AchievementDef, PlayerProgress } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_circuit',
    titleKey: 'ach_first_circuit_title',
    descKey: 'ach_first_circuit_desc',
    target: 1,
    rewardCoins: 40,
    metric: 'levels_completed',
  },
  {
    id: 'pathfinder_10',
    titleKey: 'ach_pathfinder_title',
    descKey: 'ach_pathfinder_desc',
    target: 10,
    rewardCoins: 100,
    metric: 'levels_completed',
  },
  {
    id: 'labyrinth_master_25',
    titleKey: 'ach_master_title',
    descKey: 'ach_master_desc',
    target: 25,
    rewardCoins: 200,
    metric: 'levels_completed',
  },
  {
    id: 'mind_breaker_50',
    titleKey: 'ach_breaker_title',
    descKey: 'ach_breaker_desc',
    target: 50,
    rewardCoins: 500,
    metric: 'levels_completed',
  },
  {
    id: 'star_collector_30',
    titleKey: 'ach_stars30_title',
    descKey: 'ach_stars30_desc',
    target: 30,
    rewardCoins: 120,
    metric: 'total_stars',
  },
  {
    id: 'star_sovereign_100',
    titleKey: 'ach_stars100_title',
    descKey: 'ach_stars100_desc',
    target: 100,
    rewardCoins: 350,
    metric: 'total_stars',
  },
  {
    id: 'perfectionist_5',
    titleKey: 'ach_perfect5_title',
    descKey: 'ach_perfect5_desc',
    target: 5,
    rewardCoins: 90,
    metric: 'perfect_levels',
  },
  {
    id: 'mode_explorer',
    titleKey: 'ach_modes_title',
    descKey: 'ach_modes_desc',
    target: 4,
    rewardCoins: 160,
    metric: 'modes_won',
  },
  {
    id: 'boss_slayer',
    titleKey: 'ach_boss_title',
    descKey: 'ach_boss_desc',
    target: 1,
    rewardCoins: 150,
    metric: 'boss_won',
  },
  {
    id: 'daily_devotee',
    titleKey: 'ach_daily_title',
    descKey: 'ach_daily_desc',
    target: 3,
    rewardCoins: 140,
    metric: 'daily_streak',
  },
  {
    id: 'style_curator',
    titleKey: 'ach_themes_title',
    descKey: 'ach_themes_desc',
    target: 3,
    rewardCoins: 120,
    metric: 'themes_owned',
  },
  {
    id: 'daily_veteran',
    titleKey: 'ach_daily_vet_title',
    descKey: 'ach_daily_vet_desc',
    target: 7,
    rewardCoins: 240,
    metric: 'daily_completed',
  },
];

export function getAchievementCurrentValue(
  ach: AchievementDef,
  progress: PlayerProgress
): number {
  const records = Object.values(progress.levelRecords);
  switch (ach.metric) {
    case 'levels_completed':
      return records.filter((r) => r.completed).length;
    case 'total_stars':
      return records.reduce((sum, r) => sum + r.stars, 0);
    case 'perfect_levels':
      return records.filter((r) => r.stars === 3).length;
    case 'modes_won':
      return progress.modesWon.length;
    case 'daily_completed':
      return Object.values(progress.dailyHistory).filter((d) => d.completed).length;
    case 'daily_streak':
      return progress.dailyStreak;
    case 'themes_owned':
      return progress.unlockedThemes.length;
    case 'boss_won':
      return progress.modesWon.includes('boss_challenge') ? 1 : 0;
  }
}
