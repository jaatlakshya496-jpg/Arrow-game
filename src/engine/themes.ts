import {
  ArrowStyleId,
  AvatarId,
  GlowStyleId,
  ThemeId,
} from './types';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  price: number;
  boardBg: string;
  boardBorder: string;
  gridDot: string;
  corridorBase: string;
  corridorBorder: string;
  arrowColor: string;
  pathPrimary: string;
  pathSecondary: string;
  pathGlow: string;
  startColor: string;
  endColor: string;
  waypointColor: string;
  accentClass: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  cyber_neon: {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    description: 'Electric cyan conduits over obsidian slate.',
    price: 0,
    boardBg: '#070B17',
    boardBorder: 'rgba(56, 189, 248, 0.28)',
    gridDot: 'rgba(148, 163, 184, 0.16)',
    corridorBase: '#131D35',
    corridorBorder: 'rgba(56, 189, 248, 0.22)',
    arrowColor: '#38BDF8',
    pathPrimary: '#22D3EE',
    pathSecondary: '#8B5CF6',
    pathGlow: 'rgba(34, 211, 238, 0.65)',
    startColor: '#10B981',
    endColor: '#A855F7',
    waypointColor: '#F59E0B',
    accentClass: 'from-cyan-400 to-violet-500',
  },
  space_galaxy: {
    id: 'space_galaxy',
    name: 'Space Galaxy',
    description: 'Deep nebula indigo with starlight plasma trails.',
    price: 180,
    boardBg: '#08071A',
    boardBorder: 'rgba(167, 139, 250, 0.3)',
    gridDot: 'rgba(196, 181, 253, 0.18)',
    corridorBase: '#171538',
    corridorBorder: 'rgba(139, 92, 246, 0.25)',
    arrowColor: '#C084FC',
    pathPrimary: '#E879F9',
    pathSecondary: '#6366F1',
    pathGlow: 'rgba(232, 121, 249, 0.6)',
    startColor: '#34D399',
    endColor: '#F472B6',
    waypointColor: '#FBBF24',
    accentClass: 'from-fuchsia-400 to-indigo-500',
  },
  ice_world: {
    id: 'ice_world',
    name: 'Ice World',
    description: 'Crystalline glacial frost channels and arctic sapphire.',
    price: 220,
    boardBg: '#06131D',
    boardBorder: 'rgba(125, 211, 252, 0.32)',
    gridDot: 'rgba(186, 230, 253, 0.2)',
    corridorBase: '#0F2537',
    corridorBorder: 'rgba(125, 211, 252, 0.25)',
    arrowColor: '#7DD3FC',
    pathPrimary: '#BAE6FD',
    pathSecondary: '#0284C7',
    pathGlow: 'rgba(125, 211, 252, 0.65)',
    startColor: '#2DD4BF',
    endColor: '#38BDF8',
    waypointColor: '#FDE047',
    accentClass: 'from-sky-300 to-blue-500',
  },
  lava_world: {
    id: 'lava_world',
    name: 'Lava World',
    description: 'Volcanic basalt trenches pulsing with molten ember.',
    price: 260,
    boardBg: '#140808',
    boardBorder: 'rgba(251, 146, 60, 0.32)',
    gridDot: 'rgba(253, 186, 116, 0.16)',
    corridorBase: '#2A1210',
    corridorBorder: 'rgba(249, 115, 22, 0.25)',
    arrowColor: '#FB923C',
    pathPrimary: '#F97316',
    pathSecondary: '#EF4444',
    pathGlow: 'rgba(249, 115, 22, 0.65)',
    startColor: '#FACC15',
    endColor: '#FB7185',
    waypointColor: '#38BDF8',
    accentClass: 'from-orange-400 to-rose-600',
  },
  matrix_world: {
    id: 'matrix_world',
    name: 'Matrix World',
    description: 'Monochrome terminal grid with phosphor emerald vectors.',
    price: 300,
    boardBg: '#040F09',
    boardBorder: 'rgba(52, 211, 153, 0.3)',
    gridDot: 'rgba(110, 231, 183, 0.16)',
    corridorBase: '#0A2215',
    corridorBorder: 'rgba(16, 185, 129, 0.26)',
    arrowColor: '#34D399',
    pathPrimary: '#4ADE80',
    pathSecondary: '#059669',
    pathGlow: 'rgba(74, 222, 128, 0.62)',
    startColor: '#A3E635',
    endColor: '#2DD4BF',
    waypointColor: '#FBBF24',
    accentClass: 'from-emerald-400 to-lime-500',
  },
  golden_future: {
    id: 'golden_future',
    name: 'Golden Future',
    description: 'Obsidian titanium conduits inlaid with solar gold.',
    price: 400,
    boardBg: '#0E0B05',
    boardBorder: 'rgba(251, 191, 36, 0.35)',
    gridDot: 'rgba(253, 230, 138, 0.16)',
    corridorBase: '#221B0D',
    corridorBorder: 'rgba(245, 158, 11, 0.28)',
    arrowColor: '#FBBF24',
    pathPrimary: '#FDE047',
    pathSecondary: '#D97706',
    pathGlow: 'rgba(251, 191, 36, 0.65)',
    startColor: '#34D399',
    endColor: '#F59E0B',
    waypointColor: '#38BDF8',
    accentClass: 'from-amber-300 to-yellow-600',
  },
};

export interface ArrowStyleItem {
  id: ArrowStyleId;
  name: string;
  description: string;
  price: number;
}

export const ARROW_STYLES: ArrowStyleItem[] = [
  { id: 'chevron', name: 'Classic Chevron', description: 'Crisp twin-blade directional chevron.', price: 0 },
  { id: 'pulse_vector', name: 'Pulse Vector', description: 'Double-stacked kinetic vector arrows.', price: 110 },
  { id: 'tri_prism', name: 'Tri-Prism', description: 'Faceted geometric delta arrowhead.', price: 160 },
  { id: 'laser_dart', name: 'Laser Dart', description: 'Sharp needle-point circuit dart.', price: 210 },
];

export interface GlowStyleItem {
  id: GlowStyleId;
  name: string;
  description: string;
  price: number;
}

export const GLOW_STYLES: GlowStyleItem[] = [
  { id: 'electric_bloom', name: 'Electric Bloom', description: 'Smooth luminous neon halo trail.', price: 0 },
  { id: 'plasma_core', name: 'Plasma Core', description: 'High-contrast white-hot inner filament.', price: 140 },
  { id: 'dual_helix', name: 'Dual Pulse', description: 'Animated flowing energy dash stream.', price: 200 },
];

export interface AvatarItem {
  id: AvatarId;
  name: string;
  title: string;
  price: number;
  imagePath?: string;
}

export const AVATARS: AvatarItem[] = [
  {
    id: 'cyber_runner',
    name: 'Cyber Runner',
    title: 'Neon Vanguard',
    price: 0,
    imagePath: '/src/assets/images/avatar_cyber_runner_1796101519667.jpg',
  },
  {
    id: 'void_architect',
    name: 'Void Architect',
    title: 'Prism Navigator',
    price: 150,
    imagePath: '/src/assets/images/avatar_void_architect_1796101520498.jpg',
  },
  {
    id: 'solar_sentinel',
    name: 'Solar Sentinel',
    title: 'Chrono Tactician',
    price: 250,
    imagePath: '/src/assets/images/avatar_solar_sentinel_1796101520450.jpg',
  },
  {
    id: 'prism_phantom',
    name: 'Prism Phantom',
    title: 'Vector Ghost',
    price: 180,
  },
  {
    id: 'circuit_sage',
    name: 'Circuit Sage',
    title: 'Core Master',
    price: 320,
  },
];
