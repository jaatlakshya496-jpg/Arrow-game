import { coordKey, getDirectionBetween, invertDirection, sameCoord } from './mazeGenerator';
import { Direction, GameMode, GridCoord, MazeEdge, MazePuzzle } from './types';

export interface MoveValidationResult {
  valid: boolean;
  action: 'ADVANCE' | 'BACKTRACK' | 'WIN' | 'WRONG_DIRECTION' | 'NO_CONNECTION' | 'ALREADY_VISITED' | 'MISSING_WAYPOINT' | 'NOT_ADJACENT';
  reason?: string;
  edgeUsed?: MazeEdge;
  reachedWaypointIndex?: number;
}

/**
 * Returns the visual arrow direction shown on screen for a given edge.
 * In Mirror Maze mode, displayed arrows are inverted 180° relative to travel direction.
 */
export function getDisplayedArrowDirection(edge: MazeEdge, mode: GameMode): Direction {
  return mode === 'mirror_maze' ? invertDirection(edge.direction) : edge.direction;
}

/**
 * Computes which waypoints have been collected in order along a traced path.
 */
export function getCollectedWaypointsCount(path: GridCoord[], waypoints: GridCoord[]): number {
  let count = 0;
  for (const node of path) {
    if (count < waypoints.length && sameCoord(node, waypoints[count])) {
      count++;
    }
  }
  return count;
}

/**
 * Validates a player's step from current head of tracedPath to targetCell.
 */
export function validatePlayerStep(
  puzzle: MazePuzzle,
  tracedPath: GridCoord[],
  targetCell: GridCoord
): MoveValidationResult {
  if (tracedPath.length === 0) {
    return { valid: false, action: 'NO_CONNECTION', reason: 'Trace must begin at Start.' };
  }

  const head = tracedPath[tracedPath.length - 1];
  if (sameCoord(head, targetCell)) {
    return { valid: false, action: 'NOT_ADJACENT' };
  }

  // Allow natural backtracking by dragging/tapping back onto the immediately preceding node
  if (tracedPath.length >= 2 && sameCoord(tracedPath[tracedPath.length - 2], targetCell)) {
    return { valid: true, action: 'BACKTRACK' };
  }

  const dir = getDirectionBetween(head, targetCell);
  if (!dir) {
    return { valid: false, action: 'NOT_ADJACENT', reason: 'Move to an adjacent connected node.' };
  }

  // Check if already in tracedPath (self-intersection)
  if (tracedPath.some((c) => sameCoord(c, targetCell))) {
    return {
      valid: false,
      action: 'ALREADY_VISITED',
      reason: 'Cannot cross your own active neon path.',
    };
  }

  // Check outgoing edges from head
  const outgoing = puzzle.adjacency[coordKey(head)] ?? [];
  const validEdge = outgoing.find((e) => sameCoord(e.to, targetCell));

  if (!validEdge) {
    // Check if reverse edge exists (meaning player tried to go against an arrow!)
    const targetOutgoing = puzzle.adjacency[coordKey(targetCell)] ?? [];
    const reverseEdge = targetOutgoing.find((e) => sameCoord(e.to, head));
    if (reverseEdge) {
      return {
        valid: false,
        action: 'WRONG_DIRECTION',
        reason:
          puzzle.mode === 'mirror_maze'
            ? 'Wrong mirrored direction — trace opposite the arrow!'
            : 'Wrong direction — follow the glowing arrow!',
      };
    }

    return {
      valid: false,
      action: 'NO_CONNECTION',
      reason: 'No conduit connects these two nodes.',
    };
  }

  // Check waypoint ordering before entering final destination
  const collected = getCollectedWaypointsCount(tracedPath, puzzle.waypoints);
  if (sameCoord(targetCell, puzzle.end) && collected < puzzle.waypoints.length) {
    return {
      valid: false,
      action: 'MISSING_WAYPOINT',
      reason: `Link Relay Gate ${collected + 1} before entering the Exit.`,
    };
  }

  let reachedWp: number | undefined;
  if (collected < puzzle.waypoints.length && sameCoord(targetCell, puzzle.waypoints[collected])) {
    reachedWp = collected + 1;
  }

  if (sameCoord(targetCell, puzzle.end)) {
    return {
      valid: true,
      action: 'WIN',
      edgeUsed: validEdge,
      reachedWaypointIndex: reachedWp,
    };
  }

  return {
    valid: true,
    action: 'ADVANCE',
    edgeUsed: validEdge,
    reachedWaypointIndex: reachedWp,
  };
}

/**
 * Finds the next valid hint cell from the player's current head.
 * If the player has wandered off the winning path, tells them to backtrack toward the nearest branching point on solutionPath.
 */
export function computeNextHintMove(
  puzzle: MazePuzzle,
  tracedPath: GridCoord[]
): { type: 'NEXT_CELL' | 'BACKTRACK'; cell: GridCoord } {
  const sol = puzzle.solutionPath;

  // Check if tracedPath is a prefix of solutionPath
  let isPrefix = tracedPath.length <= sol.length;
  if (isPrefix) {
    for (let i = 0; i < tracedPath.length; i++) {
      if (!sameCoord(tracedPath[i], sol[i])) {
        isPrefix = false;
        break;
      }
    }
  }

  if (isPrefix && tracedPath.length < sol.length) {
    return { type: 'NEXT_CELL', cell: sol[tracedPath.length] };
  }

  // Otherwise try finding a direct valid continuation from current head using DFS
  const head = tracedPath[tracedPath.length - 1];
  const visited = new Set(tracedPath.map(coordKey));
  const collected = getCollectedWaypointsCount(tracedPath, puzzle.waypoints);

  const stack: { node: GridCoord; path: GridCoord[]; wp: number }[] = [
    { node: head, path: [], wp: collected },
  ];
  const seenLocal = new Set<string>([`${coordKey(head)}:${collected}`]);
  let steps = 0;

  while (stack.length > 0 && steps < 4000) {
    steps++;
    const curr = stack.pop()!;
    let wp = curr.wp;
    if (wp < puzzle.waypoints.length && sameCoord(curr.node, puzzle.waypoints[wp])) {
      wp++;
    }
    if (sameCoord(curr.node, puzzle.end) && wp === puzzle.waypoints.length && curr.path.length > 0) {
      return { type: 'NEXT_CELL', cell: curr.path[0] };
    }

    const outgoing = puzzle.adjacency[coordKey(curr.node)] ?? [];
    for (const edge of outgoing) {
      const nk = coordKey(edge.to);
      if (visited.has(nk)) continue;
      if (curr.path.some((p) => sameCoord(p, edge.to))) continue;
      if (sameCoord(edge.to, puzzle.end) && wp < puzzle.waypoints.length) continue;
      const stateKey = `${nk}:${wp}`;
      if (!seenLocal.has(stateKey)) {
        seenLocal.add(stateKey);
        stack.push({ node: edge.to, path: [...curr.path, edge.to], wp });
      }
    }
  }

  // If current branch is a true dead end, suggest backtracking one step
  if (tracedPath.length >= 2) {
    return { type: 'BACKTRACK', cell: tracedPath[tracedPath.length - 2] };
  }

  return { type: 'NEXT_CELL', cell: sol[Math.min(1, sol.length - 1)] };
}
