// Painting the moonlit garden: hedge walls with leaf texture, pale stone
// paths, lantern light with fog beyond it, the Golden Gate beacon, moon
// gems, fireflies — plus the explorer's map that inks in as you walk.
// Everything is drawn with canvas shapes; there are no image assets.

import { WALL, keyOf } from "./maze.js";
import { cellHash } from "./rng.js";

export function boardGeometry(level, width, height) {
  const cell = Math.floor(Math.min(width / level.cols, height / level.rows));
  return {
    cell,
    ox: Math.round((width - cell * level.cols) / 2),
    oy: Math.round((height - cell * level.rows) / 2),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStonePath(ctx, level, geo) {
  const { cell, ox, oy } = geo;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      if (level.grid[y][x] === WALL) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      const tone = 0.9 + cellHash(x, y, 3) * 0.2;
      ctx.fillStyle = `rgb(${Math.round(196 * tone)},${Math.round(182 * tone)},${Math.round(146 * tone)})`;
      ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = "rgba(90,76,52,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      // A worn pebble or a tiny garden flower, fixed per cell.
      const detail = cellHash(x, y, 7);
      if (detail > 0.86) {
        ctx.fillStyle = detail > 0.94 ? "#e8a2c0" : "#f2e3a1";
        const fx = px + cell * (0.2 + cellHash(x, y, 8) * 0.6);
        const fy = py + cell * (0.2 + cellHash(x, y, 9) * 0.6);
        for (let petal = 0; petal < 5; petal++) {
          const a = (petal / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * cell * 0.07, fy + Math.sin(a) * cell * 0.07, cell * 0.055, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#c97b2d";
        ctx.beginPath();
        ctx.arc(fx, fy, cell * 0.045, 0, Math.PI * 2);
        ctx.fill();
      } else if (detail < 0.14) {
        ctx.fillStyle = "rgba(120,104,76,0.55)";
        ctx.beginPath();
        ctx.ellipse(px + cell * 0.68, py + cell * 0.72, cell * 0.11, cell * 0.07, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawHedges(ctx, level, geo) {
  const { cell, ox, oy } = geo;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      if (level.grid[y][x] !== WALL) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      const base = 0.85 + cellHash(x, y, 1) * 0.35;
      const grad = ctx.createRadialGradient(
        px + cell * 0.38, py + cell * 0.3, cell * 0.1,
        px + cell * 0.5, py + cell * 0.55, cell * 0.85,
      );
      grad.addColorStop(0, `rgb(${Math.round(58 * base)},${Math.round(118 * base)},${Math.round(66 * base)})`);
      grad.addColorStop(1, `rgb(${Math.round(22 * base)},${Math.round(56 * base)},${Math.round(34 * base)})`);
      ctx.fillStyle = grad;
      roundRect(ctx, px - 1, py - 1, cell + 2, cell + 2, cell * 0.34);
      ctx.fill();
      // Leaf speckles: little lit arcs scattered by the cell hash.
      for (let leaf = 0; leaf < 5; leaf++) {
        const lx = px + cell * (0.14 + cellHash(x, y, 20 + leaf) * 0.72);
        const ly = py + cell * (0.14 + cellHash(x, y, 40 + leaf) * 0.72);
        ctx.fillStyle = leaf % 2 ? "rgba(140,205,130,0.5)" : "rgba(90,160,95,0.55)";
        ctx.beginPath();
        ctx.ellipse(lx, ly, cell * 0.085, cell * 0.045, cellHash(x, y, 60 + leaf) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cellHash(x, y, 5) > 0.93) {
        ctx.fillStyle = "#d96a8b";
        ctx.beginPath();
        ctx.arc(px + cell * 0.72, py + cell * 0.28, cell * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawGoldenGate(ctx, level, geo, now) {
  const { cell, ox, oy } = geo;
  const cx = ox + (level.exit.x + 0.5) * cell;
  const cy = oy + (level.exit.y + 0.5) * cell;
  const pulse = 0.75 + Math.sin(now / 380) * 0.25;
  const beacon = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 2.6);
  beacon.addColorStop(0, `rgba(255,214,110,${0.55 * pulse})`);
  beacon.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = beacon;
  ctx.fillRect(cx - cell * 2.6, cy - cell * 2.6, cell * 5.2, cell * 5.2);
  // Stone pillars and a lit archway.
  ctx.fillStyle = "#8a7a5c";
  ctx.fillRect(cx - cell * 0.42, cy - cell * 0.42, cell * 0.16, cell * 0.86);
  ctx.fillRect(cx + cell * 0.26, cy - cell * 0.42, cell * 0.16, cell * 0.86);
  const doorway = ctx.createLinearGradient(cx, cy - cell * 0.5, cx, cy + cell * 0.45);
  doorway.addColorStop(0, "#fff3c4");
  doorway.addColorStop(1, "#f0a832");
  ctx.fillStyle = doorway;
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.27, cy + cell * 0.44);
  ctx.lineTo(cx - cell * 0.27, cy - cell * 0.12);
  ctx.arc(cx, cy - cell * 0.12, cell * 0.27, Math.PI, 0);
  ctx.lineTo(cx + cell * 0.27, cy + cell * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#b97f1e";
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.font = `bold ${Math.max(10, cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 5;
  ctx.fillText("EXIT", cx, cy - cell * 0.62);
  ctx.shadowBlur = 0;
}

function drawMoonGems(ctx, level, geo, now) {
  const { cell, ox, oy } = geo;
  for (const gem of level.gems) {
    if (gem.taken) continue;
    const cx = ox + (gem.x + 0.5) * cell;
    const cy = oy + (gem.y + 0.5) * cell + Math.sin(now / 420 + gem.x) * cell * 0.05;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.62);
    glow.addColorStop(0, "rgba(127,231,220,0.5)");
    glow.addColorStop(1, "rgba(127,231,220,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - cell * 0.62, cy - cell * 0.62, cell * 1.24, cell * 1.24);
    const r = cell * 0.21;
    ctx.fillStyle = "#8ff2e4";
    ctx.strokeStyle = "#1d7a72";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.72, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.72, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(cx - r * 0.22, cy - r * 0.3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKeeper(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const cx = ox + (state.player.px + 0.5) * cell;
  const cy = oy + (state.player.py + 0.5) * cell;
  const bob = state.moving ? Math.abs(Math.sin(now / 90)) * cell * 0.05 : Math.sin(now / 600) * cell * 0.02;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.34, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  const cloak = ctx.createLinearGradient(cx, cy - cell * 0.45, cx, cy + cell * 0.4);
  cloak.addColorStop(0, "#e8853d");
  cloak.addColorStop(1, "#a34d1c");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.46 - bob);
  ctx.quadraticCurveTo(cx + cell * 0.36, cy - cell * 0.1 - bob, cx + cell * 0.3, cy + cell * 0.36);
  ctx.quadraticCurveTo(cx, cy + cell * 0.46, cx - cell * 0.3, cy + cell * 0.36);
  ctx.quadraticCurveTo(cx - cell * 0.36, cy - cell * 0.1 - bob, cx, cy - cell * 0.46 - bob);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = "#f6d7ae";
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.24 - bob, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7c3a14";
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.24 - bob, cell * 0.2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.fillStyle = "#3a2412";
  const look = state.player.facing * cell * 0.045;
  ctx.beginPath();
  ctx.arc(cx - cell * 0.06 + look, cy - cell * 0.24 - bob, cell * 0.028, 0, Math.PI * 2);
  ctx.arc(cx + cell * 0.06 + look, cy - cell * 0.24 - bob, cell * 0.028, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, held out to one side, is the light source of the garden.
  const lx = cx + state.player.facing * cell * 0.42;
  const ly = cy + cell * 0.02 - bob;
  ctx.strokeStyle = "#5a3a1a";
  ctx.lineWidth = Math.max(2, cell * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx + state.player.facing * cell * 0.2, cy - cell * 0.05 - bob);
  ctx.lineTo(lx, ly - cell * 0.14);
  ctx.stroke();
  ctx.fillStyle = "#3d2c14";
  roundRect(ctx, lx - cell * 0.11, ly - cell * 0.14, cell * 0.22, cell * 0.3, cell * 0.05);
  ctx.fill();
  const flame = ctx.createRadialGradient(lx, ly, 1, lx, ly, cell * 0.16);
  flame.addColorStop(0, "#fff6cf");
  flame.addColorStop(0.55, "#ffc94d");
  flame.addColorStop(1, "rgba(255,150,40,0.15)");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(lx, ly, cell * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function drawFogAndLanternLight(ctx, state, geo, width, height) {
  const { cell, ox, oy } = geo;
  const level = state.level;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const seen = state.explored.has(keyOf(x, y));
      const dist = Math.hypot(x - state.player.px, y - state.player.py);
      let alpha = 0;
      if (!seen) alpha = 0.58;
      else if (dist > 4.6) alpha = 0.22;
      else if (dist > 3.2) alpha = 0.1;
      if (alpha > 0) {
        ctx.fillStyle = `rgba(5,14,22,${alpha})`;
        ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      }
    }
  }
  const cx = ox + (state.player.px + 0.5) * cell;
  const cy = oy + (state.player.py + 0.5) * cell;
  const warm = ctx.createRadialGradient(cx, cy, cell * 0.4, cx, cy, cell * 4.4);
  warm.addColorStop(0, "rgba(255,196,92,0.34)");
  warm.addColorStop(0.55, "rgba(255,176,72,0.13)");
  warm.addColorStop(1, "rgba(255,176,72,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, width, height);
  const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.42, width / 2, height / 2, height * 0.95);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(2,8,6,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function drawHintSparkles(ctx, state, geo, now) {
  if (!state.hintPath.length || now > state.hintUntil) return;
  const { cell, ox, oy } = geo;
  state.hintPath.forEach((cellPos, i) => {
    const twinkle = 0.55 + Math.sin(now / 160 + i * 0.9) * 0.45;
    ctx.fillStyle = `rgba(255,217,110,${0.85 * twinkle})`;
    ctx.beginPath();
    ctx.arc(ox + (cellPos.x + 0.5) * cell, oy + (cellPos.y + 0.5) * cell, cell * 0.11, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawFireflies(ctx, level, geo, now) {
  const { cell, ox, oy } = geo;
  for (let i = 0; i < 26; i++) {
    const fx = ox + (cellHash(i, 3, 11) * level.cols + Math.sin(now / 1400 + i * 1.7) * 0.7) * cell;
    const fy = oy + (cellHash(i, 9, 13) * level.rows + Math.cos(now / 1700 + i * 2.3) * 0.55) * cell;
    const glow = 0.35 + Math.sin(now / 500 + i * 2.1) * 0.3;
    ctx.fillStyle = `rgba(255,240,170,${Math.max(0.08, glow)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBoard(ctx, state, now) {
  const { width, height } = ctx.canvas;
  const level = state.level;
  const geo = boardGeometry(level, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#10241a");
  sky.addColorStop(1, "#0a1a12");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  drawStonePath(ctx, level, geo);
  drawHedges(ctx, level, geo);
  drawMoonGems(ctx, level, geo, now);
  drawKeeper(ctx, state, geo, now);
  drawFogAndLanternLight(ctx, state, geo, width, height);
  // The gate beacon and hint sparkles shine through the fog: the way out
  // is always worth finding, even from the far side of the garden.
  drawGoldenGate(ctx, level, geo, now);
  drawHintSparkles(ctx, state, geo, now);
  drawFireflies(ctx, level, geo, now);
  return geo;
}

// The parchment explorer's map: inked paths where the keeper has walked,
// hedge shadows beside them, blank darkness everywhere else.
export function drawMinimap(ctx, state) {
  const { width, height } = ctx.canvas;
  const level = state.level;
  const cell = Math.min(width / level.cols, height / level.rows);
  const ox = (width - cell * level.cols) / 2;
  const oy = (height - cell * level.rows) / 2;
  ctx.fillStyle = "#0a1710";
  ctx.fillRect(0, 0, width, height);
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const seen = state.explored.has(keyOf(x, y));
      const nearSeen = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => state.explored.has(keyOf(x + dx, y + dy)));
      if (level.grid[y][x] !== WALL && seen) ctx.fillStyle = "#e3d3a4";
      else if (level.grid[y][x] === WALL && nearSeen) ctx.fillStyle = "#2e5c3c";
      else continue;
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const gem of level.gems) {
    if (gem.taken || !state.explored.has(keyOf(gem.x, gem.y))) continue;
    ctx.fillStyle = "#37c9ba";
    ctx.beginPath();
    ctx.arc(ox + (gem.x + 0.5) * cell, oy + (gem.y + 0.5) * cell, Math.max(2.4, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#f2c14e";
  ctx.strokeStyle = "#7c5510";
  ctx.lineWidth = 1.4;
  const ex = ox + level.exit.x * cell;
  const ey = oy + level.exit.y * cell;
  ctx.fillRect(ex, ey, cell, cell);
  ctx.strokeRect(ex, ey, cell, cell);
  ctx.fillStyle = "#e8853d";
  ctx.strokeStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(ox + (state.player.px + 0.5) * cell, oy + (state.player.py + 0.5) * cell, Math.max(3.4, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(242,193,78,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
}
