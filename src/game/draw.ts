import { COLS, ROWS, type Die, type Game } from "@/game/logic";

export type Layout = {
  w: number;
  h: number;
  ox: number;
  oy: number;
  cell: number;
  gate: number;
  siphonTop: number;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: "ember" | "coin" | "spark" | "smoke";
};

const FACE: Record<number, string> = {
  1: "#f3ecdf",
  2: "#b9efe4",
  3: "#7ed9c4",
  4: "#e4b15a",
  5: "#ef8642",
  6: "#e23d4a",
};

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.3, 0.3],
    [0.7, 0.7],
  ],
  3: [
    [0.3, 0.3],
    [0.5, 0.5],
    [0.7, 0.7],
  ],
  4: [
    [0.3, 0.3],
    [0.7, 0.3],
    [0.3, 0.7],
    [0.7, 0.7],
  ],
  5: [
    [0.3, 0.3],
    [0.7, 0.3],
    [0.5, 0.5],
    [0.3, 0.7],
    [0.7, 0.7],
  ],
  6: [
    [0.3, 0.24],
    [0.7, 0.24],
    [0.3, 0.5],
    [0.7, 0.5],
    [0.3, 0.76],
    [0.7, 0.76],
  ],
};

export function layoutOf(w: number, h: number): Layout {
  const gate = Math.max(28, Math.min(48, h * 0.045));
  const siphon = Math.max(18, Math.min(36, h * 0.04));
  const boardH = h - gate - siphon;
  const cell = Math.min((w - 12) / COLS, boardH / ROWS);
  const boardW = cell * COLS;
  const ox = (w - boardW) / 2;
  const oy = gate + Math.max(0, (boardH - cell * ROWS) / 2);
  return { w, h, ox, oy, cell, gate, siphonTop: h - siphon };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function shade(hex: string, amount: number) {
  const n = hex.replace("#", "");
  const r = Math.max(0, Math.min(255, Math.round(parseInt(n.slice(0, 2), 16) * amount)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(n.slice(2, 4), 16) * amount)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(n.slice(4, 6), 16) * amount)));
  return `rgb(${r},${g},${b})`;
}

function dieOrigin(layout: Layout, c: number, visualRow: number) {
  return {
    x: layout.ox + c * layout.cell,
    y: layout.oy + (ROWS - 1 - visualRow) * layout.cell,
  };
}

export function hitDie(layout: Layout, game: Game, x: number, y: number) {
  let found: { c: number; r: number } | null = null;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = game.board[r][c];
      if (!d) continue;
      const lift = d.flying ? game.cols[c].lift : 0;
      const o = dieOrigin(layout, c, r + lift);
      const pad = layout.cell * 0.08;
      if (x >= o.x + pad && x <= o.x + layout.cell - pad && y >= o.y + pad && y <= o.y + layout.cell - pad) {
        if (!found || r > found.r) found = { c, r };
      }
    }
  }
  return found;
}

export function hitSiphon(layout: Layout, x: number, y: number) {
  if (y < layout.siphonTop) return null;
  const col = Math.floor((x - layout.ox) / layout.cell);
  if (col < 0 || col >= COLS) return null;
  return col;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawDie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  die: Die,
  opts: { selected: boolean; hinted: boolean; fuse: number; fuseMax: number; chain: number; shakePulse: number },
) {
  const pad = s * 0.1;
  const w = s - pad * 2;
  const thick = Math.max(3, s * 0.08);
  const slideX = die.animX * s * die.rollP;
  const slideY = -die.animY * s * die.rollP - die.hop * s * 0.22;
  const dx = x + pad + slideX;
  const dy = y + pad + slideY;
  const radius = Math.max(6, s * 0.16);
  const crown = die.promoted === 2;
  const gold = die.promoted > 0;
  const face = crown ? "#ffe08a" : gold ? "#f0cb78" : (FACE[die.top] ?? "#ddd");
  const ink = die.top >= 5 && !gold ? "#fff6ea" : "#1a140f";

  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundRect(ctx, dx + s * 0.06, dy + thick + 2, w, w * 0.92, radius);
  ctx.fill();

  ctx.fillStyle = gold ? "#8a5a18" : shade(face, 0.55);
  roundRect(ctx, dx + 2, dy + thick * 0.45, w - 2, w * 0.96, radius);
  ctx.fill();

  const grad = ctx.createLinearGradient(dx, dy, dx + w, dy + w);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.22, face);
  grad.addColorStop(1, shade(face, 0.82));
  ctx.fillStyle = grad;
  roundRect(ctx, dx, dy, w, w * 0.9, radius);
  ctx.fill();
  ctx.save();
  roundRect(ctx, dx, dy, w, w * 0.9, radius);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(dx + w * 0.32, dy + w * 0.22, w * 0.28, w * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (die.flying) {
    const flicker = 0.65 + Math.sin(opts.shakePulse * 12) * 0.35;
    ctx.globalAlpha = 0.85 * flicker;
    ctx.fillStyle = "#ffb020";
    ctx.beginPath();
    ctx.moveTo(dx + w * 0.25, dy + w * 0.92);
    ctx.quadraticCurveTo(dx + w * 0.5, dy + w * 1.35, dx + w * 0.75, dy + w * 0.92);
    ctx.fill();
    ctx.fillStyle = "#fff4d0";
    ctx.beginPath();
    ctx.moveTo(dx + w * 0.4, dy + w * 0.9);
    ctx.quadraticCurveTo(dx + w * 0.5, dy + w * 1.12, dx + w * 0.6, dy + w * 0.9);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (die.state === "sink") {
    ctx.strokeStyle = `rgba(255,90,54,${0.45 + opts.shakePulse * 0.4})`;
    ctx.lineWidth = Math.max(2, s * 0.05);
    roundRect(ctx, dx - 2, dy - 2, w + 4, w * 0.9 + 4, radius);
    ctx.stroke();
    const cx = dx + w * 0.5;
    const cy = dy + w * 0.45;
    ctx.beginPath();
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = Math.max(2.5, s * 0.04);
    ctx.arc(cx, cy, w * 0.48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, opts.fuse / Math.max(0.01, opts.fuseMax)));
    ctx.stroke();
  } else {
    ctx.strokeStyle = gold ? "rgba(255,236,190,0.95)" : "rgba(255,255,255,0.45)";
    ctx.lineWidth = opts.selected ? 3 : 1.25;
    roundRect(ctx, dx, dy, w, w * 0.9, radius);
    ctx.stroke();
  }

  if (opts.selected || opts.hinted) {
    ctx.strokeStyle = opts.hinted ? "#ffe08a" : "#2ee6a6";
    ctx.lineWidth = opts.hinted ? 4 : 3;
    roundRect(ctx, dx - 4, dy - 4, w + 8, w * 0.9 + 8, radius + 3);
    ctx.stroke();
  }

  if (crown) {
    ctx.fillStyle = "#7a4b12";
    star(ctx, dx + w * 0.5, dy + w * 0.44, w * 0.26);
    ctx.fillStyle = "#fff6d0";
    star(ctx, dx + w * 0.5, dy + w * 0.42, w * 0.18);
  } else {
    const spots = PIPS[die.top] ?? PIPS[1];
    for (const [px, py] of spots) {
      const cx = dx + w * px;
      const cy = dy + w * 0.9 * py;
      const r = Math.max(2.4, w * 0.078);
      ctx.beginPath();
      ctx.fillStyle = ink;
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.font = `800 ${Math.max(9, s * 0.15)}px Nunito, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tags: [string, number, number][] = [
    [String(die.south), dx + w * 0.5, dy + w * 0.13],
    [String(die.north), dx + w * 0.5, dy + w * 0.78],
    [String(die.east), dx + w * 0.16, dy + w * 0.45],
    [String(die.west), dx + w * 0.84, dy + w * 0.45],
  ];
  for (const [text, tx, ty] of tags) {
    ctx.fillStyle = "rgba(16,18,28,0.62)";
    roundRect(ctx, tx - s * 0.075, ty - s * 0.065, s * 0.15, s * 0.13, 4);
    ctx.fill();
    ctx.fillStyle = "#fffaf3";
    ctx.fillText(text, tx, ty + 0.5);
  }

  if (opts.chain > 1 && die.state === "sink") {
    ctx.fillStyle = "#ff5a36";
    ctx.font = `800 ${Math.max(11, s * 0.2)}px Nunito, sans-serif`;
    ctx.fillText(`×${opts.chain}`, dx + w * 0.5, dy - s * 0.04);
  }
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  game: Game,
  selected: number | null,
  particles: Particle[],
  time: number,
  reduce: boolean,
) {
  const layout = layoutOf(cssW, cssH);
  const shake = reduce ? 0 : Math.min(10, game.shake);
  const sx = shake ? Math.sin(time * 48) * shake : 0;
  const sy = shake ? Math.cos(time * 41) * shake * 0.6 : 0;
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.save();
  ctx.translate(sx, sy);

  const sky = ctx.createLinearGradient(0, 0, 0, cssH);
  sky.addColorStop(0, "#243044");
  sky.addColorStop(0.22, "#1a2436");
  sky.addColorStop(1, "#121826");
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, cssW + 40, cssH + 40);

  for (let i = 0; i < 28; i++) {
    const px = (i * 97) % cssW;
    const py = (i * 53 + time * (8 + (i % 5))) % layout.gate;
    ctx.fillStyle = i % 3 === 0 ? "rgba(228,177,90,0.7)" : "rgba(215,228,245,0.45)";
    ctx.fillRect(px, py, i % 4 === 0 ? 2 : 1.2, i % 4 === 0 ? 2 : 1.2);
  }

  const gate = ctx.createLinearGradient(0, 0, 0, layout.gate);
  gate.addColorStop(0, "rgba(46,230,166,0.0)");
  gate.addColorStop(1, "rgba(46,230,166,0.28)");
  ctx.fillStyle = gate;
  ctx.fillRect(layout.ox, 0, layout.cell * COLS, layout.gate);
  ctx.strokeStyle = "rgba(255,224,138,0.95)";
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(46,230,166,0.8)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(layout.ox + 8, layout.gate - 6);
  ctx.lineTo(layout.ox + layout.cell * COLS - 8, layout.gate - 6);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff6d8";
  ctx.font = `800 ${Math.max(12, layout.cell * 0.18)}px Nunito, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LAUNCH", cssW / 2, layout.gate * 0.42);

  for (let c = 0; c < COLS; c++) {
    const danger = game.cols[c].danger / 4;
    ctx.fillStyle = danger > 0 ? `rgba(255,51,85,${0.08 + danger * 0.22})` : "rgba(255,255,255,0.025)";
    roundRect(ctx, layout.ox + c * layout.cell + 3, layout.oy - 2, layout.cell - 6, layout.cell * ROWS + 4, 10);
    ctx.fill();
    if (danger > 0.2) {
      ctx.strokeStyle = `rgba(255,51,85,${0.3 + Math.sin(time * 10) * 0.3})`;
      ctx.stroke();
    }
  }

  const pulse = 0.5 + Math.sin(time * 7) * 0.5;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = game.board[r][c];
      if (!d) continue;
      const lift = d.flying ? game.cols[c].lift : 0;
      const o = dieOrigin(layout, c, r + lift);
      const group = d.groupId ? game.groups.find((g) => g.id === d.groupId) : undefined;
      drawDie(ctx, o.x, o.y, layout.cell, d, {
        selected: d.id === selected,
        hinted: game.hint?.id === d.id,
        fuse: group?.fuse ?? 0,
        fuseMax: group?.fuseMax ?? 1,
        chain: group?.chain ?? 0,
        shakePulse: pulse,
      });
    }
  }

  if (game.hint) {
    const pos = (() => {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (game.board[r][c]?.id === game.hint?.id) return { c, r };
        }
      }
      return null;
    })();
    if (pos) {
      const lift = game.board[pos.r][pos.c]?.flying ? game.cols[pos.c].lift : 0;
      const o = dieOrigin(layout, pos.c, pos.r + lift);
      const cx = o.x + layout.cell * 0.5;
      const cy = o.y + layout.cell * 0.42;
      const len = layout.cell * 0.42;
      const dir = game.hint.dir;
      const ax = dir === "E" ? len : dir === "W" ? -len : 0;
      const ay = dir === "S" ? len * 0.7 : dir === "N" ? -len * 0.7 : 0;
      ctx.strokeStyle = "#ffe08a";
      ctx.fillStyle = "#ffe08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + ax, cy + ay);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + ax, cy + ay, Math.max(4, layout.cell * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const fl of game.floats) {
    const o = dieOrigin(layout, fl.col, fl.row);
    const a = Math.max(0, fl.life / fl.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = fl.kind === "gold" ? "#e4b15a" : fl.kind === "danger" ? "#ff3355" : fl.kind === "mint" ? "#5ee0c5" : "#d7e4f5";
    ctx.font = `800 ${Math.max(12, layout.cell * 0.2)}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(fl.text, o.x + layout.cell / 2, o.y - (1 - a) * 18);
    ctx.globalAlpha = 1;
  }

  if (game.banner && game.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, game.bannerT);
    ctx.fillStyle = "#e4b15a";
    ctx.font = `800 ${Math.max(16, layout.cell * 0.28)}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(game.banner, cssW / 2, layout.oy + layout.cell * 0.35);
    ctx.globalAlpha = 1;
  }

  const railY = layout.siphonTop + 8;
  ctx.fillStyle = "#161b24";
  roundRect(ctx, layout.ox, railY, layout.cell * COLS, layout.h - railY - 8, 12);
  ctx.fill();
  ctx.strokeStyle = "#2a3342";
  ctx.stroke();
  for (let c = 0; c < COLS; c++) {
    const x = layout.ox + c * layout.cell + layout.cell * 0.5;
    const active = c === game.siphonCol;
    ctx.fillStyle = active ? "#e4b15a" : "#2a3342";
    roundRect(ctx, x - layout.cell * 0.28, railY + 10, layout.cell * 0.56, 16, 6);
    ctx.fill();
    if (active) {
      ctx.fillStyle = "#3a2d16";
      roundRect(ctx, x - 16, railY + 30, 32, 22, 6);
      ctx.fill();
      ctx.fillStyle = "#5ee0c5";
      ctx.fillRect(x - 3, railY + 18, 6, 14);
      if (game.held) {
        ctx.fillStyle = FACE[game.held.top] ?? "#fff";
        roundRect(ctx, x - 11, railY + 34, 22, 16, 4);
        ctx.fill();
        ctx.fillStyle = "#1a140f";
        ctx.font = "800 11px Oxanium, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(game.held.south), x, railY + 43);
      }
    }
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    if (p.kind === "coin") {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "ember") {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "spark") {
      star(ctx, p.x, p.y, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const danger = Math.max(...game.cols.map((c) => c.danger)) / 4;
  if (danger > 0) {
    ctx.strokeStyle = `rgba(255,51,85,${0.25 + danger * 0.55})`;
    ctx.lineWidth = 6 + danger * 6;
    ctx.strokeRect(3, 3, cssW - 6, cssH - 6);
  }

  ctx.restore();
  return layout;
}

export function burst(particles: Particle[], x: number, y: number, kind: Particle["kind"], n: number) {
  const color = kind === "coin" ? "#e4b15a" : kind === "spark" ? "#d7e4f5" : kind === "smoke" ? "#ff3355" : "#ff4d2e";
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 90;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (kind === "coin" ? 40 : 10),
      life: 0.45 + Math.random() * 0.4,
      max: 0.8,
      size: kind === "coin" ? 4 : 2 + Math.random() * 2,
      color,
      kind,
    });
  }
  if (particles.length > 180) particles.splice(0, particles.length - 180);
}

export function stepParticles(particles: Particle[], dt: number) {
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
}
