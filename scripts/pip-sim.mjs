import {
  PUZZLES,
  createGame,
  tryRoll,
  siphon,
  step,
  afterburner,
  alchemist,
  slowTime,
  locate,
} from "../src/game/logic.ts";

function settle(g, n = 8) {
  for (let i = 0; i < n; i++) step(g, 0.05);
}

function play(idx, act) {
  const g = createGame({ mode: "f2p", seed: 3, puzzle: idx });
  settle(g);
  const err = act(g);
  for (let i = 0; i < 700 && !g.over; i++) step(g, 0.05);
  const ok = g.over === "puzzle-win" && !err;
  if (!ok) console.log("FAIL", idx, PUZZLES[idx].name, g.over, err ?? "");
  return ok;
}

const lessons = [
  play(0, (g) => (tryRoll(g, 0, 1, "S") ? "" : "miss")),
  play(1, (g) => (tryRoll(g, 1, 1, "S") ? "" : "miss")),
  play(2, (g) => {
    if (!tryRoll(g, 1, 1, "S")) return "a";
    settle(g, 6);
    return tryRoll(g, 3, 1, "S") ? "" : "b";
  }),
  play(3, (g) => (tryRoll(g, 0, 1, "E") ? "" : "miss")),
  play(4, (g) => {
    if (!tryRoll(g, 0, 1, "E")) return "a";
    settle(g, 6);
    return tryRoll(g, 2, 1, "S") ? "" : "b";
  }),
  play(5, (g) => {
    if (!tryRoll(g, 1, 0, "E")) return "roll";
    settle(g, 40);
    return afterburner(g) ? "" : "boost";
  }),
  play(6, (g) => (siphon(g, 0) && siphon(g, 2) ? "" : "siphon")),
  play(7, (g) => (alchemist(g) ? "" : "face")),
  play(8, (g) => (slowTime(g) && tryRoll(g, 0, 1, "S") ? "" : "slow")),
  play(9, (g) => {
    for (let i = 0; i < 160 && !g.hint; i++) step(g, 0.05);
    if (!g.hint) return "no hint";
    const p = locate(g, g.hint.id);
    return p && tryRoll(g, p.c, p.r, g.hint.dir) ? "" : "take";
  }),
  play(10, (g) => {
    if (!tryRoll(g, 0, 1, "E")) return "a";
    settle(g, 8);
    return tryRoll(g, 4, 1, "W") ? "" : "b";
  }),
];

if (lessons.every(Boolean)) console.log("11 lessons pass");
else process.exit(1);
