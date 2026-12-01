import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Eye,
  Home,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Star,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../engine/audio';
import {
  computeNextHintMove,
  getCollectedWaypointsCount,
  validatePlayerStep,
} from '../engine/directionalLogic';
import { calculateLevelReward } from '../engine/scoring';
import { THEMES } from '../engine/themes';
import {
  BoosterType,
  GridCoord,
  LevelCompleteResult,
  MazePuzzle,
  PlayerProgress,
} from '../engine/types';
import { PlayerAvatar } from './BrandLogo';
import { MazeBoard } from './MazeBoard';
import { ParticleBurstHandle } from './ParticleCanvas';

interface GamePlayScreenProps {
  puzzle: MazePuzzle;
  progress: PlayerProgress;
  onUseBooster: (type: BoosterType) => boolean;
  onCompleteLevel: (result: LevelCompleteResult) => void;
  onToggleSound: () => void;
  onNextLevel: () => void;
  onReplaySame: () => void;
  onExitHome: () => void;
}

type PlayStatus = 'PLAYING' | 'PAUSED' | 'WON' | 'LOST_TIME' | 'LOST_MISTAKE';

const MODE_LABELS: Record<string, string> = {
  classic: 'Classic Maze',
  time_attack: 'Time Attack',
  no_mistake: 'No Mistake',
  dark_mode: 'Dark Mode',
  mirror_maze: 'Mirror Maze',
  boss_challenge: 'Boss Challenge',
};

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  puzzle,
  progress,
  onUseBooster,
  onCompleteLevel,
  onToggleSound,
  onNextLevel,
  onReplaySame,
  onExitHome,
}) => {
  const [tracedPath, setTracedPath] = useState<GridCoord[]>([puzzle.start]);
  const [movesUsed, setMovesUsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [freezeSecondsLeft, setFreezeSecondsLeft] = useState(0);
  const [status, setStatus] = useState<PlayStatus>('PLAYING');
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [hintCell, setHintCell] = useState<GridCoord | null>(null);
  const [revealActive, setRevealActive] = useState(false);
  const [errorFlashCell, setErrorFlashCell] = useState<GridCoord | null>(null);
  const [boardShakeTick, setBoardShakeTick] = useState(0);
  const [victoryResult, setVictoryResult] = useState<LevelCompleteResult | null>(null);

  const particleRef = useRef<ParticleBurstHandle | null>(null);
  const warningTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);

  const theme = THEMES[progress.equippedTheme];

  useEffect(() => {
    setTracedPath([puzzle.start]);
    setMovesUsed(0);
    setMistakes(0);
    setElapsedSeconds(0);
    setFreezeSecondsLeft(0);
    setStatus('PLAYING');
    setWarningMsg(null);
    setHintCell(null);
    setRevealActive(false);
    setErrorFlashCell(null);
    setBoardShakeTick(0);
    setVictoryResult(null);
  }, [puzzle]);

  useEffect(() => {
    if (status !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setFreezeSecondsLeft((f) => {
        if (f > 0) return f - 1;
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          if (puzzle.timeLimitSeconds !== null && next >= puzzle.timeLimitSeconds) {
            audioEngine.playWrongMove();
            setStatus('LOST_TIME');
          }
          return next;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [puzzle.timeLimitSeconds, status]);

  useEffect(() => {
    return () => {
      if (warningTimerRef.current) window.clearTimeout(warningTimerRef.current);
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  const showWarning = useCallback((msg: string, cell?: GridCoord) => {
    setWarningMsg(msg);
    if (cell) setErrorFlashCell(cell);
    setBoardShakeTick((n) => n + 1);
    if (warningTimerRef.current) window.clearTimeout(warningTimerRef.current);
    warningTimerRef.current = window.setTimeout(() => {
      setWarningMsg(null);
      setErrorFlashCell(null);
    }, 1400);
  }, []);

  const emitCellParticle = useCallback(
    (cell: GridCoord, color: string, count = 12) => {
      const nx = puzzle.cols > 1 ? (cell.col + 0.5) / puzzle.cols : 0.5;
      const ny = puzzle.rows > 1 ? (cell.row + 0.5) / puzzle.rows : 0.5;
      particleRef.current?.emitBurst(nx, ny, color, count);
    },
    [puzzle.cols, puzzle.rows]
  );

  const handleAttemptStep = useCallback(
    (targetCell: GridCoord) => {
      if (status !== 'PLAYING') return;

      const check = validatePlayerStep(puzzle, tracedPath, targetCell);

      if (check.valid) {
        setWarningMsg(null);
        setErrorFlashCell(null);
        setHintCell(null);

        if (check.action === 'BACKTRACK') {
          audioEngine.playBacktrack();
          setTracedPath((prev) => prev.slice(0, -1));
          return;
        }

        const nextPath = [...tracedPath, targetCell];
        const nextMoves = movesUsed + 1;
        setTracedPath(nextPath);
        setMovesUsed(nextMoves);

        if (check.reachedWaypointIndex) {
          audioEngine.playWaypoint();
          emitCellParticle(targetCell, theme.waypointColor, 20);
        } else {
          audioEngine.playTraceStep(nextPath.length);
          emitCellParticle(targetCell, theme.pathPrimary, 12);
        }

        if (check.action === 'WIN') {
          audioEngine.playVictory();
          particleRef.current?.emitVictory(theme.pathPrimary, theme.pathSecondary);

          const prevRec = progress.levelRecords[puzzle.levelNumber];
          const isFirstClear = !(prevRec?.completed);
          const result = calculateLevelReward(
            puzzle,
            Math.max(1, elapsedSeconds),
            nextMoves,
            mistakes,
            false,
            isFirstClear,
            prevRec?.bestScore ?? 0
          );
          setVictoryResult(result);
          setStatus('WON');
          onCompleteLevel(result);
        }
      } else {
        if (check.action === 'NOT_ADJACENT') return;

        audioEngine.playWrongMove();
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        emitCellParticle(targetCell, '#EF4444', 18);

        if (puzzle.mode === 'no_mistake') {
          setWarningMsg(check.reason ?? 'Mistake detected — circuit overloaded.');
          setErrorFlashCell(targetCell);
          setBoardShakeTick((n) => n + 1);
          setStatus('LOST_MISTAKE');
          return;
        }

        showWarning(check.reason ?? 'Invalid move — follow directional arrows.', targetCell);
      }
    },
    [
      elapsedSeconds,
      emitCellParticle,
      mistakes,
      movesUsed,
      onCompleteLevel,
      progress.levelRecords,
      puzzle,
      showWarning,
      status,
      theme.pathPrimary,
      theme.pathSecondary,
      theme.waypointColor,
      tracedPath,
    ]
  );

  const handleRestartAttempt = () => {
    audioEngine.playClick();
    setTracedPath([puzzle.start]);
    setMovesUsed(0);
    setMistakes(0);
    setElapsedSeconds(0);
    setFreezeSecondsLeft(0);
    setWarningMsg(null);
    setHintCell(null);
    setRevealActive(false);
    setErrorFlashCell(null);
    setStatus('PLAYING');
    onReplaySame();
  };

  const triggerHint = () => {
    if (status !== 'PLAYING') return;
    if (!onUseBooster('hint')) {
      showWarning('No Hint charges remaining.');
      return;
    }
    audioEngine.playBooster();
    const suggestion = computeNextHintMove(puzzle, tracedPath);
    setHintCell(suggestion.cell);
    emitCellParticle(suggestion.cell, '#FACC15', 14);
    if (suggestion.type === 'BACKTRACK') {
      showWarning('Dead end ahead — backtrack to the highlighted node.');
    }
  };

  const triggerUndo = () => {
    if (status !== 'PLAYING' || tracedPath.length <= 1) return;
    if (!onUseBooster('undo')) {
      showWarning('No Undo charges remaining.');
      return;
    }
    audioEngine.playBacktrack();
    setTracedPath((prev) => prev.slice(0, -1));
    setHintCell(null);
  };

  const triggerReveal = () => {
    if (status !== 'PLAYING') return;
    if (!onUseBooster('reveal')) {
      showWarning('No Reveal charges remaining.');
      return;
    }
    audioEngine.playBooster();
    setRevealActive(true);
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    revealTimerRef.current = window.setTimeout(() => {
      setRevealActive(false);
    }, 3500);
  };

  const triggerFreeze = () => {
    if (status !== 'PLAYING') return;
    if (!onUseBooster('freeze')) {
      showWarning('No Freeze charges remaining.');
      return;
    }
    audioEngine.playBooster();
    setFreezeSecondsLeft((prev) => prev + 10);
  };

  const remainingTime =
    puzzle.timeLimitSeconds !== null
      ? Math.max(0, puzzle.timeLimitSeconds - elapsedSeconds)
      : elapsedSeconds;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const collectedWps = getCollectedWaypointsCount(tracedPath, puzzle.waypoints);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen flex flex-col justify-between bg-[#060913] text-slate-100 px-3 sm:px-6 py-3 sm:py-5"
    >
      {/* Top HUD */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => {
              audioEngine.playClick();
              setStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
            }}
            className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center hover:border-cyan-400/50 transition-colors shrink-0"
            aria-label="Pause game"
          >
            <Pause className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-base sm:text-lg leading-tight truncate">
              {puzzle.title}
            </h1>
            <p className="text-xs text-slate-400 truncate">
              {MODE_LABELS[puzzle.mode]} · {puzzle.category} · {puzzle.rows}×{puzzle.cols}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`flex items-center gap-1.5 font-mono-tabular text-sm sm:text-base font-bold ${
              freezeSecondsLeft > 0
                ? 'text-sky-400'
                : puzzle.timeLimitSeconds !== null && remainingTime <= 8
                  ? 'text-rose-500'
                  : ''
            }`}
          >
            {freezeSecondsLeft > 0 ? (
              <Snowflake className="w-4 h-4 text-sky-400" />
            ) : (
              <Clock className="w-4 h-4 text-cyan-400" />
            )}
            <span>
              {formatTime(remainingTime)}
              {freezeSecondsLeft > 0 ? ` (+${freezeSecondsLeft}s)` : ''}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-800">
            <PlayerAvatar
              avatarId={progress.avatarId}
              customPhotoDataUrl={progress.customPhotoDataUrl}
              playerName={progress.playerName}
              size="sm"
            />
          </div>

          <button
            onClick={onToggleSound}
            className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center hover:border-cyan-400/50 transition-colors"
            aria-label="Toggle sound"
          >
            {progress.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          <button
            onClick={handleRestartAttempt}
            className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center hover:border-cyan-400/50 transition-colors"
            aria-label="Restart level"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mode Hint & Warning Bar */}
      <div className="w-full max-w-4xl mx-auto mt-2 mb-2 flex flex-wrap items-center justify-between gap-2 min-h-[28px]">
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono-tabular">
          <span>Moves: {movesUsed}</span>
          <span>·</span>
          <span className={mistakes > 0 ? 'text-rose-400 font-semibold' : ''}>
            Mistakes: {mistakes}
            {puzzle.mode === 'no_mistake' ? '/1' : ''}
          </span>
          {puzzle.waypoints.length > 0 && (
            <>
              <span>·</span>
              <span className="text-amber-400 font-semibold">
                Gates: {collectedWps}/{puzzle.waypoints.length}
              </span>
            </>
          )}
        </div>

        {warningMsg ? (
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            role="alert"
            className="flex items-center gap-1.5 text-xs font-semibold text-rose-400"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{warningMsg}</span>
          </motion.div>
        ) : (
          <p className="text-xs text-slate-400">
            {puzzle.mode === 'mirror_maze'
              ? 'Mirrored: trace opposite to arrow direction'
              : puzzle.mode === 'dark_mode'
                ? 'Dark Mode: illuminate nearby arrows as you trace'
                : 'Drag from green beacon to the purple core'}
          </p>
        )}
      </div>

      {/* Main Playfield */}
      <main className="flex-1 flex items-center justify-center w-full max-w-4xl mx-auto py-1">
        <MazeBoard
          puzzle={puzzle}
          tracedPath={tracedPath}
          theme={theme}
          arrowStyle={progress.equippedArrow}
          glowStyle={progress.equippedGlow}
          hintCell={hintCell}
          revealActive={revealActive}
          errorFlashCell={errorFlashCell}
          boardShakeTick={boardShakeTick}
          disabled={status !== 'PLAYING'}
          onAttemptStep={handleAttemptStep}
          particleRef={particleRef}
        />
      </main>

      {/* Bottom Booster Dock */}
      <footer className="w-full max-w-xl mx-auto pt-2 pb-1">
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={triggerHint}
            disabled={status !== 'PLAYING'}
            className="min-h-[48px] px-2 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/60 disabled:opacity-45 flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors"
          >
            <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold">Hint</span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              ({progress.boosters.hint})
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={triggerUndo}
            disabled={status !== 'PLAYING' || tracedPath.length <= 1}
            className="min-h-[48px] px-2 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-400/60 disabled:opacity-45 flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors"
          >
            <Undo2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-xs font-semibold">Undo</span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              ({progress.boosters.undo})
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={triggerReveal}
            disabled={status !== 'PLAYING'}
            className="min-h-[48px] px-2 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-violet-400/60 disabled:opacity-45 flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-violet-400 shrink-0" />
            <span className="text-xs font-semibold">Reveal</span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              ({progress.boosters.reveal})
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={triggerFreeze}
            disabled={status !== 'PLAYING'}
            className="min-h-[48px] px-2 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-400/60 disabled:opacity-45 flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors"
          >
            <Snowflake className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-xs font-semibold">Freeze</span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              ({progress.boosters.freeze})
            </span>
          </motion.button>
        </div>
      </footer>

      {/* PAUSE MODAL */}
      <AnimatePresence>
        {status === 'PAUSED' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl"
            >
              <h2 className="font-display text-xl font-bold text-center mb-1">Game Paused</h2>
              <p className="text-xs text-slate-400 text-center mb-6">
                {puzzle.title} · {MODE_LABELS[puzzle.mode]}
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    audioEngine.playClick();
                    setStatus('PLAYING');
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume</span>
                </button>
                <button
                  onClick={handleRestartAttempt}
                  className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay</span>
                </button>
                <button
                  onClick={() => {
                    audioEngine.playClick();
                    onExitHome();
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-slate-700 hover:border-slate-500 font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GAME OVER MODAL */}
      <AnimatePresence>
        {(status === 'LOST_TIME' || status === 'LOST_MISTAKE') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl bg-slate-900 border border-rose-500/40 p-6 shadow-2xl text-center"
            >
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl font-bold mb-1">
                {status === 'LOST_TIME' ? 'Time Expired' : 'Circuit Overloaded'}
              </h2>
              <p className="text-sm text-slate-400 mb-6">
                {status === 'LOST_TIME'
                  ? 'The countdown reached zero before the core was linked.'
                  : 'In No Mistake mode, one wrong directional step resets the run.'}
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleRestartAttempt}
                  className="w-full py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry</span>
                </button>
                <button
                  onClick={() => {
                    audioEngine.playClick();
                    onExitHome();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VICTORY MODAL */}
      <AnimatePresence>
        {status === 'WON' && victoryResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.88, y: 18, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-2xl bg-slate-900 border border-cyan-400/35 p-6 shadow-[0_0_60px_rgba(34,211,238,0.22)]"
            >
              <div className="text-center mb-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400 mb-1">
                  {puzzle.title}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                  Circuit Solved!
                </h2>

                <div className="flex items-center justify-center gap-3 my-5">
                  {[1, 2, 3].map((idx) => {
                    const earned = idx <= victoryResult.stars;
                    return (
                      <motion.div
                        key={idx}
                        initial={{ scale: 0.3, rotate: -25, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{ delay: idx * 0.14, type: 'spring', stiffness: 320, damping: 18 }}
                        className={`p-2 rounded-xl ${
                          earned
                            ? 'text-amber-400 drop-shadow-[0_0_14px_rgba(251,191,36,0.6)]'
                            : 'text-slate-700'
                        }`}
                      >
                        <Star className={`w-10 h-10 ${earned ? 'fill-amber-400' : ''}`} />
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mb-6 text-center">
                <div className="p-3 rounded-xl bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">Time</p>
                  <p className="font-mono-tabular text-base font-bold mt-0.5">
                    {formatTime(victoryResult.timeSeconds)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">Moves</p>
                  <p className="font-mono-tabular text-base font-bold mt-0.5">
                    {victoryResult.movesUsed}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">Score</p>
                  <p className="font-mono-tabular text-base font-bold text-cyan-400 mt-0.5">
                    {victoryResult.score}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    audioEngine.playLevelUnlock();
                    onNextLevel();
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-110 text-slate-950 font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <span>Next Level</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={handleRestartAttempt}
                    className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Replay</span>
                  </button>
                  <button
                    onClick={() => {
                      audioEngine.playClick();
                      onExitHome();
                    }}
                    className="py-3 px-4 rounded-xl border border-slate-700 hover:border-slate-500 font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Home className="w-4 h-4" />
                    <span>Home</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
