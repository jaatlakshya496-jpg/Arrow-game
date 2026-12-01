import { SeededRNG, hashStringToSeed } from './rng';
import {
  DifficultyCategory,
  Direction,
  GameMode,
  GridCoord,
  MazeEdge,
  MazePuzzle,
} from './types';

export function coordKey(c: GridCoord): string {
  return `${c.row},${c.col}`;
}

export function sameCoord(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function getDirectionBetween(from: GridCoord, to: GridCoord): Direction | null {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (dr === -1 && dc === 0) return 'UP';
  if (dr === 1 && dc === 0) return 'DOWN';
  if (dr === 0 && dc === -1) return 'LEFT';
  if (dr === 0 && dc === 1) return 'RIGHT';
  return null;
}

export function invertDirection(dir: Direction): Direction {
  switch (dir) {
    case 'UP':
      return 'DOWN';
    case 'DOWN':
      return 'UP';
    case 'LEFT':
      return 'RIGHT';
    case 'RIGHT':
      return 'LEFT';
  }
}

export function getCategoryForLevel(levelNumber: number): DifficultyCategory {
  if (levelNumber <= 10) return 'Beginner';
  if (levelNumber <= 20) return 'Easy';
  if (levelNumber <= 30) return 'Medium';
  if (levelNumber <= 40) return 'Hard';
  return 'Extreme';
}

interface LevelDimensions {
  rows: number;
  cols: number;
  minPathRatio: number;
  maxPathRatio: number;
  branchDensity: number;
  waypointCount: number;
  parTimeSeconds: number;
  timeLimitSeconds: number | null;
  difficultyRating: number;
}

export function getLevelConfig(levelNumber: number, mode: GameMode): LevelDimensions {
  const effectiveLevel = Math.max(1, levelNumber);

  let rows = 4;
  let cols = 4;
  let minPathRatio = 0.55;
  let maxPathRatio = 0.78;
  let branchDensity = 0.45;
  let waypointCount = 0;
  let parTimeSeconds = 20;
  let difficultyRating = 1;

  if (effectiveLevel <= 5) {
    rows = 4;
    cols = 4;
    minPathRatio = 0.5;
    maxPathRatio = 0.75;
    branchDensity = 0.42;
    parTimeSeconds = 18;
    difficultyRating = 1 + Math.floor((effectiveLevel - 1) / 2);
  } else if (effectiveLevel <= 10) {
    rows = 5;
    cols = 4;
    minPathRatio = 0.55;
    maxPathRatio = 0.8;
    branchDensity = 0.52;
    parTimeSeconds = 22;
    difficultyRating = 3;
  } else if (effectiveLevel <= 20) {
    rows = 5;
    cols = 5;
    minPathRatio = 0.56;
    maxPathRatio = 0.82;
    branchDensity = 0.6;
    parTimeSeconds = 28;
    difficultyRating = 4 + Math.floor((effectiveLevel - 11) / 5);
  } else if (effectiveLevel <= 30) {
    rows = 6;
    cols = 6;
    minPathRatio = 0.55;
    maxPathRatio = 0.82;
    branchDensity = 0.68;
    waypointCount = effectiveLevel >= 26 ? 1 : 0;
    parTimeSeconds = 36;
    difficultyRating = 6 + Math.floor((effectiveLevel - 21) / 5);
  } else if (effectiveLevel <= 40) {
    rows = 7;
    cols = 7;
    minPathRatio = 0.54;
    maxPathRatio = 0.82;
    branchDensity = 0.75;
    waypointCount = 1;
    parTimeSeconds = 48;
    difficultyRating = 8;
  } else {
    // Levels 41..50 and scalable 51..1000+
    const scaleCycle = (effectiveLevel - 41) % 20;
    rows = scaleCycle >= 14 ? 8 : 7;
    cols = scaleCycle >= 7 ? 8 : 7;
    if (effectiveLevel >= 45 && effectiveLevel <= 50) {
      rows = 8;
      cols = 8;
    }
    minPathRatio = 0.55;
    maxPathRatio = 0.84;
    branchDensity = 0.82;
    waypointCount = effectiveLevel % 5 === 0 ? 2 : 1;
    parTimeSeconds = 58 + Math.min(20, Math.floor((effectiveLevel - 41) / 25));
    difficultyRating = Math.min(10, 9 + (rows === 8 ? 1 : 0));
  }

  if (mode === 'boss_challenge') {
    rows = Math.max(rows, 8);
    cols = Math.max(cols, 8);
    minPathRatio = 0.62;
    maxPathRatio = 0.86;
    branchDensity = 0.88;
    waypointCount = 3;
    parTimeSeconds = 75;
    difficultyRating = 10;
  }

  const timeLimitSeconds =
    mode === 'time_attack'
      ? Math.max(16, Math.round(parTimeSeconds * 0.92))
      : mode === 'boss_challenge'
        ? 120
        : null;

  return {
    rows,
    cols,
    minPathRatio,
    maxPathRatio,
    branchDensity,
    waypointCount,
    parTimeSeconds,
    timeLimitSeconds,
    difficultyRating,
  };
}

const DELTAS: readonly { dr: number; dc: number; dir: Direction }[] = [
  { dr: -1, dc: 0, dir: 'UP' },
  { dr: 1, dc: 0, dir: 'DOWN' },
  { dr: 0, dc: -1, dir: 'LEFT' },
  { dr: 0, dc: 1, dir: 'RIGHT' },
];

function getNeighbors(c: GridCoord, rows: number, cols: number): GridCoord[] {
  const list: GridCoord[] = [];
  for (const d of DELTAS) {
    const nr = c.row + d.dr;
    const nc = c.col + d.dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      list.push({ row: nr, col: nc });
    }
  }
  return list;
}

function manhattan(a: GridCoord, b: GridCoord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

/**
 * Generates a winding, non-self-intersecting path from start to end with target minimum length.
 */
function carveSolutionPath(
  rows: number,
  cols: number,
  start: GridCoord,
  end: GridCoord,
  minLen: number,
  maxLen: number,
  rng: SeededRNG
): GridCoord[] {
  const totalCells = rows * cols;
  const targetLen = rng.int(minLen, Math.min(totalCells, maxLen));

  let bestPath: GridCoord[] = [];
  const visited = new Set<string>();
  const currentPath: GridCoord[] = [start];
  visited.add(coordKey(start));

  let attempts = 0;
  const maxAttempts = 2600;

  function dfs(curr: GridCoord, prevDir: Direction | null): boolean {
    attempts++;
    if (attempts > maxAttempts) return false;

    if (sameCoord(curr, end)) {
      if (currentPath.length >= minLen) {
        bestPath = [...currentPath];
        return true;
      }
      // Too short—reject unless we have nothing else
      if (currentPath.length > bestPath.length) {
        bestPath = [...currentPath];
      }
      return false;
    }

    if (currentPath.length >= targetLen) {
      return false;
    }

    // Prune if end is unreachable within remaining steps
    const distToEnd = manhattan(curr, end);
    if (currentPath.length + distToEnd > maxLen) {
      return false;
    }

    const neighbors = getNeighbors(curr, rows, cols).filter((n) => !visited.has(coordKey(n)));

    // Score neighbors to encourage turns & scenic winding without trapping
    const scored = neighbors.map((n) => {
      const dir = getDirectionBetween(curr, n);
      const isTurn = prevDir !== null && dir !== prevDir ? 1 : 0;
      const freeDegree = getNeighbors(n, rows, cols).filter(
        (nn) => !visited.has(coordKey(nn))
      ).length;
      // If we are near target length, prefer moving toward end; otherwise explore
      const dist = manhattan(n, end);
      const needClose = currentPath.length >= targetLen - 4;
      const score =
        (needClose ? -dist * 2.5 : dist * 0.35) +
        isTurn * 1.4 +
        (freeDegree === 0 && !sameCoord(n, end) ? -10 : freeDegree * 0.4) +
        rng.next() * 2.2;
      return { n, dir, score };
    });

    scored.sort((a, b) => b.score - a.score);

    for (const item of scored) {
      // Do not step on end prematurely before reaching minLen
      if (sameCoord(item.n, end) && currentPath.length + 1 < minLen) {
        continue;
      }
      const key = coordKey(item.n);
      visited.add(key);
      currentPath.push(item.n);
      if (dfs(item.n, item.dir)) return true;
      currentPath.pop();
      visited.delete(key);
    }

    return false;
  }

  dfs(start, null);

  if (bestPath.length >= 3 && sameCoord(bestPath[bestPath.length - 1], end)) {
    return bestPath;
  }

  // Deterministic guaranteed fallback: snake path from start to end using BFS shortest path
  const queue: GridCoord[][] = [[start]];
  const seen = new Set<string>([coordKey(start)]);
  while (queue.length > 0) {
    const path = queue.shift()!;
    const tail = path[path.length - 1];
    if (sameCoord(tail, end)) return path;
    for (const nb of rng.shuffle(getNeighbors(tail, rows, cols))) {
      const k = coordKey(nb);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push([...path, nb]);
      }
    }
  }

  return [start, end];
}

/**
 * Validates using exact DFS/BFS that the maze has a valid non-intersecting directed path
 * from start -> waypoints (in order) -> end.
 */
export function validateMazeSolvable(
  start: GridCoord,
  end: GridCoord,
  waypoints: GridCoord[],
  adjacency: Record<string, MazeEdge[]>
): GridCoord[] | null {
  const visited = new Set<string>([coordKey(start)]);
  const path: GridCoord[] = [start];
  let nodesVisitedCount = 0;
  const maxSearchSteps = 20000;

  function search(curr: GridCoord, wpIndex: number): boolean {
    nodesVisitedCount++;
    if (nodesVisitedCount > maxSearchSteps) return false;

    let nextWpIndex = wpIndex;
    if (nextWpIndex < waypoints.length && sameCoord(curr, waypoints[nextWpIndex])) {
      nextWpIndex++;
    }

    if (sameCoord(curr, end) && nextWpIndex === waypoints.length) {
      return true;
    }

    const outgoing = adjacency[coordKey(curr)] ?? [];
    for (const edge of outgoing) {
      const nk = coordKey(edge.to);
      if (visited.has(nk)) continue;
      // Do not enter end before all waypoints are satisfied
      if (sameCoord(edge.to, end) && nextWpIndex < waypoints.length) continue;

      visited.add(nk);
      path.push(edge.to);
      if (search(edge.to, nextWpIndex)) return true;
      path.pop();
      visited.delete(nk);
    }
    return false;
  }

  if (search(start, 0)) {
    return path;
  }
  return null;
}

export function generateMazeLevel(
  levelNumber: number,
  mode: GameMode,
  customSeed?: number,
  customTitle?: string
): MazePuzzle {
  const modeSalt = hashStringToSeed(`${mode}:${levelNumber}`);
  const seed = customSeed ?? (levelNumber * 2654435761 + modeSalt) >>> 0;
  const rng = new SeededRNG(seed);
  const config = getLevelConfig(levelNumber, mode);
  const { rows, cols } = config;
  const category = getCategoryForLevel(levelNumber);

  // Pick varied start and end corners/edges so every level feels distinct
  const startCandidates: GridCoord[] = [
    { row: 0, col: 0 },
    { row: rows - 1, col: 0 },
    { row: 0, col: Math.floor(cols / 2) },
    { row: Math.floor(rows / 2), col: 0 },
  ];
  const start = rng.pick(startCandidates);

  // Pick an end far from start
  const allCells: GridCoord[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      allCells.push({ row: r, col: c });
    }
  }
  const farCells = allCells
    .filter((c) => manhattan(start, c) >= Math.floor((rows + cols) * 0.65))
    .sort((a, b) => manhattan(start, b) - manhattan(start, a));
  const end = farCells.length > 0 ? rng.pick(farCells.slice(0, Math.min(4, farCells.length))) : { row: rows - 1, col: cols - 1 };

  const totalCells = rows * cols;
  const minLen = Math.max(4, Math.floor(totalCells * config.minPathRatio));
  const maxLen = Math.max(minLen + 2, Math.floor(totalCells * config.maxPathRatio));

  const solutionPath = carveSolutionPath(rows, cols, start, end, minLen, maxLen, rng);

  // Place required waypoints evenly along interior of solutionPath
  const waypoints: GridCoord[] = [];
  if (config.waypointCount > 0 && solutionPath.length >= config.waypointCount + 4) {
    for (let w = 1; w <= config.waypointCount; w++) {
      const idx = Math.floor((w * (solutionPath.length - 1)) / (config.waypointCount + 1));
      waypoints.push(solutionPath[idx]);
    }
  }

  const edges: MazeEdge[] = [];
  const adjacency: Record<string, MazeEdge[]> = {};
  const edgePairKeys = new Set<string>();
  const activeNodes: Record<string, boolean> = {};

  function addEdge(from: GridCoord, to: GridCoord, isSolution: boolean) {
    const dir = getDirectionBetween(from, to);
    if (!dir) return;
    const undirectedKey =
      coordKey(from) < coordKey(to)
        ? `${coordKey(from)}|${coordKey(to)}`
        : `${coordKey(to)}|${coordKey(from)}`;
    if (edgePairKeys.has(undirectedKey)) return;
    edgePairKeys.add(undirectedKey);

    const edge: MazeEdge = { from, to, direction: dir, isSolution };
    edges.push(edge);
    const fk = coordKey(from);
    if (!adjacency[fk]) adjacency[fk] = [];
    adjacency[fk].push(edge);
    activeNodes[fk] = true;
    activeNodes[coordKey(to)] = true;
  }

  // 1. Add solution spine edges
  for (let i = 0; i < solutionPath.length - 1; i++) {
    addEdge(solutionPath[i], solutionPath[i + 1], true);
  }

  // 2. Grow deceptive dead-end branches from solution nodes into unused cells
  const usedInSolution = new Set(solutionPath.map(coordKey));
  const branchHeads = rng.shuffle(solutionPath.slice(0, -1));

  for (const node of branchHeads) {
    if (rng.next() > config.branchDensity) continue;
    const freeNbs = rng
      .shuffle(getNeighbors(node, rows, cols))
      .filter((nb) => !usedInSolution.has(coordKey(nb)) && !activeNodes[coordKey(nb)]);

    if (freeNbs.length > 0) {
      let curr = node;
      let next = freeNbs[0];
      const branchLen = rng.int(1, Math.min(4, Math.floor(rows / 2) + 1));
      for (let b = 0; b < branchLen; b++) {
        // 75% outward dead-end trap, 25% inward reverse arrow (can't enter from curr)
        if (b === 0 && rng.next() < 0.25) {
          addEdge(next, curr, false);
        } else {
          addEdge(curr, next, false);
        }
        usedInSolution.add(coordKey(next));
        curr = next;
        const further = rng
          .shuffle(getNeighbors(curr, rows, cols))
          .filter((nb) => !usedInSolution.has(coordKey(nb)) && !activeNodes[coordKey(nb)]);
        if (further.length === 0) break;
        next = further[0];
      }
    }
  }

  // 3. Add controlled reverse cross-edges between solution nodes (pointing backward along index
  // so they create authentic directional junctions without creating trivial shortcuts!)
  const indexLookup = new Map<string, number>();
  solutionPath.forEach((c, idx) => indexLookup.set(coordKey(c), idx));

  for (let i = 2; i < solutionPath.length - 1; i++) {
    if (rng.next() > config.branchDensity * 0.45) continue;
    const curr = solutionPath[i];
    for (const nb of rng.shuffle(getNeighbors(curr, rows, cols))) {
      const nbIdx = indexLookup.get(coordKey(nb));
      if (nbIdx !== undefined && nbIdx < i - 1) {
        // Point from later node -> earlier node (a loop trap, or reverse arrow blocking naive shortcut)
        addEdge(curr, nb, false);
        break;
      }
    }
  }

  // 4. Verify solvability mathematically
  const verified = validateMazeSolvable(start, end, waypoints, adjacency);
  const finalSolution = verified ?? solutionPath;

  const title =
    customTitle ??
    (mode === 'boss_challenge'
      ? `Core Sector ${levelNumber}`
      : `Circuit ${String(levelNumber).padStart(2, '0')}`);

  return {
    id: `${mode}-${levelNumber}-${seed}`,
    levelNumber,
    title,
    mode,
    category,
    rows,
    cols,
    start,
    end,
    waypoints,
    edges,
    adjacency,
    activeNodes,
    solutionPath: finalSolution,
    parTimeSeconds: config.parTimeSeconds,
    timeLimitSeconds: config.timeLimitSeconds,
    difficultyRating: config.difficultyRating,
    seed,
  };
}
