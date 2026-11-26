import {
  selfCheck,
  createGame,
  tryRoll,
  siphon,
  step,
  simulateOne,
  summarize,
} from "../src/game/logic.ts";

const errors = selfCheck();
if (errors.length) console.log("selfCheck", errors);

function solve(idx, fn) {
  const g = createGame({ mode: "steam", seed: 1, puzzle: idx });
  fn(g);
  for (let i = 0; i < 220 && !g.over; i++) step(g, 0.05);
  return `${idx}:${g.over ?? "playing"}`;
}
console.log(
  [
    solve(0, (g) => tryRoll(g, 4, 0, "W")),
    solve(1, (g) => {
      siphon(g, 0);
      siphon(g, 2);
    }),
    solve(2, (g) => tryRoll(g, 2, 0, "N")),
    solve(3, (g) => tryRoll(g, 2, 0, "N")),
    solve(4, (g) => {
      siphon(g, 0);
      siphon(g, 2);
    }),
  ].join(" "),
);

const rows = [];
for (let i = 0; i < 24; i++) rows.push(simulateOne(2000 + i, "steam"));
console.log(summarize(rows));
