// Car physics: arcade handling with grip, drift and off-track slowdown.
import { nearestTrack } from './track.js';
// A car is a point with a heading and a velocity vector; grip bends the vector.
export class Car {
  constructor(spec, isPlayer) { this.spec = spec; this.isPlayer = isPlayer; this.reset(0, 0, 0); }
  reset(x, y, angle) {
    this.x = x; this.y = y; this.angle = angle; this.vx = 0; this.vy = 0;
    this.speed = 0; this.drifting = false; this.offTrack = false; this.scraping = false;
    this.progress = 0; this.lap = 1; this.checkpoint = 0; this.raceTime = 0; this.bestLap = 0;
    this.lapStart = 0; this.finished = false; this.finishTime = 0; this.skid = 0;
    this.skillTop = 1; this.skillBrake = 1; this.lineOffset = 0;
    this.nearIndex = undefined; // first update does a full search, then windows around it
  }
  // One physics step. ctrl: {throttle, brake, steer, handbrake} in [-1, 1].
  update(dt, ctrl, track, fx) {
    const s = this.spec; const ux = Math.cos(this.angle), uy = Math.sin(this.angle);
    const rx = -uy, ry = ux; // right vector
    const fSpeed = this.vx * ux + this.vy * uy; // forward speed
    let lat = this.vx * rx + this.vy * ry; // lateral speed
    const gripNow = s.grip * (this.offTrack ? 0.55 : 1) * (ctrl.handbrake ? 0.35 : 1);
    const turnRate = s.turn * (1 - Math.min(0.55, Math.abs(fSpeed) / 1400)) * Math.sign(fSpeed || 1);
    this.angle += ctrl.steer * turnRate * dt * Math.min(1, Math.abs(fSpeed) / 60 + 0.15);
    const nfx = Math.cos(this.angle), nfy = Math.sin(this.angle);
    // Engine, brake and drag act along the new heading.
    let f2 = this.vx * nfx + this.vy * nfy;
    if (ctrl.throttle) f2 += s.accel * (ctrl.boost || 1) * (this.offTrack ? 0.45 : 1) * dt * Math.max(0, 1 - f2 / s.top);
    if (ctrl.brake) f2 -= (f2 > 20 ? s.brake : s.accel * 0.6) * dt;
    f2 -= f2 * (this.offTrack ? 0.9 : 0.25) * dt; // rolling drag, heavier on grass
    if (Math.abs(f2) < 4 && !ctrl.throttle) f2 = 0;
    // Grip pulls the velocity back toward the heading; too much sideways = drift.
    lat *= Math.exp(-gripNow * dt);
    this.drifting = Math.abs(lat) > 130 || ctrl.handbrake === 1;
    if (this.drifting) { lat *= Math.exp(-0.6 * dt); f2 *= (1 - 0.35 * dt); this.skid = 1; } else this.skid = Math.max(0, this.skid - dt * 2);
    const nrx = -nfy, nry = nfx;
    this.vx = nfx * f2 + nrx * lat; this.vy = nfy * f2 + nry * lat;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.speed = Math.hypot(this.vx, this.vy);
    // Off-track and walls: where the car sits against the centreline.
    const near = nearestTrack(track, this.x, this.y, this.nearIndex);
    this.nearIndex = near.index;
    this.offTrack = near.lateral > track.width / 2;
    if (near.lateral > track.width / 2 + 34) { // scrape the barrier back onto the road
      const push = near.lateral - (track.width / 2 + 34);
      this.x -= near.nx * push; this.y -= near.ny * push;
      const out = this.vx * near.nx + this.vy * near.ny;
      this.vx -= near.nx * out * 1.4; this.vy -= near.ny * out * 1.4;
      this.speed *= 0.72; this.scraping = true; if (fx) fx.spark(this.x, this.y);
    } else this.scraping = false;
    // Progress along the loop, unwrapped so laps can be counted.
    let d = near.dist - this.progress;
    if (d > track.length / 2) d -= track.length; if (d < -track.length / 2) d += track.length;
    if (Math.abs(d) < 200) this.progress += d; else this.progress = near.dist;
    if (this.drifting && fx) fx.smoke(this.x - Math.cos(this.angle) * 18, this.y - Math.sin(this.angle) * 18);
    if (this.skid > 0.5 && fx) fx.skid(this.x, this.y, this.angle);
  }
}
