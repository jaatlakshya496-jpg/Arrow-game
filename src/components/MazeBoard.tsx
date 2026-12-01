import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  getCollectedWaypointsCount,
  getDisplayedArrowDirection,
} from '../engine/directionalLogic';
import { coordKey, sameCoord } from '../engine/mazeGenerator';
import { ThemePalette } from '../engine/themes';
import {
  ArrowStyleId,
  Direction,
  GlowStyleId,
  GridCoord,
  MazeEdge,
  MazePuzzle,
} from '../engine/types';
import { ParticleBurstHandle, ParticleCanvas } from './ParticleCanvas';

interface MazeBoardProps {
  puzzle: MazePuzzle;
  tracedPath: GridCoord[];
  theme: ThemePalette;
  arrowStyle: ArrowStyleId;
  glowStyle: GlowStyleId;
  hintCell: GridCoord | null;
  revealActive: boolean;
  errorFlashCell: GridCoord | null;
  boardShakeTick: number;
  disabled: boolean;
  onAttemptStep: (cell: GridCoord) => void;
  particleRef: React.RefObject<ParticleBurstHandle | null>;
}

const VIEWBOX_SIZE = 600;
const PADDING = 46;

function getDirectionAngle(dir: Direction): number {
  switch (dir) {
    case 'RIGHT':
      return 0;
    case 'DOWN':
      return 90;
    case 'LEFT':
      return 180;
    case 'UP':
      return -90;
  }
}

export const MazeBoard: React.FC<MazeBoardProps> = ({
  puzzle,
  tracedPath,
  theme,
  arrowStyle,
  glowStyle,
  hintCell,
  revealActive,
  errorFlashCell,
  boardShakeTick,
  disabled,
  onAttemptStep,
  particleRef,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastAttemptedKeyRef = useRef<string | null>(null);
  const [hoverCell, setHoverCell] = useState<GridCoord | null>(null);

  const usableW = VIEWBOX_SIZE - PADDING * 2;
  const usableH = VIEWBOX_SIZE - PADDING * 2;
  const stepX = puzzle.cols > 1 ? usableW / (puzzle.cols - 1) : usableW;
  const stepY = puzzle.rows > 1 ? usableH / (puzzle.rows - 1) : usableH;
  const cellStep = Math.min(stepX, stepY);
  const offsetX = (VIEWBOX_SIZE - stepX * (puzzle.cols - 1)) / 2;
  const offsetY = (VIEWBOX_SIZE - stepY * (puzzle.rows - 1)) / 2;

  const nodeToPoint = useCallback(
    (c: GridCoord) => ({
      x: offsetX + c.col * stepX,
      y: offsetY + c.row * stepY,
    }),
    [offsetX, offsetY, stepX, stepY]
  );

  const clientToCell = useCallback(
    (clientX: number, clientY: number): GridCoord | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const vx = ((clientX - rect.left) / rect.width) * VIEWBOX_SIZE;
      const vy = ((clientY - rect.top) / rect.height) * VIEWBOX_SIZE;

      const col = Math.round((vx - offsetX) / stepX);
      const row = Math.round((vy - offsetY) / stepY);
      if (row < 0 || row >= puzzle.rows || col < 0 || col >= puzzle.cols) return null;

      const pt = nodeToPoint({ row, col });
      const dist = Math.hypot(vx - pt.x, vy - pt.y);
      if (dist > Math.max(stepX, stepY) * 0.56) return null;
      return { row, col };
    },
    [nodeToPoint, offsetX, offsetY, puzzle.cols, puzzle.rows, stepX, stepY]
  );

  const handleCellTrigger = useCallback(
    (cell: GridCoord | null) => {
      if (!cell || disabled) return;
      const key = coordKey(cell);
      if (lastAttemptedKeyRef.current === key) return;

      const head = tracedPath[tracedPath.length - 1];
      if (!head || sameCoord(head, cell)) return;

      const dr = Math.abs(cell.row - head.row);
      const dc = Math.abs(cell.col - head.col);

      if (dr === 1 && dc === 1) {
        const candA = { row: head.row, col: cell.col };
        const candB = { row: cell.row, col: head.col };
        const outgoing = puzzle.adjacency[coordKey(head)] ?? [];
        const matchA = outgoing.find((e) => sameCoord(e.to, candA));
        const matchB = outgoing.find((e) => sameCoord(e.to, candB));
        if (matchA) {
          lastAttemptedKeyRef.current = coordKey(candA);
          onAttemptStep(candA);
          return;
        }
        if (matchB) {
          lastAttemptedKeyRef.current = coordKey(candB);
          onAttemptStep(candB);
          return;
        }
      }

      lastAttemptedKeyRef.current = key;
      onAttemptStep(cell);
    },
    [disabled, onAttemptStep, puzzle.adjacency, tracedPath]
  );

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    lastAttemptedKeyRef.current = null;
    const cell = clientToCell(e.clientX, e.clientY);
    setHoverCell(cell);
    handleCellTrigger(cell);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const cell = clientToCell(e.clientX, e.clientY);
    setHoverCell(cell);
    if (!isDraggingRef.current || disabled) return;
    handleCellTrigger(cell);
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    isDraggingRef.current = false;
    lastAttemptedKeyRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      const head = tracedPath[tracedPath.length - 1];
      if (!head) return;

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dc = 1;
      else return;

      e.preventDefault();
      const target = { row: head.row + dr, col: head.col + dc };
      if (
        target.row >= 0 &&
        target.row < puzzle.rows &&
        target.col >= 0 &&
        target.col < puzzle.cols
      ) {
        onAttemptStep(target);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, onAttemptStep, puzzle.cols, puzzle.rows, tracedPath]);

  const head = tracedPath[tracedPath.length - 1] ?? puzzle.start;
  const collectedWaypoints = getCollectedWaypointsCount(tracedPath, puzzle.waypoints);
  const tracedSet = new Set(tracedPath.map(coordKey));

  const tracedEdgeSet = new Set<string>();
  for (let i = 0; i < tracedPath.length - 1; i++) {
    const a = coordKey(tracedPath[i]);
    const b = coordKey(tracedPath[i + 1]);
    tracedEdgeSet.add(`${a}->${b}`);
    tracedEdgeSet.add(`${b}->${a}`);
  }

  const tracedPolylinePoints = tracedPath
    .map((c) => {
      const p = nodeToPoint(c);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  const solutionPolylinePoints = puzzle.solutionPath
    .map((c) => {
      const p = nodeToPoint(c);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  const nodeRadius = Math.max(10, Math.min(20, cellStep * 0.24));
  const corridorWidth = Math.max(10, Math.min(20, cellStep * 0.26));

  const isEdgeVisibleInDarkMode = (edge: MazeEdge) => {
    if (puzzle.mode !== 'dark_mode' || revealActive) return true;
    const dFrom = Math.hypot(edge.from.row - head.row, edge.from.col - head.col);
    const dTo = Math.hypot(edge.to.row - head.row, edge.to.col - head.col);
    return dFrom <= 1.65 || dTo <= 1.65;
  };

  const renderArrowGlyph = (
    dir: Direction,
    cx: number,
    cy: number,
    isActive: boolean,
    phaseOffset: number
  ) => {
    const angle = getDirectionAngle(dir);
    const s = Math.max(5.5, Math.min(9.5, cellStep * 0.12));
    const color = isActive ? '#FFFFFF' : theme.arrowColor;
    const opacity = isActive ? 0.96 : 0.92;

    return (
      <g transform={`translate(${cx}, ${cy}) rotate(${angle})`} opacity={opacity}>
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="-2 0; 2.5 0; -2 0"
            dur="1.6s"
            begin={`${(phaseOffset % 8) * 0.15}s`}
            repeatCount="indefinite"
          />
          {arrowStyle === 'chevron' && (
            <path
              d={`M ${-s * 0.55} ${-s * 0.72} L ${s * 0.58} 0 L ${-s * 0.55} ${s * 0.72}`}
              fill="none"
              stroke={color}
              strokeWidth={Math.max(2, s * 0.28)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {arrowStyle === 'pulse_vector' && (
            <>
              <path
                d={`M ${-s * 0.85} ${-s * 0.6} L ${-s * 0.1} 0 L ${-s * 0.85} ${s * 0.6}`}
                fill="none"
                stroke={color}
                strokeWidth={Math.max(1.8, s * 0.24)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.5}
              />
              <path
                d={`M ${-s * 0.1} ${-s * 0.65} L ${s * 0.75} 0 L ${-s * 0.1} ${s * 0.65}`}
                fill="none"
                stroke={color}
                strokeWidth={Math.max(2, s * 0.26)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
          {arrowStyle === 'tri_prism' && (
            <polygon
              points={`${s * 0.78},0 ${-s * 0.62},${-s * 0.68} ${-s * 0.32},0 ${-s * 0.62},${s * 0.68}`}
              fill={color}
            />
          )}
          {arrowStyle === 'laser_dart' && (
            <g>
              <line
                x1={-s * 0.9}
                y1={0}
                x2={s * 0.5}
                y2={0}
                stroke={color}
                strokeWidth={Math.max(2, s * 0.24)}
                strokeLinecap="round"
              />
              <polygon
                points={`${s * 0.85},0 ${-s * 0.15},${-s * 0.58} ${-s * 0.15},${s * 0.58}`}
                fill={color}
              />
            </g>
          )}
        </g>
      </g>
    );
  };

  const headPt = nodeToPoint(head);
  const startPt = nodeToPoint(puzzle.start);
  const endPt = nodeToPoint(puzzle.end);

  return (
    <motion.div
      key={`${puzzle.id}-${boardShakeTick}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className={`relative w-full aspect-square max-w-[560px] mx-auto rounded-2xl overflow-hidden select-none shadow-[0_24px_70px_rgba(0,0,0,0.65)] ${
        boardShakeTick > 0 ? 'animate-shake-board' : ''
      }`}
      style={{
        backgroundColor: theme.boardBg,
        border: `1px solid ${theme.boardBorder}`,
        touchAction: 'none',
      }}
    >
      <ParticleCanvas ref={particleRef} />

      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        className="w-full h-full block cursor-pointer touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="application"
        aria-label={`Directional maze level ${puzzle.levelNumber}`}
      >
        <defs>
          <filter id="neonGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="tracedPathGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.pathPrimary} />
            <stop offset="100%" stopColor={theme.pathSecondary} />
          </linearGradient>
          <radialGradient id="darkFogMaskGrad">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="65%" stopColor="white" stopOpacity="0.92" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="darkModeVisibilityMask">
            <rect x="0" y="0" width={VIEWBOX_SIZE} height={VIEWBOX_SIZE} fill="#141414" />
            <circle
              cx={headPt.x}
              cy={headPt.y}
              r={cellStep * 1.95}
              fill="url(#darkFogMaskGrad)"
            />
            <circle cx={startPt.x} cy={startPt.y} r={cellStep * 0.95} fill="url(#darkFogMaskGrad)" />
            <circle cx={endPt.x} cy={endPt.y} r={cellStep * 0.95} fill="url(#darkFogMaskGrad)" />
          </mask>
        </defs>

        {/* Subtle ambient grid markers */}
        {Array.from({ length: puzzle.rows }).map((_, r) =>
          Array.from({ length: puzzle.cols }).map((__, c) => {
            const p = nodeToPoint({ row: r, col: c });
            return (
              <circle
                key={`bg-${r}-${c}`}
                cx={p.x}
                cy={p.y}
                r={2}
                fill={theme.gridDot}
              />
            );
          })
        )}

        <g
          mask={
            puzzle.mode === 'dark_mode' && !revealActive
              ? 'url(#darkModeVisibilityMask)'
              : undefined
          }
        >
          {/* Base maze corridor channels */}
          {puzzle.edges.map((edge) => {
            const p1 = nodeToPoint(edge.from);
            const p2 = nodeToPoint(edge.to);
            const k = `${coordKey(edge.from)}->${coordKey(edge.to)}`;
            return (
              <g key={`corridor-${k}`}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={theme.corridorBorder}
                  strokeWidth={corridorWidth + 3}
                  strokeLinecap="round"
                />
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={theme.corridorBase}
                  strokeWidth={corridorWidth}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Solution reveal overlay */}
          {revealActive && (
            <polyline
              points={solutionPolylinePoints}
              fill="none"
              stroke="#FACC15"
              strokeWidth={corridorWidth * 0.44}
              strokeDasharray="10 8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.9}
              className="animate-pulse-flow"
            />
          )}

          {/* Active Traced Neon Path with flowing energy stream */}
          {tracedPath.length >= 2 && (
            <g filter="url(#neonGlowFilter)">
              <polyline
                points={tracedPolylinePoints}
                fill="none"
                stroke={theme.pathGlow}
                strokeWidth={corridorWidth * 0.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.6}
              />
              <polyline
                points={tracedPolylinePoints}
                fill="none"
                stroke="url(#tracedPathGrad)"
                strokeWidth={corridorWidth * 0.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {glowStyle === 'plasma_core' && (
                <polyline
                  points={tracedPolylinePoints}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={corridorWidth * 0.18}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.92}
                />
              )}
              {glowStyle === 'dual_helix' && (
                <polyline
                  points={tracedPolylinePoints}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={corridorWidth * 0.24}
                  strokeDasharray="10 18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-pulse-flow"
                />
              )}
            </g>
          )}

          {/* Animated Directional Arrows */}
          {puzzle.edges.map((edge, idx) => {
            if (!isEdgeVisibleInDarkMode(edge)) return null;
            const p1 = nodeToPoint(edge.from);
            const p2 = nodeToPoint(edge.to);
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const displayDir = getDisplayedArrowDirection(edge, puzzle.mode);
            const isTraced = tracedEdgeSet.has(`${coordKey(edge.from)}->${coordKey(edge.to)}`);
            return (
              <g key={`arrow-${coordKey(edge.from)}-${coordKey(edge.to)}`}>
                {renderArrowGlyph(displayDir, mx, my, isTraced, idx)}
              </g>
            );
          })}

          {/* Animated Start Beacon Radar & Destination Rotating Portal */}
          <circle
            cx={startPt.x}
            cy={startPt.y}
            r={nodeRadius * 1.45}
            fill="none"
            stroke={theme.startColor}
            strokeWidth={2}
            opacity={0.5}
          >
            <animate
              attributeName="r"
              values={`${nodeRadius * 1.15};${nodeRadius * 1.85};${nodeRadius * 1.15}`}
              dur="2.2s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0.7;0.1;0.7"
              dur="2.2s"
              repeatCount="indefinite"
            />
          </circle>

          <g transform={`translate(${endPt.x}, ${endPt.y})`}>
            <circle
              r={nodeRadius * 1.55}
              fill="none"
              stroke={theme.endColor}
              strokeWidth={2.2}
              strokeDasharray="7 5"
              opacity={0.75}
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur="5s"
                repeatCount="indefinite"
              />
            </circle>
          </g>

          {/* Maze Nodes */}
          {Object.keys(puzzle.activeNodes).map((key) => {
            const [r, c] = key.split(',').map(Number);
            const coord = { row: r, col: c };
            const pt = nodeToPoint(coord);
            const isStart = sameCoord(coord, puzzle.start);
            const isEnd = sameCoord(coord, puzzle.end);
            const wpIdx = puzzle.waypoints.findIndex((w) => sameCoord(w, coord));
            const isWaypoint = wpIdx !== -1;
            const isWpCollected = isWaypoint && wpIdx < collectedWaypoints;
            const isTraced = tracedSet.has(key);
            const isHead = sameCoord(coord, head);
            const isHovered = hoverCell !== null && sameCoord(coord, hoverCell);
            const isHint = hintCell !== null && sameCoord(coord, hintCell);
            const isErr = errorFlashCell !== null && sameCoord(coord, errorFlashCell);

            return (
              <g key={`node-${key}`}>
                {isHint && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={nodeRadius * 1.6}
                    fill="none"
                    stroke="#FACC15"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from={`0 ${pt.x} ${pt.y}`}
                      to={`360 ${pt.x} ${pt.y}`}
                      dur="3s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}

                {isErr && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={nodeRadius * 1.75}
                    fill="rgba(239, 68, 68, 0.28)"
                    stroke="#EF4444"
                    strokeWidth={3}
                  />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isStart || isEnd || isWaypoint ? nodeRadius * 1.12 : nodeRadius * 0.72}
                  fill={
                    isErr
                      ? '#EF4444'
                      : isStart
                        ? theme.startColor
                        : isEnd
                          ? theme.endColor
                          : isWaypoint
                            ? isWpCollected
                              ? theme.pathPrimary
                              : theme.waypointColor
                            : isTraced
                              ? theme.pathPrimary
                              : theme.corridorBase
                  }
                  stroke={
                    isHead
                      ? '#FFFFFF'
                      : isHovered
                        ? theme.pathPrimary
                        : isTraced
                          ? theme.pathPrimary
                          : theme.corridorBorder
                  }
                  strokeWidth={isHead ? 3 : 2}
                />

                {isStart && (
                  <polygon
                    points={`${pt.x - 4},${pt.y - 5} ${pt.x + 6},${pt.y} ${pt.x - 4},${pt.y + 5}`}
                    fill="#041019"
                  />
                )}
                {isEnd && (
                  <rect
                    x={pt.x - 5}
                    y={pt.y - 5}
                    width={10}
                    height={10}
                    rx={2.5}
                    fill="#FFFFFF"
                  />
                )}
                {isWaypoint && (
                  <text
                    x={pt.x}
                    y={pt.y + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#060913"
                  >
                    {wpIdx + 1}
                  </text>
                )}

                {/* Active Trace Head Pulsing Halo */}
                {isHead && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={nodeRadius * 1.4}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    opacity={0.85}
                  >
                    <animate
                      attributeName="r"
                      values={`${nodeRadius * 1.25};${nodeRadius * 1.55};${nodeRadius * 1.25}`}
                      dur="1.1s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </motion.div>
  );
};
