import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Lock, Play, Star } from 'lucide-react';
import { audioEngine } from '../engine/audio';
import { t } from '../engine/i18n';
import { getCategoryForLevel, getLevelConfig } from '../engine/mazeGenerator';
import { DifficultyCategory, GameMode, PlayerProgress } from '../engine/types';

interface LevelSelectScreenProps {
  progress: PlayerProgress;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStartLevel: (levelNumber: number, mode: GameMode) => void;
  onBack: () => void;
}

const CATEGORIES: { key: DifficultyCategory | 'Infinite'; label: string; range: [number, number] }[] = [
  { key: 'Beginner', label: 'Beginner · 1–10', range: [1, 10] },
  { key: 'Easy', label: 'Easy · 11–20', range: [11, 20] },
  { key: 'Medium', label: 'Medium · 21–30', range: [21, 30] },
  { key: 'Hard', label: 'Hard · 31–40', range: [31, 40] },
  { key: 'Extreme', label: 'Extreme · 41–50', range: [41, 50] },
  { key: 'Infinite', label: 'Sectors · 51–1000', range: [51, 100] },
];

const MODES: { id: GameMode; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'time_attack', label: 'Time Attack' },
  { id: 'no_mistake', label: 'No Mistake' },
  { id: 'dark_mode', label: 'Dark Mode' },
  { id: 'mirror_maze', label: 'Mirror Maze' },
  { id: 'boss_challenge', label: 'Boss' },
];

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  progress,
  selectedMode,
  onSelectMode,
  onStartLevel,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<DifficultyCategory | 'Infinite'>('Beginner');
  const [sectorPage, setSectorPage] = useState(0); // 0 => 51-100, up to page 18 => 951-1000

  const lang = progress.settings.language;

  const levelsToShow = useMemo(() => {
    if (activeTab === 'Infinite') {
      const start = 51 + sectorPage * 50;
      return Array.from({ length: 50 }, (_, i) => start + i);
    }
    const cat = CATEGORIES.find((c) => c.key === activeTab)!;
    return Array.from(
      { length: cat.range[1] - cat.range[0] + 1 },
      (_, i) => cat.range[0] + i
    );
  }, [activeTab, sectorPage]);

  const totalStars = Object.values(progress.levelRecords).reduce((s, r) => s + r.stars, 0);
  const completedCount = Object.values(progress.levelRecords).filter((r) => r.completed).length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#060913] text-slate-900 dark:text-slate-100 px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                audioEngine.playClick();
                onBack();
              }}
              className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:border-cyan-400/50 transition-colors"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold">{t(lang, 'levels')}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {completedCount}/50 Core Solved · {totalStars} Stars Earned
              </p>
            </div>
          </div>
        </header>

        {/* Mode Selector */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Active Mode
          </p>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    audioEngine.playClick();
                    onSelectMode(m.id);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          {CATEGORIES.map((cat) => {
            const active = activeTab === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => {
                  audioEngine.playClick();
                  setActiveTab(cat.key);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Infinite Sector Pagination */}
        {activeTab === 'Infinite' && (
          <div className="flex items-center justify-between gap-4 mb-5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Scalable Engine · Sectors {51 + sectorPage * 50}–{100 + sectorPage * 50} (1,000+ supported)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={sectorPage === 0}
                onClick={() => setSectorPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                Prev 50
              </button>
              <button
                disabled={sectorPage >= 18}
                onClick={() => setSectorPage((p) => Math.min(18, p + 1))}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                Next 50
              </button>
            </div>
          </div>
        )}

        {/* Level Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {levelsToShow.map((lvl) => {
            const rec = progress.levelRecords[lvl];
            const isUnlocked = lvl <= progress.currentLevel || lvl % 10 === 1;
            const cfg = getLevelConfig(lvl, selectedMode);
            const cat = getCategoryForLevel(lvl);

            return (
              <button
                key={lvl}
                disabled={!isUnlocked}
                onClick={() => {
                  audioEngine.playClick();
                  onStartLevel(lvl, selectedMode);
                }}
                className={`group relative p-4 rounded-2xl border text-left transition-all ${
                  isUnlocked
                    ? 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-cyan-400/70 hover:-translate-y-0.5'
                    : 'bg-slate-200/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/50 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-tabular text-lg font-bold">
                    {String(lvl).padStart(2, '0')}
                  </span>
                  {!isUnlocked ? (
                    <Lock className="w-4 h-4 text-slate-400" />
                  ) : rec?.completed ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Play className="w-4 h-4 text-cyan-500 opacity-75 group-hover:opacity-100" />
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                  {cat} · {cfg.rows}×{cfg.cols}
                </p>

                {/* Stars */}
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        (rec?.stars ?? 0) >= s
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  ))}
                  {rec?.bestTimeSeconds !== null && rec?.bestTimeSeconds !== undefined && (
                    <span className="ml-auto text-[11px] font-mono-tabular text-slate-400">
                      {rec.bestTimeSeconds}s
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
