// Race state: countdown, laps, positions, results.
import { buildTrack, trackPointAt } from './track.js';
import { Car } from './car.js';
import { CARS, RACE } from './config.js';
import { driveAI } from './ai.js';
// Race owns the clock, the grid, laps, positions and the finish order.
export class Race {
  constructor(trackId, carIds, playerIndex) { this.setup(trackId, carIds, playerIndex); }
  setup(trackId, carIds, playerIndex) {
    this.track = buildTrack(trackId); this.playerIndex = playerIndex;
    this.cars = carIds.map((id, i) => new Car(CARS.find((c) => c.id === id), i === playerIndex));
    this.state = 'menu'; this.countdown = 0; this.time = 0; this.finished = [];
    this.skids = []; this.particles = []; this.message = ''; this.messageUntil = 0;
    this.placeOnGrid(); this.grass = null;
    this.cars.forEach((c, i) => { if (!c.isPlayer) { c.skillTop = 0.96 + (i % 3) * 0.015; c.skillBrake = 0.94 + (i % 3) * 0.03; c.lineOffset = (i - 1) * 26; } });
  }
  placeOnGrid() { // two-by-two grid, player last so the start is a fight forward
    this.cars.forEach((c, i) => {
      const row = Math.floor(i / 2), side = i % 2 === 0 ? -48 : 48;
      const p = trackPointAt(this.track, this.track.length - 40 - row * 70);
      c.reset(p.x + Math.cos(p.angle + Math.PI / 2) * side, p.y + Math.sin(p.angle + Math.PI / 2) * side, p.angle);
      c.progress = this.track.length - 40 - row * 70; c.lap = 1; c.checkpoint = 0;
    });
  }
  startRace() { this.placeOnGrid(); this.state = 'countdown'; this.countdown = RACE.countdownMs / 1000; this.time = 0; this.finished = []; this.skids = []; this.particles = []; this.message = ''; }
  player() { return this.cars[this.playerIndex]; }
  positionOf(car) { return (this.positions || this.cars).indexOf(car) + 1; }
  // One race step: countdown, cars, laps, positions, particles.
  update(dt, input, sound) {
    if (this.state === 'countdown') {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      const now = Math.ceil(this.countdown);
      if (now !== before && now > 0 && sound) sound.beep(440, 0.1, 0.1);
      if (this.countdown <= 0) { this.state = 'racing'; if (sound) { sound.beep(880, 0.3, 0.14); sound.startEngine(); } }
      return;
    }
    if (this.state !== 'racing') return;
    this.time += dt * 1000;
    const fx = {
      skid: (x, y, a) => { if (this.skids.length < 600) this.skids.push({ x, y, a }); },
      smoke: (x, y) => { if (this.particles.length < 200) this.particles.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, life: 0.7, max: 0.7, size: 10 + Math.random() * 10, kind: 'smoke' }); },
      spark: (x, y) => { if (this.particles.length < 200) this.particles.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, life: 0.35, max: 0.35, size: 3, kind: 'spark' }); },
    };
    // Drive: player from the keys, rivals from the AI.
    this.cars.forEach((car) => {
      const ctrl = car.isPlayer ? input.read() : driveAI(car, this.track, this, dt);
      car.update(dt, ctrl, this.track, fx);
    });
    this.separateCars();
    this.updateLaps();
    this.updatePositions();
    this.updateParticles(dt);
    // Once the player is home, the rest of the field gets 12 seconds to finish.
    if (this.player().finished && this.time - this.player().finishTime > 12000) {
      this.cars.forEach((c) => { if (!c.finished) { c.finished = true; c.finishTime = this.time; this.finished.push(c); } });
    }
    if (this.finished.length === this.cars.length) this.state = 'finished';
  }
  separateCars() { // soft circle push-apart so the field can rub without stacking
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j];
      const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 52) { const push = (52 - d) / 2; const nx = dx / d, ny = dy / d; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; }
    }
  }
  updateLaps() { // cross the line only counts after the three quarter checkpoints
    const L = this.track.length;
    this.cars.forEach((car) => {
      if (car.finished) return;
      const frac = (((car.progress % L) + L) % L) / L; // wrapped lap fraction
      if (car.checkpoint === 0 && frac > 0.25) car.checkpoint = 1;
      else if (car.checkpoint === 1 && frac > 0.5) car.checkpoint = 2;
      else if (car.checkpoint === 2 && frac > 0.75) car.checkpoint = 3;
      else if (car.checkpoint === 3 && frac < 0.1) {
        car.checkpoint = 0; car.lap += 1;
        const lapMs = this.time - car.lapStart; car.lapStart = this.time;
        if (!car.bestLap || lapMs < car.bestLap) car.bestLap = lapMs;
        if (car.lap > RACE.laps) { car.finished = true; car.finishTime = this.time; this.finished.push(car); if (car.isPlayer) { this.message = this.finished[0] === car ? 'YOU WIN' : `P${this.finished.length} — FINISH`; this.messageUntil = this.time + 4000; } }
        else if (car.isPlayer) { this.message = car.lap === RACE.laps ? 'FINAL LAP' : `LAP ${car.lap}/${RACE.laps}`; this.messageUntil = this.time + 2000; }
      }
    });
  }
  updatePositions() { // order by total distance travelled along the loop
    this.positions = [...this.cars].sort((a, b) => b.progress - a.progress);
  }
  updateParticles(dt) {
    this.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.skids.length > 900) this.skids.splice(0, this.skids.length - 900);
  }
}
