export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type DifficultyCategory = 'Beginner' | 'Easy' | 'Medium' | 'Hard' | 'Extreme';

export type GameMode =
  | 'classic'
  | 'time_attack'
  | 'no_mistake'
  | 'dark_mode'
  | 'mirror_maze'
  | 'boss_challenge';

export type ThemeId =
  | 'cyber_neon'
  | 'space_galaxy'
  | 'ice_world'
  | 'lava_world'
  | 'matrix_world'
  | 'golden_future';

export type ArrowStyleId = 'chevron' | 'pulse_vector' | 'tri_prism' | 'laser_dart';

export type GlowStyleId = 'electric_bloom' | 'plasma_core' | 'dual_helix';

export type AvatarId =
  | 'cyber_runner'
  | 'void_architect'
  | 'solar_sentinel'
  | 'prism_phantom'
  | 'circuit_sage';

export type BoosterType = 'hint' | 'undo' | 'reveal' | 'freeze';

export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'ja';

export type GameScreen = 'HOME' | 'LEVEL_SELECT' | 'PLAYING';

export interface GridCoord {
  row: number;
  col: number;
}

export interface MazeEdge {
  from: GridCoord;
  to: GridCoord;
  direction: Direction;
  isSolution: boolean;
}

export interface MazePuzzle {
  id: string;
  levelNumber: number;
  title: string;
  mode: GameMode;
  category: DifficultyCategory;
  rows: number;
  cols: number;
  start: GridCoord;
  end: GridCoord;
  waypoints: GridCoord[];
  edges: MazeEdge[];
  adjacency: Record<string, MazeEdge[]>;
  activeNodes: Record<string, boolean>;
  solutionPath: GridCoord[];
  parTimeSeconds: number;
  timeLimitSeconds: number | null;
  difficultyRating: number;
  seed: number;
}

export interface LevelProgressRecord {
  levelNumber: number;
  completed: boolean;
  stars: number;
  bestTimeSeconds: number | null;
  bestMoves: number | null;
  bestScore: number;
}

export interface DailyChallengeRecord {
  date: string;
  completed: boolean;
  stars: number;
  timeSeconds: number;
  score: number;
}

export interface AchievementDef {
  id: string;
  titleKey: string;
  descKey: string;
  target: number;
  rewardCoins: number;
  metric:
    | 'levels_completed'
    | 'total_stars'
    | 'perfect_levels'
    | 'modes_won'
    | 'daily_completed'
    | 'daily_streak'
    | 'themes_owned'
    | 'boss_won';
}

export interface PlayerSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  uiTheme: 'dark' | 'light';
  language: LanguageCode;
}

export interface PlayerProgress {
  id: string;
  playerName: string;
  avatarId: AvatarId;
  customPhotoDataUrl?: string | null;
  createdAt: number;
  coins: number;
  currentLevel: number;
  totalMoves: number;
  totalMistakes: number;
  totalPlaySeconds: number;
  bestTimeSeconds: number | null;
  boosters: Record<BoosterType, number>;
  levelRecords: Record<number, LevelProgressRecord>;
  modesWon: GameMode[];
  unlockedThemes: ThemeId[];
  equippedTheme: ThemeId;
  unlockedArrows: ArrowStyleId[];
  equippedArrow: ArrowStyleId;
  unlockedGlows: GlowStyleId[];
  equippedGlow: GlowStyleId;
  dailyHistory: Record<string, DailyChallengeRecord>;
  dailyStreak: number;
  lastDailyLoginDate: string | null;
  claimedAchievements: string[];
  settings: PlayerSettings;
}

export interface ProfilesStore {
  activeProfileId: string;
  profiles: PlayerProgress[];
}

export interface LevelCompleteResult {
  levelNumber: number;
  mode: GameMode;
  isDaily: boolean;
  stars: number;
  coinsEarned: number;
  baseCoins: number;
  perfectBonus: number;
  speedBonus: number;
  timeSeconds: number;
  movesUsed: number;
  mistakes: number;
  score: number;
  isNewBest: boolean;
}
