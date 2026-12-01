import React, { useState } from 'react';
import { AVATARS } from '../engine/themes';
import { AvatarId } from '../engine/types';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-cyan-400/40 bg-slate-900 shrink-0 shadow-[0_0_24px_rgba(34,211,238,0.28)]">
        <img
          src="/src/assets/images/neon_path_icon_1796101520282.jpg"
          alt="NEON PATH emblem"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <svg
          viewBox="0 0 40 40"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
          aria-hidden="true"
        >
          <path
            d="M8 30 L8 14 L20 14 L20 26 L32 26 L32 10"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="32,7 28,13 36,13" fill="#22D3EE" />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <svg
            viewBox="0 0 210 28"
            className={compact ? 'h-6 w-auto' : 'h-7 sm:h-8 w-auto'}
            role="img"
            aria-label="NEON PATH"
          >
            <defs>
              <linearGradient id="neonTitleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="55%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
            </defs>
            <text
              x="0"
              y="22"
              fill="url(#neonTitleGrad)"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="24"
              letterSpacing="1.8"
            >
              NEON PATH
            </text>
          </svg>
        </div>
        {!compact && (
          <p className="text-[11px] font-medium tracking-[0.22em] text-cyan-500 dark:text-cyan-300/85 uppercase -mt-0.5">
            Mind Breaker
          </p>
        )}
      </div>
    </div>
  );
};

export const PlayerAvatar: React.FC<{
  avatarId: AvatarId;
  customPhotoDataUrl?: string | null;
  playerName?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ avatarId, customPhotoDataUrl, playerName = 'Player', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);
  const avatar = AVATARS.find((a) => a.id === avatarId) ?? AVATARS[0];

  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-20 h-20 rounded-2xl'
        : 'w-12 h-12 rounded-xl';

  if (customPhotoDataUrl) {
    return (
      <div
        className={`${dims} overflow-hidden border-2 border-cyan-400/70 bg-slate-900 shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.28)]`}
      >
        <img
          src={customPhotoDataUrl}
          alt={`${playerName} profile`}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (avatar.imagePath && !imgError) {
    return (
      <div
        className={`${dims} overflow-hidden border border-cyan-400/40 bg-slate-900 shrink-0 shadow-[0_0_14px_rgba(34,211,238,0.18)]`}
      >
        <img
          src={avatar.imagePath}
          alt={avatar.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  const fallbackColor =
    avatarId === 'prism_phantom'
      ? 'from-fuchsia-500/30 to-cyan-500/30 border-fuchsia-400/50 text-fuchsia-300'
      : avatarId === 'circuit_sage'
        ? 'from-emerald-500/30 to-amber-500/30 border-emerald-400/50 text-emerald-300'
        : 'from-cyan-500/30 to-indigo-500/30 border-cyan-400/50 text-cyan-300';

  return (
    <div
      className={`${dims} bg-gradient-to-br ${fallbackColor} border flex items-center justify-center shrink-0`}
      aria-label={avatar.name}
    >
      <svg viewBox="0 0 36 36" className="w-3/5 h-3/5" aria-hidden="true">
        {avatarId === 'prism_phantom' ? (
          <polygon
            points="18,4 32,18 18,32 4,18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        ) : (
          <path
            d="M8 26 L8 12 L18 6 L28 12 L28 26 L18 31 Z M18 12 L18 24 M12 18 L24 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
};
