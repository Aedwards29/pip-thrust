import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { ArcadeAudio } from "@/game/audio";
import {
  burst,
  drawBoard,
  hitDie,
  hitSiphon,
  stepParticles,
  type Layout,
  type Particle,
} from "@/game/draw";
import {
  worldOf,
  PUZZLES,
  afterburner,
  alchemist,
  createGame,
  dailySeed,
  dropNow,
  emojiReceipt,
  locate,
  maxDanger,
  rescue,
  simulateOne,
  siphon,
  slowTime,
  step,
  summarize,
  tryRoll,
  type Dir,
  type Game,
  type Mode,
  type SimRow,
} from "@/game/logic";

type Save = {
  bank: number;
  best: number;
  mute: boolean;
  mode: Mode;
  dailyBest: number;
  dailyKey: string;
};

const SAVE_KEY = "pip-thrust-v1";

function loadSave(): Save {
  const blank: Save = { bank: 120, best: 0, mute: false, mode: "f2p", dailyBest: 0, dailyKey: "" };
  if (typeof window === "undefined") return blank;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return blank;
    const parsed = JSON.parse(raw) as Partial<Save>;
    return { ...blank, ...parsed, mode: parsed.mode === "steam" ? "steam" : "f2p" };
  } catch {
    return blank;
  }
}

function storeSave(save: Save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

type Hud = {
  score: number;
  best: number;
  launched: number;
  planet: number;
  chain: number;
  bank: number;
  goldRun: number;
  mode: Mode;
  impact: number | null;
  moves: number | null;
  puzzle: number | null;
  danger: number;
  over: Game["over"];
  seed: number;
  time: number;
  siphon: number;
  readout: string;
  slow: number;
};

function readoutFor(game: Game, selected: number | null) {
  const die = selected ? findSelected(game, selected) : null;
  const d = die ?? firstIdle(game);
  if (!d) return "Swipe any die. The number on that edge is the face that lands.";
  return `Swipe up lands ${d.south} · down ${d.north} · left ${d.east} · right ${d.west}`;
}

function findSelected(game: Game, id: number) {
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (game.board[r][c]?.id === id) return game.board[r][c];
  return null;
}

function firstIdle(game: Game) {
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
    const d = game.board[r][c];
    if (d && d.state === "idle") return d;
  }
  return null;
}

function hudOf(game: Game, save: Save, selected: number | null): Hud {
  const planet = game.planet;
  return {
    score: game.score,
    best: Math.max(save.best, game.score),
    launched: game.launched,
    planet,
    chain: Math.max(game.lastChain, game.humChain),
    bank: save.bank,
    goldRun: game.goldRun,
    mode: game.mode,
    impact: game.held ? game.held.south : null,
    moves: game.movesLeft,
    puzzle: game.puzzle,
    danger: maxDanger(game),
    over: game.over,
    seed: game.seed,
    time: game.time,
    siphon: game.siphonCol,
    readout: game.puzzle != null ? PUZZLES[game.puzzle].brief : (game.hint?.text ?? readoutFor(game, selected)),
    slow: game.slow,
  };
}

const LESSON_COUNT = PUZZLES.filter((p) => p.kind === "lesson").length;

export function PipThrust() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const audioRef = useRef<ArcadeAudio | null>(null);
  const saveRef = useRef<Save>(loadSave());
  const seenGold = useRef(0);
  const selectedRef = useRef<number | null>(null);
  const phaseRef = useRef<"boot" | "play">("boot");
  const particles = useRef<Particle[]>([]);
  const layoutRef = useRef<Layout | null>(null);
  const reduceRef = useRef(false);
  const pointer = useRef<{ x: number; y: number; c: number; r: number; id: number } | null>(null);

  const [phase, setPhase] = useState<"boot" | "play">("boot");
  const [mode, setMode] = useState<Mode>(saveRef.current.mode);
  const [mute, setMute] = useState(saveRef.current.mute);
  const [hud, setHud] = useState<Hud | null>(null);
  const [copied, setCopied] = useState(false);
  const [sim, setSim] = useState<{ running: boolean; done: number; summary: ReturnType<typeof summarize> | null }>({
    running: false,
    done: 0,
    summary: null,
  });
  const simAbort = useRef(false);

  function persist(next?: Partial<Save>) {
    saveRef.current = { ...saveRef.current, ...next };
    storeSave(saveRef.current);
  }

  function mint(game: Game) {
    if (game.mode !== "f2p") return;
    const delta = game.goldRun - seenGold.current;
    if (delta > 0) {
      seenGold.current = game.goldRun;
      persist({ bank: saveRef.current.bank + delta, best: Math.max(saveRef.current.best, game.score) });
    } else if (game.score > saveRef.current.best) {
      persist({ best: game.score });
    }
  }

  function spend(cost: number) {
    if (saveRef.current.mode !== "f2p") return false;
    if (saveRef.current.bank < cost) return false;
    persist({ bank: saveRef.current.bank - cost });
    return true;
  }

  function bootGame() {
    gameRef.current = createGame({ mode: "steam", seed: 7, headless: false });
    gameRef.current.paused = true;
    selectedRef.current = null;
  }

  function startRun(puzzle: number | null) {
    audioRef.current ??= new ArcadeAudio();
    audioRef.current.unlock();
    audioRef.current.setMuted(saveRef.current.mute);
    if (puzzle != null && PUZZLES[puzzle]?.kind === "lesson" && saveRef.current.bank < 120) {
      persist({ bank: 120 });
    }
    const seed = puzzle != null ? 4100 + puzzle : mode === "steam" ? dailySeed() : (Date.now() & 0xfffffff) ^ 0x9e3779b9;
    const game = createGame({ mode, seed, puzzle });
    seenGold.current = 0;
    gameRef.current = game;
    selectedRef.current = firstIdle(game)?.id ?? null;
    phaseRef.current = "play";
    setPhase("play");
    setHud(hudOf(game, saveRef.current, selectedRef.current));
  }

  useEffect(() => {
    bootGame();
    reduceRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    let fittedW = -1;
    let fittedH = -1;

    const fit = () => {
      const parent = canvas.parentElement;
      if (!parent) return { w: 300, h: 480 };
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      if (w !== fittedW || h !== fittedH) {
        fittedW = w;
        fittedH = h;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.floor(w * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { w, h };
    };

    const resize = new ResizeObserver(() => fit());
    if (canvas.parentElement) resize.observe(canvas.parentElement);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const size = fit();
      const game = gameRef.current;
      if (game && phaseRef.current === "play") {
        const hidden = document.hidden;
        if (hidden) game.paused = true;
        if (!game.paused) step(game, dt);
        mint(game);
        const audio = audioRef.current;
        if (audio) {
          const batch = game.fx.splice(0, game.fx.length);
          for (const fx of batch) {
            audio.play(fx);
            const layout = layoutRef.current;
            const x = layout ? layout.ox + layout.cell * 2.5 : size.w / 2;
            const y = layout ? layout.gate + 8 : 40;
            if (fx.t === "coin") burst(particles.current, x, y, "coin", 8);
            else if (fx.t === "ignite" || fx.t === "stage2") burst(particles.current, x, size.h * 0.45, "ember", 16);
            else if (fx.t === "stall" || fx.t === "fizzle") burst(particles.current, x, size.h * 0.28, "smoke", 10);
            else if (fx.t === "spark" || fx.t === "promote") burst(particles.current, x, size.h * 0.4, "spark", 14);
          }
          audio.setHum(game.groups.length > 0 && !game.paused, game.humChain);
        }
        if (now - hudAt > 120) {
          hudAt = now;
          setHud(hudOf(game, saveRef.current, selectedRef.current));
        }
      } else {
        audioRef.current?.setHum(false, 0);
      }
      stepParticles(particles.current, dt);
      if (game) {
        layoutRef.current = drawBoard(
          ctx,
          size.w,
          size.h,
          game,
          selectedRef.current,
          particles.current,
          now / 1000,
          reduceRef.current,
        );
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const game = gameRef.current;
      if (!game || phaseRef.current !== "play") return;
      if (e.key === "Escape") {
        game.paused = !game.paused;
        setHud(hudOf(game, saveRef.current, selectedRef.current));
        return;
      }
      if (e.key === "m" || e.key === "M") {
        const next = !saveRef.current.mute;
        persist({ mute: next });
        setMute(next);
        audioRef.current?.setMuted(next);
        return;
      }
      const dir =
        e.key === "ArrowUp" ? "N" : e.key === "ArrowDown" ? "S" : e.key === "ArrowLeft" ? "W" : e.key === "ArrowRight" ? "E" : null;
      if (dir) {
        e.preventDefault();
        const sel = selectedRef.current ? locate(game, selectedRef.current) : null;
        const die = sel ? game.board[sel.r][sel.c] : firstIdle(game);
        const pos = die ? locate(game, die.id) : null;
        if (pos && tryRoll(game, pos.c, pos.r, dir as Dir)) {
          selectedRef.current = die?.id ?? null;
          setHud(hudOf(game, saveRef.current, selectedRef.current));
        }
      }
      if (e.key >= "1" && e.key <= "5") {
        siphon(game, Number(e.key) - 1);
        setHud(hudOf(game, saveRef.current, selectedRef.current));
      }
      if (e.key === " ") {
        e.preventDefault();
        dropNow(game);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function pointerPos(e: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (phaseRef.current !== "play") return;
    audioRef.current ??= new ArcadeAudio();
    audioRef.current.unlock();
    const game = gameRef.current;
    const layout = layoutRef.current;
    if (!game || !layout || game.paused) return;
    const p = pointerPos(e);
    const hit = hitDie(layout, game, p.x, p.y);
    if (!hit) {
      const col = hitSiphon(layout, p.x, p.y);
      if (col != null) {
        siphon(game, col);
        setHud(hudOf(game, saveRef.current, selectedRef.current));
      }
      pointer.current = null;
      return;
    }
    const die = game.board[hit.r][hit.c];
    selectedRef.current = die?.id ?? null;
    pointer.current = { x: p.x, y: p.y, c: hit.c, r: hit.r, id: die?.id ?? 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const start = pointer.current;
    const game = gameRef.current;
    if (!start || !game) return;
    const p = pointerPos(e);
    const dx = p.x - start.x;
    const dy = p.y - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
    const pos = locate(game, start.id) ?? { c: start.c, r: start.r };
    tryRoll(game, pos.c, pos.r, dir);
    pointer.current = null;
    setHud(hudOf(game, saveRef.current, selectedRef.current));
  }

  function toggleMute() {
    const next = !saveRef.current.mute;
    persist({ mute: next });
    setMute(next);
    audioRef.current?.setMuted(next);
  }

  function setRunMode(next: Mode) {
    setMode(next);
    persist({ mode: next });
    if (phaseRef.current === "play") {
      phaseRef.current = "boot";
      setPhase("boot");
      bootGame();
    }
  }

  async function runSim() {
    if (sim.running) {
      simAbort.current = true;
      return;
    }
    simAbort.current = false;
    setSim({ running: true, done: 0, summary: null });
    const rows: SimRow[] = [];
    const base = dailySeed() ^ 0x51ed;
    for (let i = 0; i < 500; i++) {
      if (simAbort.current) break;
      rows.push(simulateOne(base + i * 97, mode));
      if (i % 2 === 1) {
        setSim({ running: true, done: i + 1, summary: summarize(rows) });
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    setSim({ running: false, done: rows.length, summary: summarize(rows) });
  }

  async function copyReceipt() {
    const game = gameRef.current;
    if (!game) return;
    const text = emojiReceipt(game);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  const world = worldOf(hud?.planet ?? 0);
  const nextAt = world.next;
  const launched = hud?.launched ?? 0;
  const prevAt = world.start;
  const span = Math.max(1, nextAt - prevAt);
  const progress = Math.max(0, Math.min(100, ((launched - prevAt) / span) * 100));
  const puzzle = hud?.puzzle != null ? PUZZLES[hud.puzzle] : null;
  const over = phase === "play" ? hud?.over : null;
  const paused = phase === "play" && gameRef.current?.paused && !over;

  return (
    <div className="thrust-app">
      <div className="thrust-stage">
        <header className="thrust-bar">
          <div>
            <p className="thrust-kicker">Match the number. Launch the stack.</p>
            <h1>Pip Thrust</h1>
          </div>
          <div className="thrust-bar-actions">
            <div className="thrust-seg" role="group" aria-label="Ruleset">
              <button type="button" data-on={mode === "f2p"} onClick={() => setRunMode("f2p")}>
                Play
              </button>
              <button type="button" data-on={mode === "steam"} onClick={() => setRunMode("steam")}>
                Puzzles
              </button>
            </div>
            <button type="button" className="thrust-icon" onClick={toggleMute} aria-label={mute ? "Unmute" : "Mute"}>
              {mute ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            {phase === "play" ? (
              <button
                type="button"
                className="thrust-icon"
                aria-label={paused ? "Resume" : "Pause"}
                onClick={() => {
                  const game = gameRef.current;
                  if (!game || game.over) return;
                  game.paused = !game.paused;
                  setHud(hudOf(game, saveRef.current, selectedRef.current));
                }}
              >
                {paused ? <Play size={18} /> : <Pause size={18} />}
              </button>
            ) : null}
          </div>
        </header>

        <section className="thrust-hud" aria-label="Score">
          <div className="thrust-stat">
            <span>Score</span>
            <strong>{hud?.score ?? 0}</strong>
            <em>BEST {hud?.best ?? saveRef.current.best}</em>
          </div>
          <div className="thrust-stat">
            {puzzle?.kind === "lesson" ? (
              <>
                <span>Lesson {(hud?.puzzle ?? 0) + 1} / {LESSON_COUNT}</span>
                <strong>{puzzle.name}</strong>
                <em>{hud?.moves == null ? "No move limit" : `${hud.moves} moves left`}</em>
              </>
            ) : (
              <>
                <span>{world.realm} · {world.level}</span>
                <strong>{world.name}</strong>
                <em>{world.trait ? `${world.trait.kind === "gift" ? "Gift" : "Danger"} · ${world.trait.label}` : `Level ${world.level}`}</em>
              </>
            )}
            <div className="thrust-meter" data-hot={(hud?.danger ?? 0) > 0.2}>
              <i style={{ width: `${(hud?.danger ?? 0) > 0 ? Math.min(100, ((hud?.danger ?? 0) / 4) * 100) : progress}%` }} />
            </div>
          </div>
          <div className="thrust-stat">
            <span>{puzzle ? "Moves left" : mode === "f2p" ? "Coins" : "Chain"}</span>
            <strong>
              {puzzle ? (hud?.moves ?? 0) : mode === "f2p" ? (hud?.bank ?? saveRef.current.bank) : `×${hud?.chain ?? 1}`}
            </strong>
            <em>
              {launched} launched
            </em>
          </div>
        </section>

        <div className="thrust-board">
          <canvas
            ref={canvasRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => {
              pointer.current = null;
            }}
            onPointerCancel={() => {
              pointer.current = null;
            }}
          />
          {phase === "boot" ? (
            <div className="thrust-overlay">
              <div>
                <p className="thrust-kicker">Training · {LESSON_COUNT} boards</p>
                <h2>Learn by playing</h2>
                <p>
                  Each board teaches one rule: matching, thrust, gold dice, 1s, chains, Boost, grab, Change face, Slow, and hints. The line under the board says what to do.
                </p>
              </div>
              <button type="button" className="thrust-cta" onClick={() => startRun(0)}>
                Start training
              </button>
              <button type="button" className="thrust-textbtn" data-ghost="true" onClick={() => startRun(null)}>
                Skip to free play
              </button>
              <div className="thrust-puzzles">
                {PUZZLES.map((p, i) => (
                  <button key={p.name} type="button" onClick={() => startRun(i)}>
                    <strong>
                      {p.kind === "lesson" ? `${i + 1}. ${p.name}` : p.name}
                    </strong>
                    <span>{p.brief}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {over ? (
            <div className="thrust-overlay">
              <div>
                <h2>{over === "puzzle-win" ? (puzzle?.kind === "lesson" ? puzzle.name : "Cleared") : over === "puzzle-fail" ? "Out of moves" : "Board full"}</h2>
                <p>
                  {over === "puzzle-win"
                    ? puzzle?.kind === "lesson" && (hud?.puzzle ?? 0) + 1 < LESSON_COUNT
                      ? "That rule is yours. The next board teaches the next one."
                      : puzzle?.kind === "lesson"
                        ? "Training is done. Free play keeps the same rules, and the worlds get harder."
                        : "You launched what the puzzle asked for."
                    : over === "puzzle-fail"
                      ? "The moves ran out. Try the same board again."
                      : "A column stayed full too long. Clear matches faster, or grab a die out of the way."}
                </p>
                <p>
                  Score {hud?.score ?? 0} · {hud?.launched ?? 0} launched · {Math.round(hud?.time ?? 0)}s
                </p>
              </div>
              {over === "overload" && mode === "f2p" ? (
                <button
                  type="button"
                  className="thrust-textbtn"
                  disabled={(hud?.bank ?? 0) < 80}
                  onClick={() => {
                    const game = gameRef.current;
                    if (!game || !spend(80)) return;
                    rescue(game);
                    setHud(hudOf(game, saveRef.current, selectedRef.current));
                  }}
                >
                  Rescue · 80 coins
                </button>
              ) : null}
              {mode === "steam" ? (
                <button type="button" className="thrust-textbtn" data-ghost="true" onClick={() => void copyReceipt()}>
                  {copied ? "Copied" : "Copy result"}
                </button>
              ) : null}
              {over === "puzzle-win" && puzzle?.kind === "lesson" && (hud?.puzzle ?? 0) + 1 < LESSON_COUNT ? (
                <button type="button" className="thrust-cta" onClick={() => startRun((hud?.puzzle ?? 0) + 1)}>
                  Next lesson
                </button>
              ) : null}
              {over === "puzzle-win" && puzzle?.kind === "lesson" && (hud?.puzzle ?? 0) + 1 >= LESSON_COUNT ? (
                <button type="button" className="thrust-cta" onClick={() => startRun(null)}>
                  Free play
                </button>
              ) : null}
              <button type="button" className="thrust-cta" onClick={() => startRun(hud?.puzzle ?? null)}>
                {over === "puzzle-win" && puzzle?.kind === "lesson" ? "Replay lesson" : "Play again"}
              </button>
              <button
                type="button"
                className="thrust-textbtn"
                data-ghost="true"
                onClick={() => {
                  phaseRef.current = "boot";
                  setPhase("boot");
                  bootGame();
                }}
              >
                Menu
              </button>
            </div>
          ) : null}
          {paused && !over ? (
            <div className="thrust-overlay">
              <h2>Paused</h2>
              <p>Nothing moves until you resume. Your matches are still there.</p>
              <button
                type="button"
                className="thrust-cta"
                onClick={() => {
                  const game = gameRef.current;
                  if (!game) return;
                  game.paused = false;
                  setHud(hudOf(game, saveRef.current, selectedRef.current));
                }}
              >
                Resume
              </button>
            </div>
          ) : null}
        </div>

        <p className="thrust-readout">
          {phase === "play"
            ? [hud?.readout ?? "Swipe a die to roll it.", world.trait?.hint].filter(Boolean).join(" ")
            : "Swipe, tap, or use the arrow keys."}
        </p>

        <section className="thrust-dock">
          <div className="thrust-actions">
            <button type="button" disabled={phase !== "play" || hud?.puzzle != null} onClick={() => {
              const game = gameRef.current;
              if (game) dropNow(game);
            }}>
              Drop a die
              <br />
              +40 coins
            </button>
            {mode === "f2p" || puzzle?.kind === "lesson" ? (
              <>
                <button
                  type="button"
                  disabled={phase !== "play" || (hud?.bank ?? 0) < 40}
                  onClick={() => {
                    const game = gameRef.current;
                    if (!game || !spend(40)) return;
                    if (!afterburner(game)) persist({ bank: saveRef.current.bank + 40 });
                  }}
                >
                  Boost
                  <br />
                  40 coins
                </button>
                <button
                  type="button"
                  disabled={phase !== "play" || (hud?.bank ?? 0) < 30}
                  onClick={() => {
                    const game = gameRef.current;
                    if (!game || !spend(30)) return;
                    if (!slowTime(game)) persist({ bank: saveRef.current.bank + 30 });
                    else setHud(hudOf(game, saveRef.current, selectedRef.current));
                  }}
                >
                  {hud?.slow ? `Slow ${Math.ceil(hud.slow)}s` : "Slow"}
                  <br />
                  30 coins
                </button>
                <button
                  type="button"
                  disabled={phase !== "play" || (hud?.bank ?? 0) < 25}
                  onClick={() => {
                    const game = gameRef.current;
                    if (!game || !spend(25)) return;
                    if (!alchemist(game)) persist({ bank: saveRef.current.bank + 25 });
                  }}
                >
                  Change face
                  <br />
                  25 coins
                </button>
              </>
            ) : (
              <>
                <button type="button" disabled={phase !== "play"} onClick={() => void copyReceipt()}>
                  {copied ? "Copied" : "Copy result"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    phaseRef.current = "boot";
                    setPhase("boot");
                    bootGame();
                  }}
                >
                  Puzzles
                </button>
              </>
            )}
          </div>
          <div className="thrust-siphons">
            {Array.from({ length: 5 }, (_, c) => (
              <button
                key={c}
                type="button"
                data-on={hud?.siphon === c}
                disabled={phase !== "play"}
                onClick={() => {
                  const game = gameRef.current;
                  if (!game) return;
                  siphon(game, c);
                  setHud(hudOf(game, saveRef.current, selectedRef.current));
                }}
              >
                {c + 1}
                <br />
                {hud?.impact != null ? `Launch ${hud.impact}` : "Grab"}
              </button>
            ))}
          </div>
        </section>

        <details className="thrust-dev">
          <summary>Optional: watch the computer play</summary>
          <div className="thrust-dev-body">
            <button type="button" className="thrust-textbtn" onClick={() => void runSim()}>
              {sim.running ? `STOP · ${sim.done}/500` : sim.done ? "RUN AGAIN" : "RUN 500"}
            </button>
            {sim.summary ? (
              <div className="thrust-stats">
                <div>
                  <span>Median survival</span>
                  <strong>{sim.summary.medianTime.toFixed(1)}s</strong>
                </div>
                <div>
                  <span>Dice launched</span>
                  <strong>{sim.summary.medianLaunched.toFixed(0)}</strong>
                </div>
                <div>
                  <span>Planet reached</span>
                  <strong>{sim.summary.planetName}</strong>
                </div>
                <div>
                  <span>Stall near-miss</span>
                  <strong>{sim.summary.nearPct.toFixed(1)}%</strong>
                </div>
                <div>
                  <span>Avg chain</span>
                  <strong>{sim.summary.avgChain.toFixed(2)}</strong>
                </div>
                <div>
                  <span>1-spark rate</span>
                  <strong>{Math.round(sim.summary.sparkRate * 100)}%</strong>
                </div>
              </div>
            ) : (
              <p className="thrust-note">The computer swipes and grabs, looking for matches. This is only a practice report.</p>
            )}
            {sim.summary ? (
              <p className="thrust-note">
                {sim.summary.sparksPerGame.toFixed(1)} sparks / run · {sim.summary.games} games · peak median{" "}
                {sim.summary.peakMed.toFixed(2)} rows
              </p>
            ) : null}
          </div>
        </details>
      </div>
    </div>
  );
}
