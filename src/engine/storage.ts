import { AvatarId, PlayerProgress, ProfilesStore, ThemeId } from './types';

const STORAGE_KEY = 'neon_path_profiles_v2';
const LEGACY_KEY = 'neon_path_mind_breaker_v1';

export function createDefaultProgress(
  playerName = 'Player 1',
  avatarId: AvatarId = 'cyber_runner',
  customPhotoDataUrl: string | null = null,
  equippedTheme: ThemeId = 'cyber_neon'
): PlayerProgress {
  return {
    id: `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerName,
    avatarId,
    customPhotoDataUrl,
    createdAt: Date.now(),
    coins: 200,
    currentLevel: 1,
    totalMoves: 0,
    totalMistakes: 0,
    totalPlaySeconds: 0,
    bestTimeSeconds: null,
    boosters: {
      hint: 5,
      undo: 5,
      reveal: 3,
      freeze: 3,
    },
    levelRecords: {},
    modesWon: [],
    unlockedThemes: [
      'cyber_neon',
      'space_galaxy',
      'ice_world',
      'lava_world',
      'matrix_world',
      'golden_future',
    ],
    equippedTheme,
    unlockedArrows: ['chevron', 'pulse_vector', 'tri_prism', 'laser_dart'],
    equippedArrow: 'pulse_vector',
    unlockedGlows: ['electric_bloom', 'plasma_core', 'dual_helix'],
    equippedGlow: 'dual_helix',
    dailyHistory: {},
    dailyStreak: 0,
    lastDailyLoginDate: null,
    claimedAchievements: [],
    settings: {
      soundEnabled: true,
      musicEnabled: false,
      vibrationEnabled: true,
      uiTheme: 'dark',
      language: 'en',
    },
  };
}

function hydrateProfile(raw: Partial<PlayerProgress>): PlayerProgress {
  const defaults = createDefaultProgress();
  return {
    ...defaults,
    ...raw,
    id: raw.id ?? defaults.id,
    customPhotoDataUrl: raw.customPhotoDataUrl ?? null,
    boosters: {
      ...defaults.boosters,
      ...(raw.boosters ?? {}),
    },
    settings: {
      ...defaults.settings,
      ...(raw.settings ?? {}),
    },
    levelRecords: raw.levelRecords ?? {},
    dailyHistory: raw.dailyHistory ?? {},
    unlockedThemes: defaults.unlockedThemes,
    unlockedArrows: defaults.unlockedArrows,
    unlockedGlows: defaults.unlockedGlows,
    modesWon: raw.modesWon ?? [],
    claimedAchievements: raw.claimedAchievements ?? [],
  };
}

export function loadProfilesStore(): ProfilesStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProfilesStore>;
      if (parsed.profiles && parsed.profiles.length > 0) {
        const profiles = parsed.profiles.map(hydrateProfile);
        const activeValid = profiles.some((p) => p.id === parsed.activeProfileId);
        return {
          activeProfileId: activeValid ? parsed.activeProfileId! : profiles[0].id,
          profiles,
        };
      }
    }

    // Migrate legacy single-profile save if present
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = hydrateProfile(JSON.parse(legacyRaw) as Partial<PlayerProgress>);
      const store: ProfilesStore = {
        activeProfileId: legacy.id,
        profiles: [legacy],
      };
      saveProfilesStore(store);
      return store;
    }
  } catch {
    // Ignore storage read errors
  }

  const initial = createDefaultProgress();
  const store: ProfilesStore = { activeProfileId: initial.id, profiles: [initial] };
  saveProfilesStore(store);
  return store;
}

export function saveProfilesStore(store: ProfilesStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota limits
  }
}

export function resetProfileProgress(profile: PlayerProgress): PlayerProgress {
  return createDefaultProgress(
    profile.playerName,
    profile.avatarId,
    profile.customPhotoDataUrl ?? null,
    profile.equippedTheme
  );
}

/**
 * Crops and compresses an uploaded image file to a crisp 220x220 JPEG data URL
 * so custom profile photos persist cleanly in localStorage.
 */
export function compressProfilePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
