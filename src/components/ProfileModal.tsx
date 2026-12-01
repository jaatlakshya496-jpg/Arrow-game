import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Edit3,
  Plus,
  Star,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { audioEngine } from '../engine/audio';
import { compressProfilePhoto } from '../engine/storage';
import { AVATARS } from '../engine/themes';
import { AvatarId, PlayerProgress } from '../engine/types';
import { PlayerAvatar } from './BrandLogo';

interface ProfileModalProps {
  open: boolean;
  profiles: PlayerProgress[];
  activeProfile: PlayerProgress;
  onClose: () => void;
  onSwitchProfile: (id: string) => void;
  onCreateProfile: (
    name: string,
    avatarId: AvatarId,
    customPhotoDataUrl: string | null
  ) => void;
  onUpdateActiveProfile: (patch: {
    playerName?: string;
    avatarId?: AvatarId;
    customPhotoDataUrl?: string | null;
  }) => void;
  onDeleteProfile: (id: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  profiles,
  activeProfile,
  onClose,
  onSwitchProfile,
  onCreateProfile,
  onUpdateActiveProfile,
  onDeleteProfile,
}) => {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AvatarId>('cyber_runner');
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(activeProfile.playerName);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const editPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const createPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'edit' | 'create'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await compressProfilePhoto(file);
      audioEngine.playBooster();
      if (mode === 'edit') {
        onUpdateActiveProfile({ customPhotoDataUrl: dataUrl });
      } else {
        setNewPhoto(dataUrl);
      }
    } catch {
      setPhotoError('Please choose a valid image file (JPG, PNG, WebP).');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim().slice(0, 20) || `Player ${profiles.length + 1}`;
    audioEngine.playLevelUnlock();
    onCreateProfile(clean, newAvatar, newPhoto);
    setNewName('');
    setNewPhoto(null);
    setCreating(false);
  };

  const handleSaveName = () => {
    const clean = nameDraft.trim().slice(0, 20);
    if (clean) onUpdateActiveProfile({ playerName: clean });
    setEditingName(false);
  };

  const totalStars = Object.values(activeProfile.levelRecords).reduce(
    (s, r) => s + r.stars,
    0
  );
  const completedCount = Object.values(activeProfile.levelRecords).filter(
    (r) => r.completed
  ).length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 p-5 sm:p-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-xl font-bold">Player Profiles</h2>
                <p className="text-xs text-slate-400">
                  Create your own profile, upload your photo, or switch players
                </p>
              </div>
              <button
                onClick={() => {
                  audioEngine.playClick();
                  onClose();
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
                aria-label="Close profiles"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {photoError && (
              <p className="text-xs text-rose-400 mb-3 font-medium">{photoError}</p>
            )}

            {/* Active Profile Card with Photo Upload */}
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-500/30 mb-5">
              <div className="flex items-center gap-4">
                <div className="relative group shrink-0">
                  <PlayerAvatar
                    avatarId={activeProfile.avatarId}
                    customPhotoDataUrl={activeProfile.customPhotoDataUrl}
                    playerName={activeProfile.playerName}
                    size="lg"
                  />
                  <button
                    type="button"
                    onClick={() => editPhotoInputRef.current?.click()}
                    className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                    title="Upload profile picture"
                    aria-label="Upload profile picture"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={editPhotoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e, 'edit')}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  {editingName ? (
                    <div className="flex items-center gap-2 mb-1">
                      <input
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                        className="w-full px-2.5 py-1 rounded-lg bg-slate-800 border border-cyan-400 text-sm font-bold outline-none"
                        maxLength={20}
                        autoFocus
                      />
                      <button
                        onClick={handleSaveName}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold shrink-0"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold truncate">
                        {activeProfile.playerName}
                      </h3>
                      <button
                        onClick={() => {
                          setNameDraft(activeProfile.playerName);
                          setEditingName(true);
                        }}
                        className="p-1 text-slate-400 hover:text-cyan-400"
                        aria-label="Rename player"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-tabular mt-1">
                    <span className="text-cyan-400 font-semibold">
                      Lv.{activeProfile.currentLevel}
                    </span>
                    <span className="flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                      {completedCount} solved
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {totalStars}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => editPhotoInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </button>
                    {activeProfile.customPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActiveProfile({ customPhotoDataUrl: null })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                      >
                        Use Avatar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Preset Avatar Picker when not using custom photo */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto">
                <span className="text-[11px] text-slate-400 shrink-0">Avatars:</span>
                {AVATARS.map((av) => {
                  const selected =
                    !activeProfile.customPhotoDataUrl &&
                    activeProfile.avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playClick();
                        onUpdateActiveProfile({
                          avatarId: av.id,
                          customPhotoDataUrl: null,
                        });
                      }}
                      className={`p-0.5 rounded-xl border-2 transition-all shrink-0 ${
                        selected
                          ? 'border-cyan-400 scale-105'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                      title={av.name}
                    >
                      <PlayerAvatar avatarId={av.id} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Switch Player List */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-slate-400">
                  All Profiles ({profiles.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setCreating((v) => !v);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>New Profile</span>
                </button>
              </div>

              <div className="space-y-2">
                {profiles.map((p) => {
                  const isActive = p.id === activeProfile.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-cyan-500/10 border-cyan-400/50'
                          : 'bg-slate-800/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playClick();
                          onSwitchProfile(p.id);
                        }}
                        className="flex-1 flex items-center gap-3 text-left min-w-0"
                      >
                        <PlayerAvatar
                          avatarId={p.avatarId}
                          customPhotoDataUrl={p.customPhotoDataUrl}
                          playerName={p.playerName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{p.playerName}</p>
                          <p className="text-[11px] font-mono-tabular text-slate-400">
                            Level {p.currentLevel} ·{' '}
                            {Object.values(p.levelRecords).filter((r) => r.completed).length} solved
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActive ? (
                          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 text-[11px] font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" /> Active
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playClick();
                                onSwitchProfile(p.id);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold"
                            >
                              Switch
                            </button>
                            {profiles.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playClick();
                                  onDeleteProfile(p.id);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                                aria-label={`Delete ${p.playerName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Create New Profile Form */}
            <AnimatePresence>
              {creating && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleCreateSubmit}
                  className="overflow-hidden"
                >
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-cyan-400/35 space-y-3">
                    <h3 className="font-display font-bold text-sm">Create New Player</h3>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => createPhotoInputRef.current?.click()}
                        className="relative w-14 h-14 rounded-2xl border-2 border-dashed border-cyan-400/50 hover:border-cyan-400 flex items-center justify-center overflow-hidden bg-slate-900 shrink-0"
                        title="Choose profile picture"
                      >
                        {newPhoto ? (
                          <img
                            src={newPhoto}
                            alt="New player preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Camera className="w-5 h-5 text-cyan-400" />
                        )}
                      </button>
                      <input
                        ref={createPhotoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(e, 'create')}
                      />
                      <div className="flex-1">
                        <input
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="Enter player name..."
                          maxLength={20}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 text-sm outline-none"
                          autoFocus
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          Tap camera icon to upload a photo (optional)
                        </p>
                      </div>
                    </div>

                    {!newPhoto && (
                      <div className="flex items-center gap-2 overflow-x-auto py-1">
                        {AVATARS.map((av) => (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => setNewAvatar(av.id)}
                            className={`p-0.5 rounded-xl border-2 shrink-0 ${
                              newAvatar === av.id
                                ? 'border-cyan-400'
                                : 'border-transparent opacity-60'
                            }`}
                          >
                            <PlayerAvatar avatarId={av.id} size="sm" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCreating(false)}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create &amp; Play</span>
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
