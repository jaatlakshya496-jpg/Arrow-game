import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  Clock,
  Compass,
  Crown,
  EyeOff,
  Grid,
  Music,
  Play,
  Repeat,
  ShieldAlert,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../engine/audio';
import { THEMES } from '../engine/themes';
import { GameMode, PlayerProgress, ThemeId } from '../engine/types';
import { BrandLogo, PlayerAvatar } from './BrandLogo';

interface HomeScreenProps {
  progress: PlayerProgress;
  profileCount: number;
  onContinue: () => void;
  onPlayMode: (mode: GameMode) => void;
  onOpenLevels: () => void;
  onOpenProfiles: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectTheme: (id: ThemeId) => void;
}

const GAME_MODES: {
  id: GameMode;
  name: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'classic',
    name: 'Classic Maze',
    desc: 'Directional arrow labyrinths with rising complexity.',
    icon: <Compass className="w-5 h-5 text-cyan-400" />,
  },
  {
    id: 'time_attack',
    name: 'Time Attack',
    desc: 'Beat the countdown clock for bonus speed stars.',
    icon: <Clock className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'no_mistake',
    name: 'No Mistake',
    desc: 'One wrong directional move resets the attempt.',
    icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
  },
  {
    id: 'dark_mode',
    name: 'Dark Mode',
    desc: 'Illuminates only corridors near your trace head.',
    icon: <EyeOff className="w-5 h-5 text-indigo-400" />,
  },
  {
    id: 'mirror_maze',
    name: 'Mirror Maze',
    desc: 'Arrows point opposite — trace inverted directions.',
    icon: <Repeat className="w-5 h-5 text-fuchsia-400" />,
  },
  {
    id: 'boss_challenge',
    name: 'Boss Challenge',
    desc: 'Large multi-section circuits with relay gates.',
    icon: <Crown className="w-5 h-5 text-amber-300" />,
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  profileCount,
  onContinue,
  onPlayMode,
  onOpenLevels,
  onOpenProfiles,
  onToggleSound,
  onToggleMusic,
  onSelectTheme,
}) => {
  const [heroLoaded, setHeroLoaded] = useState(true);
  const activeTheme = THEMES[progress.equippedTheme];

  const completedCore = Object.values(progress.levelRecords).filter(
    (r) => r.completed && r.levelNumber <= 50
  ).length;
  const totalStars = Object.values(progress.levelRecords).reduce((s, r) => s + r.stars, 0);
  const progressPct = Math.min(100, Math.round((completedCore / 50) * 100));

  return (
    <div className="relative min-h-screen bg-[#060913] text-slate-100 overflow-x-hidden">
      {/* Atmospheric Futuristic Key-Art Backdrop */}
      <div className="absolute inset-x-0 top-0 h-[520px] overflow-hidden pointer-events-none">
        {heroLoaded && (
          <img
            src="/src/assets/images/neon_path_hero_bg_1796101519769.jpg"
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setHeroLoaded(false)}
            className="w-full h-full object-cover opacity-50 scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060913]/55 via-[#060913]/85 to-[#060913]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-7 flex flex-col gap-7">
        {/* Top Bar: Profile + Photo Button & Audio / Theme Quick Controls */}
        <header className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              audioEngine.playClick();
              onOpenProfiles();
            }}
            className="flex items-center gap-3 p-1.5 pr-4 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-cyan-400/60 transition-all min-w-0 group"
          >
            <div className="relative">
              <PlayerAvatar
                avatarId={progress.avatarId}
                customPhotoDataUrl={progress.customPhotoDataUrl}
                playerName={progress.playerName}
                size="sm"
              />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center">
                <Camera className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="text-left min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate max-w-[140px] sm:max-w-[200px] group-hover:text-cyan-300 transition-colors">
                {progress.playerName}
              </p>
              <p className="text-[11px] font-mono-tabular text-cyan-400">
                Lv.{progress.currentLevel} · {profileCount}{' '}
                {profileCount === 1 ? 'Profile' : 'Profiles'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                audioEngine.playClick();
                onToggleSound();
              }}
              className="w-11 h-11 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-cyan-400/50 flex items-center justify-center transition-colors"
              aria-label="Toggle sound effects"
              title="Sound Effects"
            >
              {progress.settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-cyan-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>

            <button
              onClick={() => {
                audioEngine.playClick();
                onToggleMusic();
              }}
              className="w-11 h-11 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-cyan-400/50 flex items-center justify-center transition-colors"
              aria-label="Toggle ambient music"
              title="Ambient Music"
            >
              <Music
                className={`w-4 h-4 ${
                  progress.settings.musicEnabled ? 'text-violet-400' : 'text-slate-500'
                }`}
              />
            </button>
          </div>
        </header>

        {/* Hero Section with Animated Interactive Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-1">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5"
          >
            <BrandLogo />
            <div className="space-y-2 max-w-xl">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-balance">
                Trace the glowing vector. Break the labyrinth.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Navigate directional neon conduits, unlock relay gates, and challenge 6 puzzle modes with your own player profile and photo.
              </p>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  audioEngine.playClick();
                  onContinue();
                }}
                className="min-h-[54px] px-7 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-110 text-slate-950 font-display font-bold text-base flex items-center gap-2.5 shadow-[0_10px_35px_rgba(34,211,238,0.32)] transition-all whitespace-nowrap shrink-0"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                <span>
                  {progress.currentLevel > 1
                    ? `Continue · Lv.${progress.currentLevel}`
                    : 'Play · Level 1'}
                </span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  audioEngine.playClick();
                  onOpenLevels();
                }}
                className="min-h-[54px] px-5 py-3.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700 hover:border-cyan-400/60 font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Grid className="w-4 h-4 text-cyan-400" />
                <span>All Levels</span>
              </motion.button>
            </div>

            {/* Theme Color Swatch Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="text-xs text-slate-400">Board Theme:</span>
              {Object.values(THEMES).map((th) => {
                const active = th.id === progress.equippedTheme;
                return (
                  <button
                    key={th.id}
                    onClick={() => {
                      audioEngine.playClick();
                      onSelectTheme(th.id);
                    }}
                    title={th.name}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                      active
                        ? 'border-cyan-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {th.name}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Animated Live Circuit Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col gap-4"
          >
            <div
              className="p-5 rounded-2xl backdrop-blur-md border"
              style={{
                backgroundColor: activeTheme.boardBg,
                borderColor: activeTheme.boardBorder,
              }}
            >
              {/* Animated SVG Neon Path Preview */}
              <svg viewBox="0 0 320 150" className="w-full h-36 mb-3" aria-hidden="true">
                <defs>
                  <linearGradient id="heroPreviewGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={activeTheme.pathPrimary} />
                    <stop offset="100%" stopColor={activeTheme.pathSecondary} />
                  </linearGradient>
                </defs>
                {/* Base grid corridors */}
                <path
                  d="M40 115 L120 115 L120 45 L205 45 L205 105 L280 105 L280 35"
                  fill="none"
                  stroke={activeTheme.corridorBase}
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M120 115 L205 115"
                  fill="none"
                  stroke={activeTheme.corridorBase}
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                {/* Animated flowing neon beam */}
                <path
                  d="M40 115 L120 115 L120 45 L205 45 L205 105 L280 105 L280 35"
                  fill="none"
                  stroke="url(#heroPreviewGrad)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="16 12"
                  className="animate-pulse-flow"
                />
                <circle cx="40" cy="115" r="10" fill={activeTheme.startColor}>
                  <animate attributeName="r" values="9;12;9" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle cx="280" cy="35" r="10" fill={activeTheme.endColor}>
                  <animate attributeName="r" values="9;12;9" dur="2s" begin="0.8s" repeatCount="indefinite" />
                </circle>
              </svg>

              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="text-slate-400">Progress · {progress.playerName}</span>
                <span className="font-mono-tabular text-cyan-400">
                  {completedCore}/50 · {progressPct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden mb-3">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  {totalStars} Stars
                </span>
                <span>
                  Best Time:{' '}
                  {progress.bestTimeSeconds !== null ? `${progress.bestTimeSeconds}s` : '—'}
                </span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 6 Animated Game Modes */}
        <section className="pb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg sm:text-xl font-bold">Game Modes</h2>
            <span className="text-xs text-slate-400">Tap any mode to play immediately</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {GAME_MODES.map((m, idx) => (
              <motion.button
                key={m.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  audioEngine.playClick();
                  onPlayMode(m.id);
                }}
                className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-400/60 text-left flex items-start gap-3.5 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                  {m.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base truncate">
                    {m.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{m.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
