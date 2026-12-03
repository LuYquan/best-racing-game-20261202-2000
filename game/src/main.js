// Cinder Circuit — boot, game loop and screen state machine.
import { Input } from './input.js';
import { Race } from './race.js';
import { renderAll, makeGrass } from './render.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';
import { CARS, TRACKS, VIEW } from './config.js';
export class Game {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas); this.sound = new SoundBank();
    this.carIndex = 0; this.trackIndex = 0; this.screen = 'menu';
    this.race = new Race(TRACKS[0].id, CARS.map((c) => c.id), 3);
    this.cam = { x: 0, y: 0 }; this.shake = 0; this.paused = false; this.last = 0;
    this.menuSel = { car: 0, track: 0 };
    this.grassTile = null; this.shotMode = null;
  }
  startRace() {
    const order = [CARS[this.menuSel.car], ...CARS.filter((_, i) => i !== this.menuSel.car)];
    this.race = new Race(TRACKS[this.menuSel.track].id, order.map((c) => c.id), 0);
    this.race.startRace(); this.screen = 'race'; this.paused = false;
    this.sound.ensure(); this.sound.startEngine();
  }
  // Fixed-step loop; the menu runs on the same clock as the race.
  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now;
    this.update(dt); renderAll(this);
    requestAnimationFrame((t) => this.loop(t));
  }
  update(dt) {
    const input = this.input;
    if (input.pressed('m') || input.pressed('M')) { this.sound.toggle(); input.keys.delete('m'); input.keys.delete('M'); }
    if (this.screen === 'menu') { this.updateMenu(); return; }
    if (this.shotMode) return; // staged screenshot: frozen, still rendered
    if (input.pressed('p') || input.pressed('P')) { this.paused = !this.paused; input.keys.delete('p'); input.keys.delete('P'); }
    if (this.paused) return;
    const race = this.race;
    if (input.pressed('r') || input.pressed('R')) { this.startRace(); input.keys.delete('r'); input.keys.delete('R'); return; }
    if (race.state === 'finished' && input.pressed('Enter')) { this.race = new Race(TRACKS[this.menuSel.track].id, CARS.map((c) => c.id), 3); this.screen = 'menu'; input.keys.delete('Enter'); return; }
    race.update(dt, input, this.sound);
    const p = race.player();
    this.sound.setEngine(p.speed / p.spec.top, race.state === 'racing');
    this.shake = Math.max(0, this.shake - dt * 30);
    if (p.scraping) this.shake = 6;
    // Camera follows the player with a look-ahead in the direction of travel.
    const tx = p.x + Math.cos(p.angle) * VIEW.lookAhead - VIEW.width / VIEW.zoom / 2;
    const ty = p.y + Math.sin(p.angle) * VIEW.lookAhead - VIEW.height / VIEW.zoom / 2;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 5);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 5);
    if (race.state === 'finished' && !this._fanfare) { this._fanfare = true; this.sound.fanfare(); }
  }
  updateMenu() {
    const input = this.input;
    let click;
    while ((click = input.consumeClick())) this.handleMenuClick(click.x, click.y);
    if (input.pressed('Enter')) { this.startRace(); input.keys.delete('Enter'); }
    if (input.pressed('ArrowLeft')) { this.menuSel.car = (this.menuSel.car + CARS.length - 1) % CARS.length; input.keys.delete('ArrowLeft'); }
    if (input.pressed('ArrowRight')) { this.menuSel.car = (this.menuSel.car + 1) % CARS.length; input.keys.delete('ArrowRight'); }
    if (input.pressed('ArrowUp')) { this.menuSel.track = (this.menuSel.track + TRACKS.length - 1) % TRACKS.length; input.keys.delete('ArrowUp'); }
    if (input.pressed('ArrowDown')) { this.menuSel.track = (this.menuSel.track + 1) % TRACKS.length; input.keys.delete('ArrowDown'); }
  }
  handleMenuClick(x, y) {
    const input = this.input; input.mouse.x = x; input.mouse.y = y;
    const carY = 430, trackY = 560;
    CARS.forEach((c, i) => { const cx = 90 + i * 290; if (input.inBox(cx, carY, 260, 92)) this.menuSel.car = i; });
    TRACKS.forEach((t, i) => { const tx = 340 + i * 300; if (input.inBox(tx, trackY, 280, 64)) this.menuSel.track = i; });
    if (input.inBox(490, 650, 300, 56)) this.startRace();
  }
  boot() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    this.canvas.width = VIEW.width; this.canvas.height = VIEW.height;
    this.grassTile = makeGrass(7, 512, 512);
    // Centre the camera on the start line for the menu backdrop.
    const s = this.race.track.start;
    this.cam.x = s.x - VIEW.width / VIEW.zoom / 2; this.cam.y = s.y - VIEW.height / VIEW.zoom / 2;
    if (shot) { this.race = new Race(TRACKS[0].id, CARS.map((c) => c.id), 0); this.shotMode = applyShot(this, shot) || shot; this.screen = 'race'; }
    // Stage the camera on the player for screenshots; the menu centres on the start line.
    if (this.shotMode) { const p = this.race.player(); this.cam.x = p.x + Math.cos(p.angle) * VIEW.lookAhead - VIEW.width / VIEW.zoom / 2; this.cam.y = p.y + Math.sin(p.angle) * VIEW.lookAhead - VIEW.height / VIEW.zoom / 2; }
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }
}
const game = new Game(document.getElementById('game'));
window.__game = game; // debug handle for automated playtests
game.boot();
