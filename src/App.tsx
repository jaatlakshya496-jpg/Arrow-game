import { useCallback, useEffect, useState } from 'react';
import { GamePlayScreen } from './components/GamePlayScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { ProfileModal } from './components/ProfileModal';
import { audioEngine } from './engine/audio';
import { generateMazeLevel } from './engine/mazeGenerator';
import {
  createDefaultProgress,
  loadProfilesStore,
  saveProfilesStore,
} from './engine/storage';
import {
  AvatarId,
  BoosterType,
  GameMode,
  GameScreen,
  LevelCompleteResult,
  MazePuzzle,
  PlayerProgress,
  ProfilesStore,
  ThemeId,
} from './engine/types';

export default function App() {
  const [store, setStore] = useState<ProfilesStore>(() => loadProfilesStore());
  const [screen, setScreen] = useState<GameScreen>('HOME');
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic');
  const [activePuzzle, setActivePuzzle] = useState<MazePuzzle | null>(null);
  const [profilesOpen, setProfilesOpen] = useState(false);

  const activeProfile: PlayerProgress =
    store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0];

  const updateActiveProfile = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setStore((prevStore) => {
        const nextProfiles = prevStore.profiles.map((p) =>
          p.id === prevStore.activeProfileId ? updater(p) : p
        );
        return { ...prevStore, profiles: nextProfiles };
      });
    },
    []
  );

  // Persist multi-profile store and sync audio + dark theme
  useEffect(() => {
    saveProfilesStore(store);
    audioEngine.syncSettings(
      activeProfile.settings.soundEnabled,
      activeProfile.settings.musicEnabled,
      activeProfile.settings.vibrationEnabled
    );
    document.documentElement.classList.add('dark');
  }, [store, activeProfile.settings]);

  const startLevel = useCallback((levelNumber: number, mode: GameMode) => {
    const puzzle = generateMazeLevel(levelNumber, mode);
    setSelectedMode(mode);
    setActivePuzzle(puzzle);
    setScreen('PLAYING');
  }, []);

  const startModeQuickPlay = useCallback(
    (mode: GameMode) => {
      const targetLevel =
        mode === 'boss_challenge'
          ? Math.max(10, activeProfile.currentLevel)
          : activeProfile.currentLevel;
      startLevel(targetLevel, mode);
    },
    [activeProfile.currentLevel, startLevel]
  );

  const handleUseBooster = useCallback(
    (type: BoosterType): boolean => {
      let consumed = false;
      updateActiveProfile((prev) => {
        if (prev.boosters[type] <= 0) return prev;
        consumed = true;
        return {
          ...prev,
          boosters: {
            ...prev.boosters,
            [type]: prev.boosters[type] - 1,
          },
        };
      });
      return consumed;
    },
    [updateActiveProfile]
  );

  const handleCompleteLevel = useCallback(
    (result: LevelCompleteResult) => {
      updateActiveProfile((prev) => {
        const nextModesWon = prev.modesWon.includes(result.mode)
          ? prev.modesWon
          : [...prev.modesWon, result.mode];

        const nextBestTime =
          prev.bestTimeSeconds === null
            ? result.timeSeconds
            : Math.min(prev.bestTimeSeconds, result.timeSeconds);

        const prevRec = prev.levelRecords[result.levelNumber];
        const nextLevel =
          result.levelNumber >= prev.currentLevel
            ? result.levelNumber + 1
            : prev.currentLevel;

        // Grant +1 hint/undo recharge on 3-star perfect clears so gameplay stays rewarding
        const bonusBoosters =
          result.stars === 3
            ? {
                ...prev.boosters,
                hint: Math.min(9, prev.boosters.hint + 1),
                undo: Math.min(9, prev.boosters.undo + 1),
              }
            : prev.boosters;

        return {
          ...prev,
          coins: prev.coins + result.coinsEarned,
          currentLevel: nextLevel,
          totalMoves: prev.totalMoves + result.movesUsed,
          totalMistakes: prev.totalMistakes + result.mistakes,
          totalPlaySeconds: prev.totalPlaySeconds + result.timeSeconds,
          bestTimeSeconds: nextBestTime,
          modesWon: nextModesWon,
          boosters: bonusBoosters,
          levelRecords: {
            ...prev.levelRecords,
            [result.levelNumber]: {
              levelNumber: result.levelNumber,
              completed: true,
              stars: Math.max(prevRec?.stars ?? 0, result.stars),
              bestTimeSeconds:
                prevRec?.bestTimeSeconds !== null && prevRec?.bestTimeSeconds !== undefined
                  ? Math.min(prevRec.bestTimeSeconds, result.timeSeconds)
                  : result.timeSeconds,
              bestMoves:
                prevRec?.bestMoves !== null && prevRec?.bestMoves !== undefined
                  ? Math.min(prevRec.bestMoves, result.movesUsed)
                  : result.movesUsed,
              bestScore: Math.max(prevRec?.bestScore ?? 0, result.score),
            },
          },
        };
      });
    },
    [updateActiveProfile]
  );

  const handleToggleSound = useCallback(() => {
    updateActiveProfile((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  }, [updateActiveProfile]);

  const handleToggleMusic = useCallback(() => {
    updateActiveProfile((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        musicEnabled: !prev.settings.musicEnabled,
      },
    }));
  }, [updateActiveProfile]);

  const handleSelectTheme = useCallback(
    (id: ThemeId) => {
      updateActiveProfile((prev) => ({
        ...prev,
        equippedTheme: id,
      }));
    },
    [updateActiveProfile]
  );

  const handleNextLevel = useCallback(() => {
    if (!activePuzzle) return;
    startLevel(activePuzzle.levelNumber + 1, activePuzzle.mode);
  }, [activePuzzle, startLevel]);

  const handleReplaySame = useCallback(() => {
    if (!activePuzzle) return;
    setActivePuzzle(generateMazeLevel(activePuzzle.levelNumber, activePuzzle.mode));
  }, [activePuzzle]);

  const handleCreateProfile = useCallback(
    (name: string, avatarId: AvatarId, customPhotoDataUrl: string | null) => {
      const created = createDefaultProgress(name, avatarId, customPhotoDataUrl);
      setStore((prev) => ({
        activeProfileId: created.id,
        profiles: [...prev.profiles, created],
      }));
    },
    []
  );

  const handleSwitchProfile = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      activeProfileId: id,
    }));
  }, []);

  const handleDeleteProfile = useCallback((id: string) => {
    setStore((prev) => {
      if (prev.profiles.length <= 1) return prev;
      const filtered = prev.profiles.filter((p) => p.id !== id);
      const nextActive =
        prev.activeProfileId === id ? filtered[0].id : prev.activeProfileId;
      return {
        activeProfileId: nextActive,
        profiles: filtered,
      };
    });
  }, []);

  return (
    <>
      {screen === 'PLAYING' && activePuzzle ? (
        <GamePlayScreen
          puzzle={activePuzzle}
          progress={activeProfile}
          onUseBooster={handleUseBooster}
          onCompleteLevel={handleCompleteLevel}
          onToggleSound={handleToggleSound}
          onNextLevel={handleNextLevel}
          onReplaySame={handleReplaySame}
          onExitHome={() => setScreen('HOME')}
        />
      ) : screen === 'LEVEL_SELECT' ? (
        <LevelSelectScreen
          progress={activeProfile}
          selectedMode={selectedMode}
          onSelectMode={setSelectedMode}
          onStartLevel={startLevel}
          onBack={() => setScreen('HOME')}
        />
      ) : (
        <HomeScreen
          progress={activeProfile}
          profileCount={store.profiles.length}
          onContinue={() => startLevel(activeProfile.currentLevel, 'classic')}
          onPlayMode={startModeQuickPlay}
          onOpenLevels={() => setScreen('LEVEL_SELECT')}
          onOpenProfiles={() => setProfilesOpen(true)}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onSelectTheme={handleSelectTheme}
        />
      )}

      <ProfileModal
        open={profilesOpen}
        profiles={store.profiles}
        activeProfile={activeProfile}
        onClose={() => setProfilesOpen(false)}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        onUpdateActiveProfile={(patch) =>
          updateActiveProfile((prev) => ({ ...prev, ...patch }))
        }
        onDeleteProfile={handleDeleteProfile}
      />
    </>
  );
}
