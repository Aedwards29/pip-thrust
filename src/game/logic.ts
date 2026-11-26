export const COLS = 5;
export const ROWS = 7;
export const ORBIT = 7.05;
export const NEAR_ROW = 5.6;
const GRAV = 18;
const BURN_TIME = 1.15;
const THRUST_BASE = 96;
const ACC_CAP = 30;

export type Dir = "N" | "S" | "E" | "W";
export type Mode = "f2p" | "steam";
export type PuzzleGoal = "promote" | "spark" | "clear" | "match" | "launch" | "chain" | "boost" | "slow" | "hint";
export type OverReason = "overload" | "puzzle-win" | "puzzle-fail";

export type Faces = {
  top: number;
  bottom: number;
  north: number;
  south: number;
  east: number;
  west: number;
};

export type Die = Faces & {
  id: number;
  state: "idle" | "sink" | "thrust";
  groupId: number;
  flying: boolean;
  promoted: 0 | 1 | 2;
  rollP: number;
  animX: number;
  animY: number;
  hop: number;
};

export type Group = {
  id: number;
  value: number;
  ids: number[];
  fuse: number;
  fuseMax: number;
  chain: number;
  spark: boolean;
};

export type ColPhys = {
  vel: number;
  lift: number;
  burn: number;
  acc: number;
  danger: number;
  peak: number;
  igId: number;
  chain: number;
};

type Ignition = {
  id: number;
  peak: number;
  fell: boolean;
  live: number;
};

export type FloatText = {
  col: number;
  row: number;
  text: string;
  life: number;
  max: number;
  kind: "gold" | "mint" | "ice" | "danger";
};

export type Fx =
  | { t: "roll" }
  | { t: "suck" }
  | { t: "fire" }
  | { t: "ignite"; chain: number; spark: boolean }
  | { t: "absorb"; chain: number }
  | { t: "coin" }
  | { t: "stall" }
  | { t: "promote"; crown: boolean }
  | { t: "spark" }
  | { t: "stage2" }
  | { t: "fizzle" }
  | { t: "overload" }
  | { t: "fuse" }
  | { t: "win" };

export type Game = {
  board: (Die | null)[][];
  cols: ColPhys[];
  groups: Group[];
  liveIgnitions: Ignition[];
  nextId: number;
  nextGroup: number;
  igSeq: number;
  siphonCol: number;
  held: Die | null;
  score: number;
  goldRun: number;
  launched: number;
  planet: number;
  time: number;
  shake: number;
  mode: Mode;
  puzzle: number | null;
  puzzleGoal: PuzzleGoal | null;
  movesLeft: number | null;
  movesUsed: number;
  over: OverReason | null;
  rng: () => number;
  seed: number;
  spawnT: number;
  chainPeak: number;
  lastChain: number;
  humChain: number;
  sparkCount: number;
  igniteCount: number;
  nearMiss: number;
  chainSamples: number[];
  peakSamples: number[];
  fx: Fx[];
  floats: FloatText[];
  headless: boolean;
  didPromote: boolean;
  didSpark: boolean;
  didMatch: boolean;
  didBoost: boolean;
  didSlow: boolean;
  banner: string;
  bannerT: number;
  paused: boolean;
  victoryIn: number;
  idle: number;
  hint: { id: number; dir: Dir; text: string } | null;
  hintTax: number;
  slow: number;
};

const JOURNEY: { realm: string; names: string[] }[] = [
  { realm: "Solar system", names: ["Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] },
  { realm: "Outer dark", names: ["Eris", "Sedna", "Oort cloud", "Kuiper cliff"] },
  { realm: "Nearby stars", names: ["Proxima", "Sirius", "Vega", "Altair"] },
  { realm: "Milky Way", names: ["Orion arm", "Galactic core", "Sagittarius", "Spiral arm"] },
  { realm: "Galactic rim", names: ["Stellar halo", "Magellanic cloud", "Rim gate", "Dark satellite"] },
  { realm: "Intergalactic", names: ["The Void", "Andromeda wake", "Cosmic filament", "Lonely quasar"] },
  { realm: "Universe edge", names: ["Last light", "Particle horizon", "The Wall", "Final star"] },
  { realm: "Outside", names: ["Next universe", "Folded space", "The Other Bang", "Unspace"] },
];

const BEYOND = ["Bright fold", "Dead sky", "New bang", "Silent gulf"];

export type Trait = {
  id: "long-fuse" | "heavy" | "rich" | "storm" | "lift" | "crush" | "spark" | "rift";
  kind: "gift" | "hazard";
  label: string;
  hint: string;
};

const TRAITS: Trait[] = [
  { id: "long-fuse", kind: "gift", label: "Long fuse", hint: "Matches glow longer." },
  { id: "heavy", kind: "hazard", label: "Heavy dice", hint: "More 5s and 6s fall." },
  { id: "rich", kind: "gift", label: "Rich ore", hint: "Launches pay extra coins." },
  { id: "storm", kind: "hazard", label: "Twin drop", hint: "Two dice can fall at once." },
  { id: "lift", kind: "gift", label: "Low gravity", hint: "Launches climb more easily." },
  { id: "crush", kind: "hazard", label: "Crush", hint: "A full column fails faster." },
  { id: "spark", kind: "gift", label: "Wild ones", hint: "More 1s, so sparks are easier." },
  { id: "rift", kind: "hazard", label: "Rift", hint: "Gravity pulls launches down harder." },
];

export type World = {
  index: number;
  level: number;
  realm: string;
  name: string;
  g: number;
  thrust: number;
  spawn: number;
  start: number;
  next: number;
  trait: Trait | null;
};

function placeOf(index: number) {
  let i = index;
  for (const band of JOURNEY) {
    if (i < band.names.length) return { realm: band.realm, name: band.names[i] };
    i -= band.names.length;
  }
  const tier = Math.floor(i / BEYOND.length) + 1;
  return {
    realm: tier === 1 ? "Beyond the universe" : `Beyond ${tier}`,
    name: `${BEYOND[i % BEYOND.length]} ${tier}`,
  };
}

function traitFor(index: number): Trait | null {
  if (index < 3 || index % 2 === 0) return null;
  return TRAITS[Math.floor((index - 3) / 2) % TRAITS.length];
}

/** Level 1 lasts 28 launches. Every later level lasts 14, with no last world. */
export function planetIndex(launched: number): number {
  if (launched < 28) return 0;
  return 1 + Math.floor((launched - 28) / 14);
}

export function worldOf(index: number): World {
  const i = Math.max(0, index);
  const place = placeOf(i);
  const trait = traitFor(i);
  const start = i === 0 ? 0 : 28 + (i - 1) * 14;
  let g = Math.min(2.15, 1 + i * 0.045);
  let thrust = Math.min(2.1, 1 + i * 0.05);
  if (trait?.id === "lift") {
    g = Math.max(0.62, g - 0.3);
    thrust *= 1.18;
  }
  if (trait?.id === "rift") g = Math.min(2.45, g * 1.28);
  return {
    index: i,
    level: i + 1,
    realm: place.realm,
    name: place.name,
    g,
    thrust,
    spawn: Math.max(2.35, 6.4 - i * 0.22),
    start,
    next: start + (i === 0 ? 28 : 14),
    trait,
  };
}

export const PUZZLES: { name: string; brief: string; moves: number; goal: PuzzleGoal; kind: "lesson" | "puzzle"; need?: number }[] = [
  {
    kind: "lesson",
    name: "Two 2s",
    brief: "Swipe the upper die down. A 2 lands beside the other 2. Two 2s glow, then that column launches through the gate.",
    moves: 4,
    goal: "launch",
  },
  {
    kind: "lesson",
    name: "The count",
    brief: "The face number is how many you need. Swipe the top die down so three 3s touch, then let them launch.",
    moves: 4,
    goal: "launch",
    need: 3,
  },
  {
    kind: "lesson",
    name: "Gold",
    brief: "Swipe the upper-left die down, then the upper-right die down, before the glow ends. Four 2s collapse into one gold die.",
    moves: 4,
    goal: "promote",
  },
  {
    kind: "lesson",
    name: "The 1",
    brief: "A 1 is not a match. The 2s are already glowing. Swipe the upper die right. It lands as a 1 and every 1 sparks.",
    moves: 4,
    goal: "spark",
  },
  {
    kind: "lesson",
    name: "Chain",
    brief: "Swipe the upper die right to light the 2s. Then swipe the next upper die down before the glow ends. A second match on a fuse is a chain.",
    moves: 4,
    goal: "chain",
  },
  {
    kind: "lesson",
    name: "Boost",
    brief: "Swipe the left die right. The stack is too heavy and falls back. Press Boost. It spends 40 coins and kicks the column through the gate.",
    moves: 4,
    goal: "boost",
  },
  {
    kind: "lesson",
    name: "Grab",
    brief: "Press 1 to grab the bottom die. Press 3 to throw it into the gap. The thrown face is a 4, so the 4s match and the board clears.",
    moves: 4,
    goal: "clear",
  },
  {
    kind: "lesson",
    name: "Change face",
    brief: "Press Change face. The 6 is already touching the glow, so it becomes a 1 and every 1 on the board sparks.",
    moves: 4,
    goal: "spark",
  },
  {
    kind: "lesson",
    name: "Slow",
    brief: "Press Slow first. The board runs at about one-third speed for 5 seconds. Then swipe the upper die down.",
    moves: 4,
    goal: "slow",
  },
  {
    kind: "lesson",
    name: "Hint",
    brief: "Do not move. After 5 seconds a gold arrow marks a swipe. Follow it. Using a hint halves the points, so save it for when you are stuck.",
    moves: 0,
    goal: "hint",
  },
  {
    kind: "lesson",
    name: "Both columns",
    brief: "Swipe the upper-left die right to launch one pair. Swipe the upper-right die left to launch the other. Low dice fly. Heavy stacks need Boost. A 1 sparks. Slow buys time. A hint halves the points.",
    moves: 6,
    goal: "launch",
    need: 4,
  },
  {
    kind: "puzzle",
    name: "Siphon gap",
    brief: "Grab the left die and throw it into the gap.",
    moves: 3,
    goal: "clear",
  },
  {
    kind: "puzzle",
    name: "Six thirds",
    brief: "Tumble the center pair into each other. Six 3s collapse into gold.",
    moves: 3,
    goal: "promote",
  },
];

const N4: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const CANON: Faces = { top: 1, bottom: 6, north: 2, south: 5, east: 3, west: 4 };

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailySeed(date = new Date()): number {
  const s = date.toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function opposite(d: Dir): Dir {
  if (d === "N") return "S";
  if (d === "S") return "N";
  if (d === "E") return "W";
  return "E";
}

export function rollFaces(f: Faces, dir: Dir): Faces {
  if (dir === "N") {
    return { top: f.south, south: f.bottom, bottom: f.north, north: f.top, east: f.east, west: f.west };
  }
  if (dir === "S") {
    return { top: f.north, north: f.bottom, bottom: f.south, south: f.top, east: f.east, west: f.west };
  }
  if (dir === "E") {
    return { top: f.west, east: f.top, bottom: f.east, west: f.bottom, north: f.north, south: f.south };
  }
  return { top: f.east, west: f.top, bottom: f.west, east: f.bottom, north: f.north, south: f.south };
}

function faceKey(f: Faces) {
  return `${f.top},${f.bottom},${f.north},${f.south},${f.east},${f.west}`;
}

function allOrients(): Faces[] {
  const seen = new Map<string, Faces>();
  const q: Faces[] = [CANON];
  const dirs: Dir[] = ["N", "S", "E", "W"];
  while (q.length) {
    const f = q.pop()!;
    const k = faceKey(f);
    if (seen.has(k)) continue;
    seen.set(k, f);
    for (const d of dirs) q.push(rollFaces(f, d));
  }
  return [...seen.values()];
}

const ORIENTS = allOrients();

export function massOf(d: Pick<Die, "top" | "promoted">) {
  const pip = d.promoted === 2 ? 6 : d.top;
  const m = 1 + pip * 0.22;
  if (d.promoted === 2) return m * 1.35;
  if (d.promoted === 1) return m * 1.1;
  return m;
}

function emptyBoard(): (Die | null)[][] {
  return Array.from({ length: ROWS }, () => Array<Die | null>(COLS).fill(null));
}

function freshCol(): ColPhys {
  return { vel: 0, lift: 0, burn: 0, acc: 0, danger: 0, peak: 0, igId: 0, chain: 1 };
}

function assignFaces(d: Die, f: Faces) {
  d.top = f.top;
  d.bottom = f.bottom;
  d.north = f.north;
  d.south = f.south;
  d.east = f.east;
  d.west = f.west;
}

function makeDie(game: Game, faces: Faces, promoted: 0 | 1 | 2 = 0): Die {
  return {
    id: ++game.nextId,
    ...faces,
    state: "idle",
    groupId: 0,
    flying: false,
    promoted,
    rollP: 0,
    animX: 0,
    animY: 0,
    hop: 0,
  };
}

function facesWithTop(top: number, rng: () => number): Faces {
  const pool = ORIENTS.filter((o) => o.top === top);
  return pool[Math.floor(rng() * pool.length)] ?? CANON;
}

export function createGame(opts: {
  mode: Mode;
  seed: number;
  puzzle?: number | null;
  headless?: boolean;
}): Game {
  const game: Game = {
    board: emptyBoard(),
    cols: Array.from({ length: COLS }, freshCol),
    groups: [],
    liveIgnitions: [],
    nextId: 0,
    nextGroup: 0,
    igSeq: 0,
    siphonCol: 2,
    held: null,
    score: 0,
    goldRun: 0,
    launched: 0,
    planet: 0,
    time: 0,
    shake: 0,
    mode: opts.mode,
    puzzle: opts.puzzle ?? null,
    puzzleGoal: opts.puzzle != null ? PUZZLES[opts.puzzle]?.goal ?? null : null,
    movesLeft: opts.puzzle != null && PUZZLES[opts.puzzle].moves > 0 ? PUZZLES[opts.puzzle].moves : null,
    movesUsed: 0,
    over: null,
    rng: mulberry32(opts.seed),
    seed: opts.seed,
    spawnT: 8,
    chainPeak: 1,
    lastChain: 1,
    humChain: 0,
    sparkCount: 0,
    igniteCount: 0,
    nearMiss: 0,
    chainSamples: [],
    peakSamples: [],
    fx: [],
    floats: [],
    headless: !!opts.headless,
    didPromote: false,
    didSpark: false,
    didMatch: false,
    didBoost: false,
    didSlow: false,
    banner: "",
    bannerT: 0,
    paused: false,
    victoryIn: 0,
    idle: 0,
    hint: null,
    hintTax: 0,
    slow: 0,
  };
  if (opts.puzzle != null) buildPuzzle(game, opts.puzzle);
  else fillOpening(game);
  resolveMatches(game);
  return game;
}

function fillOpening(game: Game) {
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < COLS; c++) {
      const top = safeTop(game, c, r);
      const die = makeDie(game, facesWithTop(top, game.rng));
      die.hop = 0.4 + game.rng() * 0.4;
      game.board[r][c] = die;
    }
  }
}

function safeTop(game: Game, c: number, r: number) {
  const used = new Set<number>();
  for (const [dc, dr] of N4) {
    const n = game.board[r + dr]?.[c + dc];
    if (n) used.add(n.top);
  }
  const pref = [2, 2, 3, 3, 4].filter((v) => !used.has(v));
  return pref[Math.floor(game.rng() * pref.length)] ?? 2;
}

function f(top: number, north: number, east: number): Faces {
  return { top, bottom: 7 - top, north, south: 7 - north, east, west: 7 - east };
}

function put(game: Game, c: number, r: number, faces: Faces) {
  game.board[r][c] = makeDie(game, faces);
}

function buildPuzzle(game: Game, index: number) {
  const boards: Record<number, () => void> = {
    0: () => {
      put(game, 1, 0, f(2, 4, 1));
      put(game, 0, 0, f(4, 1, 2));
      put(game, 0, 1, f(5, 2, 3));
    },
    1: () => {
      put(game, 0, 0, f(3, 1, 2));
      put(game, 2, 0, f(3, 2, 1));
      put(game, 1, 0, f(4, 6, 1));
      put(game, 1, 1, f(6, 3, 4));
    },
    2: () => {
      put(game, 0, 0, f(2, 1, 3));
      put(game, 2, 0, f(2, 4, 1));
      put(game, 1, 0, f(4, 1, 2));
      put(game, 1, 1, f(5, 2, 4));
      put(game, 3, 0, f(4, 1, 2));
      put(game, 3, 1, f(6, 2, 3));
    },
    3: () => {
      put(game, 0, 0, f(2, 1, 3));
      put(game, 1, 0, f(2, 4, 1));
      put(game, 0, 1, f(4, 2, 6));
      put(game, 4, 0, f(1, 3, 2));
    },
    4: () => {
      put(game, 0, 0, f(4, 1, 2));
      put(game, 0, 1, f(5, 2, 5));
      put(game, 1, 0, f(2, 4, 1));
      put(game, 2, 0, f(4, 1, 2));
      put(game, 2, 1, f(6, 2, 4));
    },
    5: () => {
      put(game, 3, 0, f(2, 4, 1));
      put(game, 2, 0, f(6, 1, 3));
      put(game, 2, 1, f(6, 2, 3));
      put(game, 2, 2, f(6, 1, 4));
      put(game, 2, 3, f(6, 2, 1));
      put(game, 2, 4, f(5, 1, 3));
      put(game, 1, 0, f(4, 1, 5));
    },
    6: () => {
      put(game, 0, 0, f(1, 3, 2));
      put(game, 1, 0, f(4, 1, 2));
      put(game, 3, 0, f(4, 2, 1));
      put(game, 4, 0, f(4, 1, 3));
    },
    7: () => {
      put(game, 0, 0, f(2, 1, 3));
      put(game, 1, 0, f(2, 4, 1));
      put(game, 0, 1, f(6, 2, 3));
      put(game, 4, 0, f(1, 3, 2));
    },
    8: () => {
      put(game, 1, 0, f(2, 4, 1));
      put(game, 0, 0, f(4, 1, 2));
      put(game, 0, 1, f(5, 2, 3));
    },
    9: () => {
      put(game, 1, 0, f(2, 4, 1));
      put(game, 0, 0, f(4, 1, 2));
      put(game, 0, 1, f(5, 2, 3));
    },
    10: () => {
      put(game, 0, 0, f(4, 1, 2));
      put(game, 0, 1, f(5, 2, 5));
      put(game, 1, 0, f(2, 4, 1));
      put(game, 3, 0, f(2, 1, 3));
      put(game, 4, 0, f(4, 6, 1));
      put(game, 4, 1, f(6, 3, 2));
    },
    11: () => {
      put(game, 0, 0, f(1, 3, 2));
      put(game, 1, 0, f(4, 1, 2));
      put(game, 3, 0, f(4, 2, 1));
      put(game, 4, 0, f(4, 1, 3));
    },
    12: () => {
      put(game, 0, 0, f(3, 1, 2));
      put(game, 1, 0, f(3, 2, 1));
      put(game, 2, 0, f(5, 4, 1));
      put(game, 3, 0, f(3, 1, 2));
      put(game, 4, 0, f(3, 2, 6));
      put(game, 2, 1, f(1, 3, 2));
    },
  };
  boards[index]?.();
}

export function locate(game: Game, id: number): { c: number; r: number } | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (game.board[r][c]?.id === id) return { c, r };
    }
  }
  return null;
}

export function eachDie(game: Game, fn: (d: Die, c: number, r: number) => void) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = game.board[r][c];
      if (d) fn(d, c, r);
    }
  }
}

export function countDice(game: Game) {
  let n = 0;
  eachDie(game, () => n++);
  return n;
}

export function columnHeight(game: Game, c: number) {
  let n = 0;
  for (let r = 0; r < ROWS; r++) if (game.board[r][c]) n++;
  return n;
}

function pushFx(game: Game, fx: Fx) {
  if (game.headless) return;
  game.fx.push(fx);
  if (game.fx.length > 32) game.fx.shift();
}

function floatAt(game: Game, col: number, row: number, text: string, kind: FloatText["kind"]) {
  if (game.headless) return;
  game.floats.push({ col, row, text, life: 1.15, max: 1.15, kind });
  if (game.floats.length > 16) game.floats.shift();
}

function setBanner(game: Game, text: string) {
  game.banner = text;
  game.bannerT = 1.7;
}

function spendMove(game: Game) {
  game.movesUsed += 1;
  if (game.movesLeft != null) game.movesLeft = Math.max(0, game.movesLeft - 1);
}

function scaleScore(game: Game, pts: number) {
  if (game.hintTax <= 0) return pts;
  return Math.max(1, Math.round(pts * 0.5));
}

function touchPlay(game: Game) {
  game.idle = 0;
  game.hint = null;
}

export function tryRoll(game: Game, col: number, row: number, dir: Dir): boolean {
  if (game.over || game.paused || game.victoryIn > 0) return false;
  if (game.movesLeft === 0) return false;
  const die = game.board[row]?.[col];
  if (!die || die.state !== "idle") return false;
  const dc = dir === "E" ? 1 : dir === "W" ? -1 : 0;
  const dr = dir === "N" ? 1 : dir === "S" ? -1 : 0;
  const nc = col + dc;
  const nr = row + dr;
  if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return false;
  const other = game.board[nr][nc];
  if (other && other.state !== "idle") return false;

  const origins = new Map<number, { c: number; r: number }>();
  origins.set(die.id, { c: col, r: row });
  assignFaces(die, rollFaces(die, dir));
  die.flying = false;
  const moved = [die];
  if (other) {
    origins.set(other.id, { c: nc, r: nr });
    assignFaces(other, rollFaces(other, opposite(dir)));
    other.flying = false;
    game.board[row][col] = other;
    game.board[nr][nc] = die;
    moved.push(other);
  } else {
    game.board[row][col] = null;
    game.board[nr][nc] = die;
  }
  compact(game);
  for (const d of moved) {
    const p = locate(game, d.id);
    const o = origins.get(d.id);
    if (!p || !o) continue;
    d.animX = o.c - p.c;
    d.animY = o.r - p.r;
    d.rollP = 1;
    d.hop = 1;
  }
  spendMove(game);
  pushFx(game, { t: "roll" });
  if (game.hint && game.hint.id === die.id && game.hint.dir === dir) {
    game.hintTax = 8;
    setBanner(game, "HINT USED · HALF POINTS");
    floatAt(game, nc, Math.max(0, nr), "HALF", "danger");
  }
  touchPlay(game);
  onDiceRolled(game, moved.map((d) => d.id));
  return true;
}

export function siphon(game: Game, col: number): boolean {
  if (game.over || game.paused || game.victoryIn > 0) return false;
  if (col < 0 || col >= COLS) return false;
  game.siphonCol = col;
  if (!game.held) {
    if (game.movesLeft === 0) return false;
    let pick: { d: Die; r: number } | null = null;
    for (let r = 0; r < ROWS; r++) {
      const d = game.board[r][col];
      if (d && d.state === "idle" && !d.flying) {
        pick = { d, r };
        break;
      }
    }
    if (!pick) return false;
    game.board[pick.r][col] = null;
    pick.d.groupId = 0;
    pick.d.flying = false;
    game.held = pick.d;
    compact(game);
    spendMove(game);
    pushFx(game, { t: "suck" });
    setBanner(game, `CHAMBER · IMPACT ${pick.d.south}`);
    touchPlay(game);
    return true;
  }
  if (game.movesLeft === 0) return false;
  if (game.board[ROWS - 1][col]) return false;
  for (let r = ROWS - 1; r > 0; r--) game.board[r][col] = game.board[r - 1][col];
  const held = game.held;
  game.held = null;
  assignFaces(held, rollFaces(held, "N"));
  held.state = "idle";
  held.groupId = 0;
  held.flying = false;
  held.hop = 1;
  held.rollP = 1;
  held.animX = 0;
  held.animY = -0.8;
  game.board[0][col] = held;
  compact(game);
  const p = locate(game, held.id);
  if (p) {
    held.animY = -1 - p.r * 0.15;
  }
  spendMove(game);
  pushFx(game, { t: "fire" });
  touchPlay(game);
  onDiceRolled(game, [held.id]);
  return true;
}

export function dropNow(game: Game): boolean {
  if (game.over || game.paused || game.puzzle != null) return false;
  const col = pickSpawnCol(game);
  if (col == null) return false;
  spawnAt(game, col);
  game.score += 40;
  game.spawnT = worldOf(game.planet).spawn;
  floatAt(game, col, columnHeight(game, col) - 1, "+40 DROP", "ice");
  touchPlay(game);
  return true;
}

export function slowTime(game: Game): boolean {
  if (game.over || game.paused) return false;
  game.slow = Math.max(game.slow, 5);
  game.didSlow = true;
  setBanner(game, "TIME SLOW");
  pushFx(game, { t: "fuse" });
  touchPlay(game);
  return true;
}

export function afterburner(game: Game): boolean {
  if (game.over || game.paused) return false;
  const targets: number[] = [];
  let tallest = 0;
  let tallH = -1;
  for (let c = 0; c < COLS; c++) {
    const h = columnHeight(game, c);
    if (h > tallH) {
      tallH = h;
      tallest = c;
    }
    const col = game.cols[c];
    if (h > 0 && (col.lift > 0.12 || col.danger > 0.4 || col.vel < 0)) targets.push(c);
  }
  const cols = targets.length ? targets : tallH > 0 ? [tallest] : [];
  if (!cols.length || (!targets.length && game.puzzleGoal === "boost" && !game.didMatch)) {
    if (game.puzzleGoal === "boost") setBanner(game, "MATCH FIRST");
    return false;
  }
  kickColumns(game, cols, 78, 24, 1.15, 2);
  game.didBoost = true;
  setBanner(game, "AFTERBURNER");
  pushFx(game, { t: "stage2" });
  touchPlay(game);
  return true;
}

export function alchemist(game: Game): boolean {
  if (game.over || game.paused) return false;
  const pool: Die[] = [];
  eachDie(game, (d) => {
    if (d.state !== "idle" || d.top === 1) return;
    if (game.puzzle != null && d.top < 5) return;
    pool.push(d);
  });
  if (!pool.length) return false;
  const picked: number[] = [];
  const n = Math.min(3, pool.length);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(game.rng() * pool.length);
    const d = pool.splice(idx, 1)[0];
    assignFaces(d, game.puzzle != null ? f(1, 2, 6) : facesWithTop(1, game.rng));
    d.hop = 1;
    picked.push(d.id);
    const p = locate(game, d.id);
    if (p) floatAt(game, p.c, p.r, "1", "gold");
  }
  pushFx(game, { t: "spark" });
  onDiceRolled(game, picked);
  setBanner(game, "1-PIP ALCHEMIST");
  touchPlay(game);
  return true;
}

export function rescue(game: Game): boolean {
  if (game.over !== "overload") return false;
  game.over = null;
  for (let c = 0; c < COLS; c++) {
    game.cols[c].danger = 0;
    if (columnHeight(game, c) < ROWS) continue;
    for (let k = 0; k < 2; k++) {
      for (let r = ROWS - 1; r >= 0; r--) {
        const d = game.board[r][c];
        if (!d) continue;
        launchDie(game, d, c, r, 1, 0.55);
        break;
      }
    }
  }
  setBanner(game, "COIN RESCUE");
  return true;
}

function onDiceRolled(game: Game, ids: number[]) {
  compact(game);
  resolveSpark(game, ids);
  for (let pass = 0; pass < 4; pass++) {
    const before = `${game.groups.length}:${countDice(game)}:${game.didPromote}:${game.didSpark}`;
    resolveMatches(game);
    const after = `${game.groups.length}:${countDice(game)}:${game.didPromote}:${game.didSpark}`;
    if (before === after) break;
  }
  checkPuzzle(game);
}

export function compact(game: Game) {
  for (let c = 0; c < COLS; c++) {
    const flying: (Die | null)[] = Array(ROWS).fill(null);
    const grounded: Die[] = [];
    for (let r = 0; r < ROWS; r++) {
      const d = game.board[r][c];
      if (!d) continue;
      if (d.flying) flying[r] = d;
      else grounded.push(d);
    }
    let gi = 0;
    for (let r = 0; r < ROWS; r++) {
      if (flying[r]) {
        game.board[r][c] = flying[r];
        continue;
      }
      game.board[r][c] = gi < grounded.length ? grounded[gi++] : null;
    }
  }
}

function resolveSpark(game: Game, ids: number[]) {
  let trigger = false;
  for (const id of ids) {
    const d = findDie(game, id);
    if (!d || d.top !== 1 || d.state === "thrust") continue;
    const p = locate(game, id);
    if (!p) continue;
    for (const [dc, dr] of N4) {
      const n = game.board[p.r + dr]?.[p.c + dc];
      if (n && n.state === "sink") trigger = true;
    }
  }
  if (!trigger) return;
  const ones: Die[] = [];
  eachDie(game, (d) => {
    if (d.top === 1 && d.state !== "thrust") ones.push(d);
  });
  if (!ones.length) return;
  let group = game.groups.find((g) => g.spark);
  if (!group) {
    group = {
      id: ++game.nextGroup,
      value: 1,
      ids: [],
      fuse: 0.5,
      fuseMax: 0.5,
      chain: 1 + game.sparkCount,
      spark: true,
    };
    game.groups.push(group);
  } else {
    group.fuse = 0.5;
    group.fuseMax = 0.5;
    group.chain += 1;
  }
  for (const d of ones) {
    d.state = "sink";
    d.groupId = group.id;
    if (!group.ids.includes(d.id)) group.ids.push(d.id);
  }
  game.sparkCount += 1;
  game.didSpark = true;
  game.lastChain = group.chain;
  game.chainPeak = Math.max(game.chainPeak, group.chain);
  setBanner(game, "SPARK OVERDRIVE");
  pushFx(game, { t: "spark" });
  floatAt(game, 2, 5, "SPARK", "gold");
}

function resolveMatches(game: Game) {
  const seen = new Set<number>();
  const list: Die[] = [];
  eachDie(game, (d) => list.push(d));
  for (const d of list) {
    if (seen.has(d.id)) continue;
    if (!locate(game, d.id)) continue;
    if (d.state === "thrust") continue;
    if (d.top < 2 || d.top > 6) continue;
    const comp = flood(game, d);
    for (const c of comp) seen.add(c.id);
    if (comp.length < d.top) continue;
    const sinking = comp.filter((x) => x.state === "sink");
    const idle = comp.filter((x) => x.state === "idle");
    if (!sinking.length) formGroup(game, comp, d.top, false);
    else if (idle.length) absorb(game, sinking, idle);
    else {
      const g = game.groups.find((gr) => gr.id === sinking[0].groupId && !gr.spark);
      if (g) maybePromote(game, g);
    }
  }
}

function flood(game: Game, start: Die): Die[] {
  const value = start.top;
  const out: Die[] = [];
  const stack = [start];
  const seen = new Set<number>([start.id]);
  while (stack.length) {
    const d = stack.pop()!;
    const p = locate(game, d.id);
    if (!p) continue;
    out.push(d);
    for (const [dc, dr] of N4) {
      const n = game.board[p.r + dr]?.[p.c + dc];
      if (!n || seen.has(n.id)) continue;
      if (n.top !== value || n.state === "thrust") continue;
      seen.add(n.id);
      stack.push(n);
    }
  }
  return out;
}

function formGroup(game: Game, comp: Die[], value: number, spark: boolean) {
  const fuse = spark
    ? 0.5
    : game.puzzle != null
      ? 4.6
      : game.launched < 8
        ? 4.4
        : game.launched < 22
          ? 3.4
          : Math.max(1.7, 2.6 - game.planet * 0.06);
  const seconds = worldOf(game.planet).trait?.id === "long-fuse" ? fuse * 1.4 : fuse;
  const g: Group = {
    id: ++game.nextGroup,
    value,
    ids: comp.map((d) => d.id),
    fuse: seconds,
    fuseMax: seconds,
    chain: 1,
    spark,
  };
  for (const d of comp) {
    d.state = "sink";
    d.groupId = g.id;
  }
  game.groups.push(g);
  game.didMatch = true;
  game.lastChain = 1;
  setBanner(game, spark ? "SPARK" : `FUSE ${value}×${comp.length}`);
  pushFx(game, { t: "fuse" });
  maybePromote(game, g);
}

function absorb(game: Game, sinking: Die[], idle: Die[]) {
  const gids = new Set(sinking.map((s) => s.groupId));
  const groups = game.groups.filter((g) => gids.has(g.id) && !g.spark);
  if (!groups.length) {
    formGroup(game, [...sinking, ...idle], sinking[0].top, false);
    return;
  }
  groups.sort((a, b) => b.chain - a.chain);
  const primary = groups[0];
  for (const g of groups) {
    if (g === primary) continue;
    for (const id of g.ids) {
      const die = findDie(game, id);
      if (!die) continue;
      die.groupId = primary.id;
      if (!primary.ids.includes(id)) primary.ids.push(id);
    }
    game.groups = game.groups.filter((x) => x !== g);
  }
  for (const die of idle) {
    if (!locate(game, die.id)) continue;
    die.state = "sink";
    die.groupId = primary.id;
    if (!primary.ids.includes(die.id)) primary.ids.push(die.id);
  }
  primary.chain += 1;
  primary.fuse = game.puzzle != null ? 2.4 : game.launched < 8 ? 2.8 : game.launched < 22 ? 2.2 : Math.max(1.5, 1.8 - game.planet * 0.03);
  if (worldOf(game.planet).trait?.id === "long-fuse") primary.fuse *= 1.35;
  primary.fuseMax = primary.fuse;
  game.lastChain = primary.chain;
  game.chainPeak = Math.max(game.chainPeak, primary.chain);
  setBanner(game, `CHAIN ×${primary.chain}`);
  pushFx(game, { t: "absorb", chain: primary.chain });
  const p = locate(game, idle[0].id);
  if (p) floatAt(game, p.c, p.r, `×${primary.chain}`, "gold");
  maybePromote(game, primary);
}

function maybePromote(game: Game, g: Group) {
  if (g.spark) return;
  if (!game.groups.includes(g)) return;
  if (g.ids.length < g.value * 2) return;
  promote(game, g);
}

function promote(game: Game, g: Group) {
  const members = g.ids.map((id) => findDie(game, id)).filter((d): d is Die => !!d);
  if (!members.length) {
    game.groups = game.groups.filter((x) => x !== g);
    return;
  }
  let cx = 0;
  let cy = 0;
  const pos = new Map<number, { c: number; r: number }>();
  for (const d of members) {
    const p = locate(game, d.id);
    if (!p) continue;
    pos.set(d.id, p);
    cx += p.c;
    cy += p.r;
  }
  cx /= members.length;
  cy /= members.length;
  let best = members[0];
  let bestD = 99;
  for (const d of members) {
    const p = pos.get(d.id);
    if (!p) continue;
    const dist = Math.abs(p.c - cx) + Math.abs(p.r - cy) + p.r * 0.05;
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  const cols = new Set<number>();
  const cut = new Map<number, number>();
  for (const d of members) {
    const p = pos.get(d.id);
    if (!p) continue;
    cols.add(p.c);
    cut.set(p.c, Math.min(cut.get(p.c) ?? 99, p.r));
  }
  const crown = g.value === 6;
  const nextTop = crown ? 6 : g.value + 1;
  for (const d of members) {
    if (d === best) continue;
    erase(game, d);
  }
  assignFaces(best, facesWithTop(nextTop, game.rng));
  best.promoted = crown ? 2 : 1;
  best.state = "idle";
  best.groupId = 0;
  best.flying = false;
  best.hop = 1;
  game.groups = game.groups.filter((x) => x !== g);
  game.score += scaleScore(game, 280 * g.value * (crown ? 4 : 1));
  game.didPromote = true;
  const bp = locate(game, best.id);
  if (bp) floatAt(game, bp.c, bp.r, crown ? "SUPERNOVA" : `GOLD ${nextTop}`, "gold");
  setBanner(game, crown ? "SUPERNOVA CROWN" : `PROMOTED ${nextTop}`);
  pushFx(game, { t: "promote", crown });
  const goldRow = bp?.r ?? 0;
  const flyCols: { c: number; cut: number }[] = [];
  for (const c of cols) {
    const base = c === bp?.c ? goldRow : (cut.get(c) ?? 0);
    let any = false;
    for (let r = base + 1; r < ROWS; r++) {
      const d = game.board[r][c];
      if (d && d.id !== best.id) any = true;
    }
    if (any) flyCols.push({ c, cut: base });
  }
  if (flyCols.length) {
    shockwave(
      game,
      flyCols,
      168 * Math.pow(1.12, g.value) * worldOf(game.planet).thrust * (crown ? 1.45 : 1),
    );
  }
  checkPuzzle(game);
}

function shockwave(game: Game, cuts: { c: number; cut: number }[], raw: number) {
  beginFlight(game, cuts.map((x) => x.c));
  for (const { c, cut } of cuts) {
    const col = game.cols[c];
    let mass = 0;
    for (let r = cut + 1; r < ROWS; r++) {
      const d = game.board[r][c];
      if (!d || d.id === 0) continue;
      d.flying = true;
      mass += massOf(d);
    }
    if (mass <= 0) continue;
    const A = Math.min(ACC_CAP, (raw * (game.puzzle ? 1.4 : 1)) / mass);
    col.acc = Math.max(col.acc, A);
    col.burn = Math.max(col.burn, 0.95);
    col.vel += A * 0.28;
    col.chain = Math.max(col.chain, game.lastChain);
  }
}

function findDie(game: Game, id: number): Die | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = game.board[r][c];
      if (d?.id === id) return d;
    }
  }
  if (game.held?.id === id) return game.held;
  return null;
}

function erase(game: Game, die: Die) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (game.board[r][c]?.id === die.id) game.board[r][c] = null;
    }
  }
  for (const g of game.groups) g.ids = g.ids.filter((id) => id !== die.id);
  game.groups = game.groups.filter((g) => g.ids.length > 0);
}

function beginFlight(game: Game, cols: number[]) {
  const fresh = cols.filter((c) => !game.cols[c].igId);
  if (!fresh.length) return null;
  const ig: Ignition = { id: ++game.igSeq, peak: 0, fell: false, live: fresh.length };
  game.liveIgnitions.push(ig);
  game.igniteCount += 1;
  for (const c of fresh) {
    game.cols[c].igId = ig.id;
    game.cols[c].peak = 0;
  }
  return ig;
}

function igniteGroup(game: Game, g: Group) {
  game.groups = game.groups.filter((x) => x.id !== g.id);
  const dice = g.ids.map((id) => findDie(game, id)).filter((d): d is Die => !!d && !!locate(game, d.id));
  if (!g.spark && dice.length < g.value) return;
  if (!dice.length) return;
  const lowest = new Map<number, number>();
  const member = new Set(dice.map((d) => d.id));
  for (const d of dice) {
    const p = locate(game, d.id)!;
    lowest.set(p.c, Math.min(lowest.get(p.c) ?? 99, p.r));
  }
  let total = 0;
  let covered = 0;
  eachDie(game, (d, c, r) => {
    total++;
    const cut = lowest.get(c);
    if (cut != null && r >= cut) covered++;
  });
  const superT =
    game.puzzle != null && game.puzzleGoal === "clear" && covered === total && !game.held && total > 0;
  const spanned = [...lowest.keys()];
  const stageCols = spanned.filter((c) => game.cols[c].igId || game.cols[c].lift > 0.12);
  beginFlight(game, spanned);
  if (stageCols.length) pushFx(game, { t: "stage2" });
  game.chainSamples.push(g.chain);
  game.lastChain = g.chain;
  game.chainPeak = Math.max(game.chainPeak, g.chain);
  const pip = g.spark ? 1 : g.value;
  const raw =
    THRUST_BASE *
    Math.pow(1.2, pip - 2) *
    Math.pow(1.08, Math.max(0, dice.length - pip)) *
    (1 + 0.16 * Math.min(4, Math.max(0, g.chain - 1))) *
    worldOf(game.planet).thrust *
    (g.spark ? 1.35 : 1) *
    (game.puzzle != null && game.puzzleGoal !== "boost" ? 1.35 : 1);
  for (const c of spanned) {
    const cut = lowest.get(c)!;
    const col = game.cols[c];
    const stage2 = stageCols.includes(c);
    let mass = 0;
    for (let r = cut; r < ROWS; r++) {
      const d = game.board[r][c];
      if (!d) continue;
      d.flying = true;
      if (member.has(d.id)) {
        d.state = "thrust";
        d.groupId = 0;
      }
      mass += massOf(d);
    }
    if (mass <= 0) continue;
    let A = Math.min(ACC_CAP, raw / mass);
    if (stage2) A = Math.min(ACC_CAP, A * 1.7);
    if (superT) {
      col.vel = 22;
      col.acc = 48;
      col.burn = 1.2;
    } else if (stage2) {
      col.acc = Math.min(ACC_CAP, Math.max(col.acc, A));
      col.burn = Math.max(col.burn, 0.4) + 0.32;
      col.vel += Math.min(8, A * 0.28);
    } else {
      col.acc = A;
      col.burn = BURN_TIME;
      col.vel += A * 0.12;
    }
    col.chain = g.chain;
  }
  setBanner(game, stageCols.length ? `STAGE-2 ×${g.chain}` : g.spark ? "SPARK IGNITION" : "THRUST");
  pushFx(game, { t: "ignite", chain: g.chain, spark: g.spark });
}

function launchDie(game: Game, die: Die, col: number, row: number, chain: number, scoreMul = 1) {
  const pip = die.promoted === 2 ? 7 : die.top;
  const mult =
    (1 + 0.5 * Math.max(0, chain - 1)) *
    (1 + 0.12 * game.planet) *
    (die.promoted === 2 ? 2.5 : die.promoted === 1 ? 1.75 : 1) *
    scoreMul;
  const pay = worldOf(game.planet).trait?.id === "rich" ? 1.45 : 1;
  const pts = scaleScore(game, Math.round((50 + pip * 40) * mult * pay));
  game.score += pts;
  game.launched += 1;
  const minted = Math.round((die.promoted === 2 ? pip * 3 : die.promoted === 1 ? pip * 2 : pip) * pay);
  game.goldRun += minted;
  const prev = game.planet;
  game.planet = planetIndex(game.launched);
  const w = worldOf(game.planet);
  if (game.planet !== prev) setBanner(game, w.trait ? `${w.name} · ${w.trait.label}` : w.name);
  erase(game, die);
  pushFx(game, { t: "coin" });
  floatAt(game, col, Math.min(ROWS - 1, row), `+${pts}`, "mint");
  game.shake = Math.max(game.shake, 2.2);
}

function endFlight(game: Game, c: number, fell: boolean) {
  const col = game.cols[c];
  const peak = col.peak;
  const ig = game.liveIgnitions.find((x) => x.id === col.igId);
  col.igId = 0;
  col.vel = 0;
  col.lift = 0;
  col.burn = 0;
  col.acc = 0;
  col.peak = 0;
  if (fell && peak >= NEAR_ROW) {
    pushFx(game, { t: "stall" });
    game.shake = Math.max(game.shake, 10);
    setBanner(game, "STALL");
  } else if (fell && peak > 1.4) {
    game.shake = Math.max(game.shake, 4.5);
  }
  if (!ig) return;
  ig.peak = Math.max(ig.peak, peak);
  if (fell) ig.fell = true;
  ig.live = Math.max(0, ig.live - 1);
  if (ig.live === 0) {
    game.peakSamples.push(ig.peak);
    if (ig.fell && ig.peak >= NEAR_ROW) game.nearMiss += 1;
    game.liveIgnitions = game.liveIgnitions.filter((x) => x !== ig);
  }
}

function kickColumns(game: Game, cols: number[], raw: number, vel: number, burn: number, chain: number) {
  beginFlight(game, cols);
  for (const c of cols) {
    const col = game.cols[c];
    let mass = 0;
    for (let r = 0; r < ROWS; r++) {
      const d = game.board[r][c];
      if (!d) continue;
      d.flying = true;
      mass += massOf(d);
    }
    if (mass <= 0) continue;
    col.acc = Math.min(ACC_CAP, raw / Math.max(0.5, mass / 3));
    col.vel = Math.max(col.vel, vel);
    col.burn = Math.max(col.burn, burn);
    col.chain = chain;
  }
}

function pickSpawnCol(game: Game): number | null {
  const bag: number[] = [];
  for (let c = 0; c < COLS; c++) {
    const h = columnHeight(game, c);
    if (h >= ROWS) continue;
    const w = 1 + h * 2;
    for (let i = 0; i < w; i++) bag.push(c);
  }
  if (!bag.length) return null;
  return bag[Math.floor(game.rng() * bag.length)] ?? null;
}

function rollPip(game: Game) {
  const r = game.rng();
  const pick = (bag: number[]) => bag[Math.floor(r * bag.length)] ?? 2;
  if (game.launched < 10 && game.time < 80) return pick([1, 2, 2, 2, 3, 3, 3, 4]);
  const trait = worldOf(game.planet).trait?.id;
  if (trait === "spark") return pick([1, 1, 1, 2, 2, 3, 3, 4, 5]);
  if (trait === "heavy" || game.planet >= 8) return pick([2, 3, 4, 4, 5, 5, 5, 6, 6, 6]);
  if (game.planet <= 0) return pick([1, 2, 2, 3, 3, 3, 4, 4, 5]);
  if (game.planet === 1) return pick([1, 2, 2, 3, 3, 4, 4, 5, 5, 6]);
  if (game.planet < 4) return pick([1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  return pick([1, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
}

function spawnAt(game: Game, col: number) {
  let row = -1;
  for (let r = 0; r < ROWS; r++) {
    if (!game.board[r][col]) {
      row = r;
      break;
    }
  }
  if (row < 0) return;
  const die = makeDie(game, facesWithTop(rollPip(game), game.rng));
  die.hop = 1;
  game.board[row][col] = die;
  onDiceRolled(game, [die.id]);
}

const HINT_WORD: Record<Dir, string> = { N: "up", S: "down", W: "left", E: "right" };

export function findHint(game: Game): { id: number; dir: Dir; text: string } | null {
  const box: { best: { id: number; dir: Dir; score: number } | null } = { best: null };
  eachDie(game, (die, c, r) => {
    if (die.state !== "idle" || die.flying) return;
    for (const dir of ["N", "S", "E", "W"] as Dir[]) {
      const dc = dir === "E" ? 1 : dir === "W" ? -1 : 0;
      const dr = dir === "N" ? 1 : dir === "S" ? -1 : 0;
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const other = game.board[nr][nc];
      if (other && (other.state !== "idle" || other.flying)) continue;
      const top = rollFaces(die, dir).top;
      let matches = 0;
      for (const [dx, dy] of N4) {
        const ac = nc + dx;
        const ar = nr + dy;
        if (ac === c && ar === r) {
          if (other && rollFaces(other, opposite(dir)).top === top) matches += 1;
          continue;
        }
        const n = game.board[ar]?.[ac];
        if (n && n.id !== die.id && n.top === top && n.state !== "thrust") matches += 1;
      }
      const score = matches * 5 + (top <= 3 ? 1 : 0);
      if (matches > 0 && (!box.best || score > box.best.score)) box.best = { id: die.id, dir, score };
    }
  });
  const best = box.best;
  if (!best) return null;
  const word = HINT_WORD[best.dir];
  return {
    id: best.id,
    dir: best.dir,
    text: `Hint: swipe this die ${word}. Take it and the points are halved.`,
  };
}

export function step(game: Game, dt: number) {
  if (game.over || game.paused) return;
  const real = Math.min(0.05, Math.max(0, dt));
  if (game.slow > 0) game.slow = Math.max(0, game.slow - real);
  const h = game.slow > 0 ? real * 0.35 : real;
  game.time += h;
  game.shake = Math.max(0, game.shake - h * 14);
  game.bannerT = Math.max(0, game.bannerT - h);
  for (const fl of game.floats) fl.life -= h;
  if (!game.headless) game.floats = game.floats.filter((fl) => fl.life > 0);

  eachDie(game, (d) => {
    if (d.rollP > 0) d.rollP = Math.max(0, d.rollP - h / 0.16);
    if (d.hop > 0) d.hop = Math.max(0, d.hop - h * 3.2);
  });

  const G0 = GRAV * worldOf(game.planet).g;
  for (let c = 0; c < COLS; c++) {
    const col = game.cols[c];
    let flying = false;
    for (let r = 0; r < ROWS; r++) if (game.board[r][c]?.flying) flying = true;
    if (!flying) {
      if (col.igId) endFlight(game, c, false);
      col.vel = 0;
      col.lift = 0;
      col.burn = 0;
      col.acc = 0;
      if (game.puzzle == null && game.time >= 20 && columnHeight(game, c) >= ROWS) col.danger += h;
      else col.danger = Math.max(0, col.danger - h * 0.8);
      let limit = game.launched < 8 ? 7 : game.launched < 22 ? 5.5 : Math.max(3.2, 4 - game.planet * 0.06);
      if (worldOf(game.planet).trait?.id === "crush") limit = Math.max(2.5, limit * 0.7);
      if (col.danger >= limit && !game.over) {
        game.over = "overload";
        setBanner(game, "CORE OVERLOAD");
        pushFx(game, { t: "overload" });
        game.shake = 14;
      }
      continue;
    }
    col.danger = 0;
    if (col.burn > 0) {
      col.vel += (col.acc - G0) * h;
      col.burn -= h;
    } else {
      col.vel -= G0 * h;
    }
    col.lift += col.vel * h;
    if (col.lift < 0) col.lift = 0;
    if (col.lift <= 0 && col.vel < 0) col.vel = col.burn > 0 ? 0 : col.vel;

    let maxVis = 0;
    for (let r = 0; r < ROWS; r++) {
      const d = game.board[r][c];
      if (d?.flying) maxVis = Math.max(maxVis, r + col.lift);
    }
    col.peak = Math.max(col.peak, maxVis);
    const ig = game.liveIgnitions.find((x) => x.id === col.igId);
    if (ig) ig.peak = Math.max(ig.peak, col.peak);

    for (let r = ROWS - 1; r >= 0; r--) {
      const d = game.board[r][c];
      if (!d?.flying) continue;
      if (r + col.lift >= ORBIT) launchDie(game, d, c, r, col.chain);
    }

    if (col.burn <= 0) {
      let flameout = false;
      for (let r = 0; r < ROWS; r++) {
        const d = game.board[r][c];
        if (d?.flying && d.state === "thrust") {
          d.state = "idle";
          flameout = true;
        }
      }
      if (flameout) pushFx(game, { t: "fizzle" });
    }

    let still = false;
    for (let r = 0; r < ROWS; r++) if (game.board[r][c]?.flying) still = true;
    if (!still) {
      endFlight(game, c, false);
      continue;
    }
    if (col.lift <= 0 && col.vel <= 0 && col.burn <= 0) {
      for (let r = 0; r < ROWS; r++) {
        const d = game.board[r][c];
        if (!d?.flying) continue;
        d.flying = false;
        if (d.state === "thrust") d.state = "idle";
      }
      endFlight(game, c, true);
    }
  }

  compact(game);

  for (let i = game.groups.length - 1; i >= 0; i--) {
    const g = game.groups[i];
    if (!g) continue;
    g.fuse -= h;
    if (g.fuse <= 0) igniteGroup(game, g);
  }

  let hum = 0;
  for (const g of game.groups) hum = Math.max(hum, g.chain);
  game.humChain = hum;

  const teachHint = game.puzzleGoal === "hint";
  if ((game.puzzle == null || teachHint) && !game.paused && !game.over) {
    if (game.hintTax > 0) game.hintTax = Math.max(0, game.hintTax - h);
    game.idle += h;
    if (game.hint && !locate(game, game.hint.id)) game.hint = null;
    if (game.idle >= 5 && !game.hint) game.hint = findHint(game);
  }

  if (game.puzzle == null) {
    game.spawnT -= h;
    if (game.spawnT <= 0) {
      const cadence =
        worldOf(game.planet).spawn * Math.max(0.72, 1 - game.time / 320) * (0.92 + game.rng() * 0.16);
      game.spawnT = cadence;
      const col = pickSpawnCol(game);
      if (col != null) spawnAt(game, col);
      if (
        (worldOf(game.planet).trait?.id === "storm" && game.launched >= 12 && game.rng() < 0.5) ||
        (game.time > 110 && game.launched >= 16 && game.rng() < 0.28)
      ) {
        const extra = pickSpawnCol(game);
        if (extra != null) spawnAt(game, extra);
      }
    }
  }

  checkPuzzle(game);
  if (game.victoryIn > 0) {
    game.victoryIn -= h;
    if (game.victoryIn <= 0) game.over = "puzzle-win";
  }
}

function anyFlying(game: Game) {
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) if (game.board[r][c]?.flying) return true;
  }
  return false;
}

function armWin(game: Game) {
  if (game.over || game.victoryIn > 0) return;
  game.victoryIn = game.puzzleGoal === "spark" ? 1.55 : game.puzzleGoal === "clear" ? 0.45 : 1.15;
  pushFx(game, { t: "win" });
}

function checkPuzzle(game: Game) {
  if (game.puzzle == null || game.over || game.victoryIn > 0) return;
  if (game.puzzleGoal === "promote" && game.didPromote) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "spark" && game.didSpark) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "match" && game.didMatch) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "launch" && game.launched >= (PUZZLES[game.puzzle].need ?? 1)) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "chain" && game.chainPeak >= 2) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "boost" && game.didBoost && game.launched >= 1) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "slow" && game.didSlow && game.didMatch) {
    armWin(game);
    return;
  }
  if (game.puzzleGoal === "hint" && game.hintTax > 0) {
    armWin(game);
    return;
  }
  const dice = countDice(game);
  if (game.puzzleGoal === "clear" && dice === 0 && !game.held) {
    armWin(game);
    return;
  }
  const busy = game.groups.length > 0 || anyFlying(game);
  if (game.movesLeft === 0 && !busy) {
    if (!(dice === 0 && !game.held)) game.over = "puzzle-fail";
  }
}

export function maxDanger(game: Game) {
  let m = 0;
  for (const c of game.cols) m = Math.max(m, c.danger);
  return m;
}

export function emojiReceipt(game: Game) {
  const avg =
    game.chainSamples.length > 0
      ? game.chainSamples.reduce((a, b) => a + b, 0) / game.chainSamples.length
      : 0;
  const near = game.igniteCount ? Math.round((game.nearMiss / game.igniteCount) * 100) : 0;
  const planet = worldOf(game.planet).name;
  return [
    "🜂 PIP THRUST",
    `🪐 ${planet}`,
    `✦ ${game.score}`,
    `🚀 ${game.launched} launched`,
    `⏱ ${Math.round(game.time)}s`,
    `⛓ ×${avg.toFixed(1)} chain`,
    `⚡ ${game.sparkCount} sparks`,
    `⚠ ${near}% near-miss`,
    `🎲 ${game.seed}`,
    game.mode === "steam" ? "ARCADE" : "SAGA",
  ].join("\n");
}

export function boardString(game: Game) {
  const lines: string[] = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    const cells: string[] = [];
    for (let c = 0; c < COLS; c++) {
      const d = game.board[r][c];
      cells.push(d ? `${d.top}${d.state === "sink" ? "s" : d.state === "thrust" ? "t" : ""}` : "·");
    }
    lines.push(cells.join(" "));
  }
  if (game.held) lines.push(`held top${game.held.top} south${game.held.south}`);
  return lines.join("\n");
}

type VCell = { top: number; lock: boolean } | null;

function snapshotGrid(game: Game): VCell[][] {
  const g: VCell[][] = Array.from({ length: ROWS }, () => Array<VCell>(COLS).fill(null));
  eachDie(game, (d, c, r) => {
    g[r][c] = { top: d.top, lock: d.state !== "idle" || d.flying };
  });
  return g;
}

function virtCompact(g: VCell[][]) {
  for (let c = 0; c < COLS; c++) {
    const lock: VCell[] = Array(ROWS).fill(null);
    const free: VCell[] = [];
    for (let r = 0; r < ROWS; r++) {
      const cell = g[r][c];
      if (!cell) continue;
      if (cell.lock) lock[r] = cell;
      else free.push(cell);
    }
    let fi = 0;
    for (let r = 0; r < ROWS; r++) {
      if (lock[r]) g[r][c] = lock[r];
      else g[r][c] = fi < free.length ? free[fi++] : null;
    }
  }
}

function virtScore(g: VCell[][]) {
  let score = 0;
  const seen = new Set<string>();
  const key = (c: number, r: number) => `${c},${r}`;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const start = g[r][c];
      if (!start || start.top < 2 || seen.has(key(c, r))) continue;
      const stack = [[c, r]];
      seen.add(key(c, r));
      let n = 0;
      let sinks = 0;
      let idles = 0;
      while (stack.length) {
        const [cc, rr] = stack.pop()!;
        n++;
        const cell = g[rr][cc];
        if (cell?.lock) sinks++;
        else idles++;
        for (const [dc, dr] of N4) {
          const nc = cc + dc;
          const nr = rr + dr;
          const nxt = g[nr]?.[nc];
          if (!nxt || nxt.top !== start.top || seen.has(key(nc, nr))) continue;
          seen.add(key(nc, nr));
          stack.push([nc, nr]);
        }
      }
      if (n >= start.top && start.top >= 2) {
        score += 90 + n * 14;
        if (n >= start.top * 2) score += 80;
        if (sinks > 0 && idles > 0) score += 70;
      }
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = g[r][c];
      if (!cell || cell.top !== 1 || cell.lock) continue;
      for (const [dc, dr] of N4) {
        const n = g[r + dr]?.[c + dc];
        if (n?.lock) score += 120;
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    let h = 0;
    for (let r = 0; r < ROWS; r++) if (g[r][c]) h++;
    if (h >= 7) score -= 55;
    else if (h === 6) score -= 18;
    else if (h === 5) score -= 6;
  }
  return score;
}

function previewRoll(game: Game, col: number, row: number, dir: Dir): VCell[][] | null {
  const die = game.board[row][col];
  if (!die || die.state !== "idle" || die.flying) return null;
  const dc = dir === "E" ? 1 : dir === "W" ? -1 : 0;
  const dr = dir === "N" ? 1 : dir === "S" ? -1 : 0;
  const nc = col + dc;
  const nr = row + dr;
  if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return null;
  const other = game.board[nr][nc];
  if (other && (other.state !== "idle" || other.flying)) return null;
  const g = snapshotGrid(game);
  const t1 = rollFaces(die, dir).top;
  if (other) {
    const t2 = rollFaces(other, opposite(dir)).top;
    g[row][col] = { top: t2, lock: false };
    g[nr][nc] = { top: t1, lock: false };
  } else {
    g[row][col] = null;
    g[nr][nc] = { top: t1, lock: false };
  }
  virtCompact(g);
  return g;
}

function previewFire(game: Game, col: number): VCell[][] | null {
  if (!game.held) return null;
  if (columnHeight(game, col) >= ROWS) return null;
  const g = snapshotGrid(game);
  for (let r = ROWS - 1; r > 0; r--) g[r][col] = g[r - 1][col];
  g[0][col] = { top: game.held.south, lock: false };
  virtCompact(g);
  return g;
}

export function botAct(game: Game): boolean {
  if (game.over || game.paused) return false;
  if (game.movesLeft === 0) return false;
  const dirs: Dir[] = ["N", "S", "E", "W"];
  type Act = { score: number; run: () => boolean };
  const acts: Act[] = [];
  const base = virtScore(snapshotGrid(game));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!game.board[r][c]) continue;
      for (const d of dirs) {
        const next = previewRoll(game, c, r, d);
        if (!next) continue;
        const delta = virtScore(next) - base;
        const cc = c;
        const rr = r;
        const dir = d;
        acts.push({ score: delta + game.rng() * 1.5, run: () => tryRoll(game, cc, rr, dir) });
      }
    }
  }
  if (!game.held) {
    for (let c = 0; c < COLS; c++) {
      const h = columnHeight(game, c);
      let bottomIdle = false;
      for (let r = 0; r < ROWS; r++) {
        const d = game.board[r][c];
        if (d && d.state === "idle" && !d.flying) {
          bottomIdle = true;
          break;
        }
      }
      if (!bottomIdle) continue;
      const pressure = h >= 6 ? 36 : h >= 5 ? 8 : -6;
      const cc = c;
      acts.push({ score: pressure + game.rng(), run: () => siphon(game, cc) });
    }
  } else {
    for (let c = 0; c < COLS; c++) {
      const next = previewFire(game, c);
      if (!next) continue;
      const delta = virtScore(next) - base;
      const cc = c;
      acts.push({ score: delta + 4 + game.rng(), run: () => siphon(game, cc) });
    }
  }
  if (!acts.length) return false;
  acts.sort((a, b) => b.score - a.score);
  if (game.rng() < 0.14 && acts.length > 1) {
    const pick = acts[Math.floor(game.rng() * Math.min(4, acts.length))];
    return pick.run();
  }
  if (acts[0].score < 4) {
    const tall = [...Array(COLS).keys()].sort((a, b) => columnHeight(game, b) - columnHeight(game, a))[0];
    if (!game.held && columnHeight(game, tall) >= 6) return siphon(game, tall);
    if (acts[0].score < -2 && game.rng() < 0.5) return false;
  }
  return acts[0].run();
}

export type SimRow = {
  time: number;
  launched: number;
  planet: number;
  nearMiss: number;
  ignite: number;
  spark: number;
  chains: number[];
  peaks: number[];
  score: number;
  over: OverReason | null;
};

export function simulateOne(seed: number, mode: Mode = "steam"): SimRow {
  const game = createGame({ mode, seed, headless: true });
  let botIn = 0.15;
  let guard = 0;
  while (!game.over && game.time < 150 && guard < 8000) {
    step(game, 1 / 20);
    botIn -= 1 / 20;
    if (botIn <= 0) {
      botAct(game);
      botIn = 0.42;
    }
    guard++;
  }
  return {
    time: game.time,
    launched: game.launched,
    planet: game.planet,
    nearMiss: game.nearMiss,
    ignite: game.igniteCount,
    spark: game.sparkCount,
    chains: game.chainSamples,
    peaks: game.peakSamples,
    score: game.score,
    over: game.over,
  };
}

export function median(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function summarize(rows: SimRow[]) {
  const ign = rows.reduce((a, r) => a + r.ignite, 0);
  const near = rows.reduce((a, r) => a + r.nearMiss, 0);
  const sparks = rows.reduce((a, r) => a + r.spark, 0);
  const chains = rows.flatMap((r) => r.chains);
  const peaks = rows.flatMap((r) => r.peaks);
  const sparkGames = rows.filter((r) => r.spark > 0).length;
  const ended = rows.filter((r) => r.over === "overload").length;
  const medPlanet = median(rows.map((r) => r.planet));
  const peakHi = peaks.filter((p) => p >= NEAR_ROW).length;
  return {
    games: rows.length,
    ended,
    medianTime: median(rows.map((r) => r.time)),
    medianLaunched: median(rows.map((r) => r.launched)),
    medianPlanet: medPlanet,
    planetName: worldOf(Math.round(medPlanet)).name,
    nearPct: ign ? (near / ign) * 100 : 0,
    peakMed: median(peaks),
    peakTopFrac: peaks.length ? peakHi / peaks.length : 0,
    avgChain: chains.length ? chains.reduce((a, b) => a + b, 0) / chains.length : 0,
    sparkRate: rows.length ? sparkGames / rows.length : 0,
    sparksPerGame: rows.length ? sparks / rows.length : 0,
    ignites: ign,
    near,
  };
}

export function selfCheck(): string[] {
  const errors: string[] = [];
  if (ORIENTS.length < 24) errors.push(`orientations ${ORIENTS.length}`);
  for (const o of ORIENTS) {
    if (o.top + o.bottom !== 7 || o.north + o.south !== 7 || o.east + o.west !== 7) {
      errors.push(`bad opposite ${faceKey(o)}`);
    }
  }
  for (let top = 1; top <= 6; top++) {
    if (!ORIENTS.some((o) => o.top === top)) errors.push(`missing top ${top}`);
  }
  const sample = CANON;
  const n = rollFaces(sample, "N");
  if (n.top !== sample.south || n.east !== sample.east) errors.push("north roll");
  const s = rollFaces(sample, "S");
  if (s.top !== sample.north) errors.push("south roll");
  const e = rollFaces(sample, "E");
  if (e.top !== sample.west || e.east !== sample.top) errors.push("east roll");
  const w = rollFaces(sample, "W");
  if (w.top !== sample.east || w.west !== sample.top) errors.push("west roll");
  return errors;
}
