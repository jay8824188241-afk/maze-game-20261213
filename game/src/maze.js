// Maze growing and pathfinding for the sunken garden.
// The grid is odd-sized: odd coordinates are path cells, even ones hedge,
// so carving a passage knocks out the hedge cell between two path cells.

import { makeRng, rngInt, shuffled } from "./rng.js";

export const WALL = 1;
export const PATH = 0;
export const DIRECTIONS = [
  { dx: 0, dy: -1, name: "north" },
  { dx: 1, dy: 0, name: "east" },
  { dx: 0, dy: 1, name: "south" },
  { dx: -1, dy: 0, name: "west" },
];

export function keyOf(x, y) {
  return x + "," + y;
}

// Recursive-backtracker carve, then braid a few loops open so the garden
// rewards wandering instead of punishing every wrong turn.
export function growMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = PATH;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = shuffled(rng, DIRECTIONS).filter((d) => {
      const nx = here.x + d.dx * 2;
      const ny = here.y + d.dy * 2;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === WALL;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const step = options[0];
    grid[here.y + step.dy][here.x + step.dx] = PATH;
    grid[here.y + step.dy * 2][here.x + step.dx * 2] = PATH;
    stack.push({ x: here.x + step.dx * 2, y: here.y + step.dy * 2 });
  }
  braidLoops(grid, cols, rows, rng, Math.floor(cols * rows * 0.035));
  return grid;
}

function braidLoops(grid, cols, rows, rng, count) {
  let opened = 0;
  let guard = count * 40;
  while (opened < count && guard-- > 0) {
    const x = 1 + rngInt(rng, cols - 2);
    const y = 1 + rngInt(rng, rows - 2);
    if (grid[y][x] !== WALL) continue;
    const horizontal = grid[y][x - 1] === PATH && grid[y][x + 1] === PATH;
    const vertical = grid[y - 1][x] === PATH && grid[y + 1][x] === PATH;
    if (horizontal !== vertical) {
      grid[y][x] = PATH;
      opened++;
    }
  }
}

export function isOpen(grid, x, y) {
  return y >= 0 && y < grid.length && x >= 0 && x < grid[0].length && grid[y][x] === PATH;
}

export function openNeighbours(grid, x, y) {
  return DIRECTIONS
    .map((d) => ({ x: x + d.dx, y: y + d.dy }))
    .filter((cell) => isOpen(grid, cell.x, cell.y));
}

// Breadth-first distances from one cell: used for the farthest exit,
// gem placement, click-to-stroll and the hint sparkle.
export function distanceField(grid, start) {
  const dist = new Map([[keyOf(start.x, start.y), 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const d = dist.get(keyOf(here.x, here.y));
    for (const next of openNeighbours(grid, here.x, here.y)) {
      const k = keyOf(next.x, next.y);
      if (!dist.has(k)) {
        dist.set(k, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function findPath(grid, start, goal) {
  const cameFrom = new Map([[keyOf(start.x, start.y), null]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    if (here.x === goal.x && here.y === goal.y) break;
    for (const next of openNeighbours(grid, here.x, here.y)) {
      const k = keyOf(next.x, next.y);
      if (!cameFrom.has(k)) {
        cameFrom.set(k, here);
        queue.push(next);
      }
    }
  }
  if (!cameFrom.has(keyOf(goal.x, goal.y))) return [];
  const path = [];
  let cursor = goal;
  while (cursor) {
    path.push(cursor);
    cursor = cameFrom.get(keyOf(cursor.x, cursor.y));
  }
  return path.reverse();
}

export function deadEnds(grid) {
  const ends = [];
  for (let y = 1; y < grid.length - 1; y++) {
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (grid[y][x] === PATH && openNeighbours(grid, x, y).length === 1) ends.push({ x, y });
    }
  }
  return ends;
}

// Lay out one level: entrance top-left, the Golden Gate at the farthest
// reachable cell, moon gems tucked into the deepest dead ends.
export function layoutLevel(cols, rows, seed, gemCount) {
  const grid = growMaze(cols, rows, seed);
  const start = { x: 1, y: 1 };
  const dist = distanceField(grid, start);
  let exit = start;
  let exitDist = -1;
  for (const [k, d] of dist) {
    if (d > exitDist) {
      const [x, y] = k.split(",").map(Number);
      exit = { x, y };
      exitDist = d;
    }
  }
  const rng = makeRng(seed ^ 0x51ab);
  const ends = deadEnds(grid)
    .filter((cell) => !(cell.x === start.x && cell.y === start.y) && !(cell.x === exit.x && cell.y === exit.y))
    .sort((a, b) => (dist.get(keyOf(b.x, b.y)) || 0) - (dist.get(keyOf(a.x, a.y)) || 0));
  const gems = [];
  const pool = ends.slice(0, Math.max(gemCount * 3, gemCount));
  for (const cell of shuffled(rng, pool)) {
    if (gems.length >= gemCount) break;
    if (gems.some((g) => Math.abs(g.x - cell.x) + Math.abs(g.y - cell.y) < 5)) continue;
    gems.push({ x: cell.x, y: cell.y, taken: false });
  }
  for (const cell of ends) {
    if (gems.length >= gemCount) break;
    if (!gems.some((g) => g.x === cell.x && g.y === cell.y)) gems.push({ x: cell.x, y: cell.y, taken: false });
  }
  const pathCells = dist.size;
  return { grid, cols, rows, start, exit, gems, shortest: exitDist, pathCells };
}
