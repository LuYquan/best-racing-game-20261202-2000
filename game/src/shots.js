// Screenshot staging: deterministic states for ?shot= URLs.
import { trackPointAt } from './track.js';
// Deterministic staged states so each screenshot shows the game at its best.
export function applyShot(game, name) {
  const race = game.race; const cars = race.cars;
  const place = (car, frac, lateral, speedKmh) => { const p = trackPointAt(race.track, race.track.length * frac); car.x = p.x + Math.cos(p.angle + Math.PI / 2) * lateral; car.y = p.y + Math.sin(p.angle + Math.PI / 2) * lateral; car.angle = p.angle; car.speed = speedKmh / 0.55; car.vx = Math.cos(p.angle) * car.speed; car.vy = Math.sin(p.angle) * car.speed; car.progress = race.track.length * frac; car.nearIndex = undefined; };
  if (name === 'start') { // grid formed, lights on, finish line under the cars
    race.state = 'countdown'; race.countdown = 1.05; race.time = 0;
    cars.forEach((c, i) => { const p = trackPointAt(race.track, -40 - Math.floor(i / 2) * 70); const side = i % 2 === 0 ? -48 : 48; c.x = p.x + Math.cos(p.angle + Math.PI / 2) * side; c.y = p.y + Math.sin(p.angle + Math.PI / 2) * side; c.angle = p.angle; c.vx = 0; c.vy = 0; c.speed = 0; c.progress = race.track.length - 40 - Math.floor(i / 2) * 70; });
    return 'start';
  }
  if (name === 'race') { // lap 2, mid-pack fight on a sweeper, speed showing
    race.state = 'racing'; race.time = 87400; race.countdown = 0;
    place(cars[0], 0.42, -30, 212); place(cars[1], 0.425, 42, 218); place(cars[2], 0.408, -52, 204); place(cars[3], 0.44, 10, 196);
    cars.forEach((c, i) => { c.lap = 2; c.checkpoint = 3; c.lapStart = 41000; c.bestLap = 43200 + i * 900; });
    race.positions = [cars[1], cars[0], cars[3], cars[2]];
    return 'race';
  }
  if (name === 'drift') { // hairpin, player sideways, smoke and skid marks
    race.state = 'racing'; race.time = 62300; race.countdown = 0;
    place(cars[0], 0.63, 20, 118); place(cars[1], 0.645, -44, 132); place(cars[2], 0.615, 52, 104); place(cars[3], 0.66, -8, 148);
    cars[0].drifting = true; cars[0].angle += 0.5; cars[0].skid = 1;
    cars.forEach((c, i) => { c.lap = 2; c.checkpoint = 3; c.lapStart = 30000; c.bestLap = 41800 + i * 700; });
    for (let i = 0; i < 26; i++) race.skids.push({ x: cars[0].x - Math.cos(cars[0].angle) * i * 9 + (i % 2 ? 8 : -8), y: cars[0].y - Math.sin(cars[0].angle) * i * 9, a: 0.5 });
    for (let i = 0; i < 14; i++) race.particles.push({ x: cars[0].x - Math.cos(cars[0].angle) * i * 8, y: cars[0].y - Math.sin(cars[0].angle) * i * 8, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.6 + Math.random() * 0.5, max: 1.1, size: 14 + Math.random() * 14, kind: 'smoke' });
    return 'drift';
  }
  if (name === 'finish') { // final lap, player first across the line, results up
    race.state = 'finished'; race.time = 132400; race.countdown = 0;
    place(cars[0], 0.002, -20, 178); place(cars[1], 0.985, 44, 172); place(cars[2], 0.97, -50, 165); place(cars[3], 0.96, 12, 158);
    cars.forEach((c, i) => { c.lap = 3; c.checkpoint = 3; c.bestLap = 40100 + i * 1100; c.finishTime = 132400 + i * 2600; c.finished = true; });
    race.finished = [cars[0], cars[1], cars[2], cars[3]];
    race.positions = [cars[0], cars[1], cars[2], cars[3]];
    race.message = 'YOU WIN'; race.messageUntil = 1e9;
    return 'finish';
  }
  return null;
}
