// Rendering: track, cars, particles, HUD, menus — everything on screen.
import { PALETTE, VIEW, RACE, fmtTime, CARS, TRACKS } from './config.js';
// All drawing lives here: the renderer only reads race state, never changes it.
const TAU = Math.PI * 2;
export function makeGrass(seed, w, h) { // deterministic speckled grass tile
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = PALETTE.grass; g.fillRect(0, 0, w, h);
  let s = seed; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < w * h / 90; i++) { g.fillStyle = rnd() < 0.5 ? PALETTE.grassDark : '#448a3a'; g.globalAlpha = 0.25 + rnd() * 0.4; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); }
  g.globalAlpha = 1; return cv;
}
// Asphalt ribbon with kerbs, centre dashes and the checkered start line.
export function drawTrack(ctx, track, cam) {
  const pts = track.points;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]))); ctx.closePath();
  ctx.strokeStyle = '#2c2f36'; ctx.lineWidth = track.width + 26; ctx.stroke(); // gravel shoulder
  ctx.strokeStyle = PALETTE.asphalt; ctx.lineWidth = track.width; ctx.stroke();
  // Kerbs: red/white dashed lines hugging both asphalt edges.
  const edge = (side) => { ctx.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; const tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; const X = p[0] + (-ty / l) * side * (track.width / 2 - 5), Y = p[1] + (tx / l) * side * (track.width / 2 - 5); i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }); ctx.closePath(); };
  ctx.setLineDash([26, 26]); ctx.lineWidth = 9;
  edge(1); ctx.strokeStyle = PALETTE.kerbB; ctx.stroke();
  edge(-1); ctx.stroke();
  ctx.lineDashOffset = 26;
  edge(1); ctx.strokeStyle = PALETTE.kerbA; ctx.stroke();
  edge(-1); ctx.stroke();
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
  // Centre dashes.
  ctx.setLineDash([30, 46]); ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 4; ctx.globalAlpha = 0.55; ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // Checkered start/finish line across the road at distance 0.
  const s = track.start; const sq = track.width / 8;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 === 0 ? '#151515' : '#ffffff';
    ctx.fillRect(-9 + j * 9, -track.width / 2 + i * sq, 9, sq);
  }
  ctx.restore();
}
// One car, drawn from above: a silhouette per shape, so cars read apart.
export function drawCar(ctx, car) {
  const s = car.spec; const L = 46, W = 24;
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-L / 2 + 3, -W / 2 + 4, L, W); // shadow
  ctx.fillStyle = s.dark; roundRect(ctx, -L / 2, -W / 2, L, W, 7); ctx.fill();
  ctx.fillStyle = s.color;
  if (s.shape === 'wedge') { ctx.beginPath(); ctx.moveTo(-L / 2, -W / 2); ctx.lineTo(L / 2 - 4, -W / 2 + 3); ctx.lineTo(L / 2 + 4, 0); ctx.lineTo(L / 2 - 4, W / 2 - 3); ctx.lineTo(-L / 2, W / 2); ctx.closePath(); ctx.fill(); }
  else if (s.shape === 'needle') { ctx.beginPath(); ctx.moveTo(-L / 2 + 4, -W / 2 + 4); ctx.lineTo(L / 2 - 8, -W / 2 + 6); ctx.lineTo(L / 2 + 6, 0); ctx.lineTo(L / 2 - 8, W / 2 - 6); ctx.lineTo(-L / 2 + 4, W / 2 - 4); ctx.closePath(); ctx.fill(); }
  else if (s.shape === 'box') { roundRect(ctx, -L / 2, -W / 2 + 2, L, W - 4, 3); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(0, 0, L / 2, W / 2 - 1, 0, 0, TAU); ctx.fill(); }
  // Cockpit, stripe and wheels — the same on every shape so the field reads as one class.
  ctx.fillStyle = '#1b2430'; ctx.beginPath(); ctx.ellipse(4, 0, 9, W / 2 - 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-L / 2 + 4, -2, L - 8, 4);
  ctx.fillStyle = '#111';
  ctx.fillRect(-L / 2 + 2, -W / 2 - 3, 10, 5); ctx.fillRect(-L / 2 + 2, W / 2 - 2, 10, 5);
  ctx.fillRect(L / 2 - 12, -W / 2 - 3, 10, 5); ctx.fillRect(L / 2 - 12, W / 2 - 2, 10, 5);
  if (car.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.stroke(); }
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// Skid marks and particles: smoke puffs, sparks, speed streaks.
export function drawSkids(ctx, race) {
  ctx.strokeStyle = 'rgba(20,20,20,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  race.skids.forEach((s) => { ctx.beginPath(); ctx.moveTo(s.x - Math.cos(s.a) * 8, s.y - Math.sin(s.a) * 8); ctx.lineTo(s.x + Math.cos(s.a) * 8, s.y + Math.sin(s.a) * 8); ctx.stroke(); });
  race.particles.forEach((p) => {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'smoke') { ctx.fillStyle = `rgba(230,230,230,${0.45 * a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = `rgba(255,200,60,${a})`; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); }
  });
}
// HUD: lap, position, speed, time — a bar across the top, off the road.
export function drawHUD(ctx, game) {
  const race = game.race; const p = race.player(); const L = race.track.length;
  ctx.fillStyle = PALETTE.hud; ctx.globalAlpha = 0.92; ctx.fillRect(0, 0, VIEW.width, 64); ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hudText; ctx.textBaseline = 'middle';
  ctx.font = '700 26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(p.lap, RACE.laps)}/${RACE.laps}`, 24, 33);
  ctx.fillStyle = PALETTE.accent; ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`P${race.positionOf(p)}`, 200, 33);
  ctx.fillStyle = PALETTE.hudText; ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText(race.track.name.toUpperCase(), 270, 33);
  ctx.textAlign = 'center'; ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText(`TIME ${fmtTime(race.time)}`, 640, 26);
  ctx.fillText(`BEST ${p.bestLap ? fmtTime(p.bestLap) : '--:--.--'}`, 640, 50);
  ctx.textAlign = 'right'; ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillStyle = p.speed > p.spec.top * 0.92 ? PALETTE.accent : PALETTE.hudText;
  ctx.fillText(`${Math.round(p.speed * 0.55)} km/h`, VIEW.width - 24, 35); // px/s to road speed
  ctx.font = '400 16px system-ui, sans-serif'; ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(p.spec.name, VIEW.width - 24, 56);
}
// Minimap: the whole loop, bottom-right, with a dot per car.
export function drawMinimap(ctx, game) {
  const race = game.race; const pts = race.track.points;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  pts.forEach((p) => { minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); });
  const W = 210, H = 140, x0 = VIEW.width - W - 16, y0 = VIEW.height - H - 16;
  const sx = W / (maxX - minX), sy = H / (maxY - minY), s = Math.min(sx, sy);
  const ox = x0 + (W - (maxX - minX) * s) / 2, oy = y0 + (H - (maxY - minY) * s) / 2;
  ctx.fillStyle = 'rgba(16,19,26,0.85)'; roundRect(ctx, x0 - 6, y0 - 6, W + 12, H + 12, 10); ctx.fill();
  ctx.strokeStyle = '#e8e4da'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach((p, i) => { const X = ox + (p[0] - minX) * s, Y = oy + (p[1] - minY) * s; i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }); ctx.closePath(); ctx.stroke();
  race.cars.forEach((c) => {
    ctx.fillStyle = c.isPlayer ? '#fff' : c.spec.color;
    ctx.beginPath(); ctx.arc(ox + (c.x - minX) * s, oy + (c.y - minY) * s, c.isPlayer ? 6 : 4.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.fillStyle = PALETTE.hudText; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(race.track.name.toUpperCase(), x0, y0 - 12);
}
// Countdown lights: three red lamps, then green — the start that feels like a start.
export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const cx = VIEW.width / 2, cy = 190;
  ctx.fillStyle = 'rgba(16,19,26,0.9)'; roundRect(ctx, cx - 130, cy - 46, 260, 92, 14); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const on = n <= 3 - i;
    ctx.fillStyle = on ? '#ff2e1f' : '#3a2020';
    ctx.beginPath(); ctx.arc(cx - 70 + i * 70, cy, 26, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.stroke();
  }
  if (race.countdown <= 0) { ctx.fillStyle = '#37c978'; ctx.font = '700 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GO!', cx, cy + 110); }
}
// Title screen: pick a car and a track with the mouse or the arrow keys.
export function drawMenu(ctx, game) {
  const sel = game.menuSel;
  ctx.fillStyle = 'rgba(10,14,10,0.72)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.accent; ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('CINDER CIRCUIT', VIEW.width / 2, 96);
  ctx.fillStyle = PALETTE.hudText; ctx.font = '400 22px system-ui, sans-serif';
  ctx.fillText('Ember Grand Prix — 3 laps, 4 cars, one checkered line', VIEW.width / 2, 152);
  ctx.font = '400 18px system-ui, sans-serif'; ctx.fillStyle = '#cfe3c8';
  ctx.fillText('W / ↑ accelerate · S / ↓ brake · A D steer · SPACE handbrake drift · P pause · R restart · M mute', VIEW.width / 2, 218);
  ctx.fillText('Brake early, carry speed out — the hairpin punishes late braking.', VIEW.width / 2, 248);
  ctx.fillStyle = PALETTE.hudText; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CHOOSE YOUR CAR', 90, 408);
  CARS.forEach((c, i) => {
    const x = 90 + i * 290, y = 430;
    ctx.fillStyle = i === sel.car ? 'rgba(255,176,46,0.25)' : 'rgba(16,19,26,0.85)';
    roundRect(ctx, x, y, 260, 92, 12); ctx.fill();
    ctx.strokeStyle = i === sel.car ? PALETTE.accent : '#444'; ctx.lineWidth = i === sel.car ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 34, y + 30, 16, 0, TAU); ctx.fill();
    ctx.fillStyle = PALETTE.hudText; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(c.name, x + 60, y + 26);
    ctx.font = '400 14px system-ui, sans-serif'; ctx.fillStyle = '#c8c8c8';
    ctx.fillText(c.desc, x + 14, y + 62);
    ctx.fillStyle = c.color; ctx.fillRect(x + 14, y + 76, 120 * (c.top / 620), 5);
  });
  ctx.fillStyle = PALETTE.hudText; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CHOOSE TRACK', 90, 545);
  TRACKS.forEach((t, i) => {
    const x = 340 + i * 300, y = 560;
    ctx.fillStyle = i === sel.track ? 'rgba(255,176,46,0.25)' : 'rgba(16,19,26,0.85)';
    roundRect(ctx, x, y, 280, 64, 12); ctx.fill();
    ctx.strokeStyle = i === sel.track ? PALETTE.accent : '#444'; ctx.lineWidth = i === sel.track ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = PALETTE.hudText; ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(t.name, x + 16, y + 22);
    ctx.font = '400 14px system-ui, sans-serif'; ctx.fillStyle = '#c8c8c8';
    ctx.fillText(t.desc, x + 16, y + 46);
  });
  ctx.fillStyle = PALETTE.accent; roundRect(ctx, 490, 650, 300, 56, 12); ctx.fill();
  ctx.fillStyle = '#10131a'; ctx.font = '700 26px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('RACE  ▶', 640, 679);
}
// Results: finishing order with times, best laps and the way back in.
export function drawResults(ctx, game) {
  const race = game.race;
  ctx.fillStyle = 'rgba(10,14,10,0.66)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560, h = 380, x = (VIEW.width - w) / 2, y = 150;
  ctx.fillStyle = PALETTE.hud; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = race.finished[0] === race.player() ? PALETTE.accent : PALETTE.hudText;
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText(race.finished[0] === race.player() ? 'YOU WIN' : 'RACE OVER', VIEW.width / 2, y + 48);
  ctx.font = '400 18px system-ui, sans-serif'; ctx.fillStyle = '#c8c8c8';
  ctx.fillText(`${race.track.name} · ${RACE.laps} laps`, VIEW.width / 2, y + 88);
  const order = race.finished.length ? race.finished : race.positions;
  order.forEach((c, i) => {
    const ry = y + 130 + i * 52;
    ctx.textAlign = 'left'; ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillStyle = c.isPlayer ? PALETTE.accent : PALETTE.hudText;
    ctx.fillText(`${i + 1}.  ${c.spec.name}${c.isPlayer ? '  (YOU)' : ''}`, x + 40, ry);
    ctx.textAlign = 'right'; ctx.font = '400 20px system-ui, sans-serif'; ctx.fillStyle = '#c8c8c8';
    ctx.fillText(c.finishTime ? fmtTime(c.finishTime) : '—', x + w - 200, ry);
    ctx.fillText(c.bestLap ? `best ${fmtTime(c.bestLap)}` : '', x + w - 40, ry);
  });
  ctx.textAlign = 'center'; ctx.font = '400 18px system-ui, sans-serif'; ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('R — race again · Enter — change car / track', VIEW.width / 2, y + h - 36);
}
// The frame: world under the camera, then HUD, minimap, banners and screens.
export function renderAll(game) {
  const ctx = game.ctx; const race = game.race; const canvas = game.canvas;
  if (canvas.width !== VIEW.width || canvas.height !== VIEW.height) { canvas.width = VIEW.width; canvas.height = VIEW.height; }
  ctx.fillStyle = PALETTE.grass; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const zoom = VIEW.zoom;
  const shx = (Math.random() - 0.5) * game.shake, shy = (Math.random() - 0.5) * game.shake;
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-game.cam.x + shx, -game.cam.y + shy);
  if (game.grassTile) { const pat = ctx.createPattern(game.grassTile, 'repeat'); ctx.fillStyle = pat; ctx.fillRect(game.cam.x - 100, game.cam.y - 100, VIEW.width / zoom + 200, VIEW.height / zoom + 200); }
  drawTrack(ctx, race.track, game.cam);
  drawSkids(ctx, race);
  [...race.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0)).forEach((c) => drawCar(ctx, c));
  ctx.restore();
  // Speed streaks at the screen edges when the player is flat out.
  const p = race.player();
  if (race.state === 'racing' && p.speed > p.spec.top * 0.75) {
    const k = (p.speed / p.spec.top - 0.75) / 0.25;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * k})`; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) { const yy = ((i * 137 + Math.floor(performance.now() / 16) * 30) % 760); ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(26 + k * 40, yy); ctx.moveTo(VIEW.width, yy); ctx.lineTo(VIEW.width - 26 - k * 40, yy); ctx.stroke(); }
  }
  if (game.screen === 'menu') { drawMenu(ctx, game); return; }
  drawHUD(ctx, game);
  drawMinimap(ctx, game);
  if (race.state === 'countdown') drawCountdown(ctx, race);
  if (race.message && race.time < race.messageUntil && race.state !== 'finished') {
    ctx.fillStyle = 'rgba(16,19,26,0.9)'; roundRect(ctx, VIEW.width / 2 - 190, 96, 380, 62, 12); ctx.fill();
    ctx.fillStyle = PALETTE.accent; ctx.font = '700 32px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(race.message, VIEW.width / 2, 128);
  }
  if (race.state === 'finished') drawResults(ctx, game);
  if (game.paused) {
    ctx.fillStyle = 'rgba(10,14,10,0.6)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.hudText; ctx.font = '700 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — P to resume', VIEW.width / 2, VIEW.height / 2);
  }
}
