export const directions = ['up', 'right', 'down', 'left'] as const;
export type Direction = typeof directions[number];

export type Maze = {
  columns: number;
  rows: number;
  start: number;
  carrot: number;
  paths: Partial<Record<Direction, number>>[];
  leaves: number[];
};

// Seeds let children retry the same route. Each new cell is joined to the
// growing maze exactly once, so there is one route between any two cells.
function build(columns: number, rows: number, seed: number): Maze {
  const start = columns * (rows - 1);
  const paths: Maze['paths'] = Array.from({ length: columns * rows }, () => ({}));
  const edges: [number, number, number][] = [];
  const seen = new Set<number>();
  function visit(cell: number) {
    seen.add(cell);
    const x = cell % columns;
    if (cell >= columns) edges.push([cell, cell - columns, 0]);
    if (x < columns - 1) edges.push([cell, cell + 1, 1]);
    if (cell < start) edges.push([cell, cell + columns, 2]);
    if (x > 0) edges.push([cell, cell - 1, 3]);
  }
  visit(start);
  while (edges.length) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const [from, to, dir] = edges.splice(Math.floor(seed / 2 ** 32 * edges.length), 1)[0];
    if (seen.has(to)) continue;
    paths[from][directions[dir]] = to;
    paths[to][directions[(dir + 2) % 4]] = from;
    visit(to);
  }
  return { columns, rows, start, carrot: columns - 1, paths, leaves: [] };
}

export function trail(maze: Maze, from: number): number[] {
  const queue = [from];
  const parent = new Map([[from, from]]);
  for (const cell of queue) {
    if (cell === maze.carrot) break;
    for (const next of Object.values(maze.paths[cell])) {
      if (parent.has(next)) continue;
      parent.set(next, cell);
      queue.push(next);
    }
  }
  const route = [];
  for (let cell = maze.carrot; cell !== from; cell = parent.get(cell)!) route.push(cell);
  return route.reverse();
}

// Each maze has two lettuce leaves along the way and a third on a side path.
// The carrot always finishes the maze, even if Wilfred skips a leaf.
export const mazes: Maze[] = [
  { ...build(5, 4, 28), leaves: [11, 2, 8] },
  { ...build(6, 5, 23), leaves: [6, 9, 26] },
  { ...build(7, 5, 428), leaves: [30, 5, 17] },
  { ...build(8, 6, 7477), leaves: [1, 37, 13] },
  { ...build(9, 7, 30100), leaves: [9, 42, 39] },
];

export function begin(level = 0, previousLeaves = 0) {
  return {
    level, previousLeaves, cell: mazes[level].start, facing: 'up' as Direction,
    eaten: [] as number[], hint: [] as number[], blocked: false,
  };
}

export type Run = ReturnType<typeof begin>;
export type Action = Direction | 'sniff' | 'restart' | 'next';

// Inputs are relative to Wilfred. Turning only changes the view, so a child
// can look around at a junction without losing a sniff or picking up a leaf.
export function heading(facing: Direction, input: Direction) {
  return directions[(directions.indexOf(facing) + directions.indexOf(input)) % 4];
}

export function passages(run: Run) {
  const paths = mazes[run.level].paths[run.cell];
  return directions.filter(input => paths[heading(run.facing, input)] !== undefined);
}

export function scent(run: Run) {
  if (!run.hint.length) return;
  const paths = mazes[run.level].paths[run.cell];
  return directions.find(input => paths[heading(run.facing, input)] === run.hint[0]);
}

export function play(run: Run, action: Action): Run {
  const maze = mazes[run.level];
  if (action === 'restart') return begin(run.level, run.previousLeaves);
  if (run.cell === maze.carrot) {
    if (action !== 'next') return run;
    return run.level === mazes.length - 1 ? begin() : begin(run.level + 1, run.previousLeaves + run.eaten.length);
  }
  if (action === 'next') return run;
  if (action === 'sniff') return { ...run, hint: trail(maze, run.cell).slice(0, 3), blocked: false };

  if (action !== 'up') return { ...run, facing: heading(run.facing, action), blocked: false };
  const cell = maze.paths[run.cell][run.facing];
  if (cell === undefined) return run.blocked ? run : { ...run, blocked: true };
  return {
    ...run, cell, blocked: false,
    eaten: maze.leaves.includes(cell) && !run.eaten.includes(cell) ? [...run.eaten, cell] : run.eaten,
    hint: run.hint[0] === cell ? run.hint.slice(1) : [],
  };
}
