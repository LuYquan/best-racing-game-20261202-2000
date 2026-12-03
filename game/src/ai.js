// AI drivers: follow the racing line, brake early, stay in the fight.
import { trackPointAt } from './track.js';
// Steer toward a look-ahead point on the racing line; brake before sharp bends.
export function driveAI(car, track, race, dt) {
  const look = trackPointAt(track, car.progress + 150 + car.speed * 0.35);
  const dx = look.x - car.x, dy = look.y - car.y;
  let want = Math.atan2(dy, dx) - car.angle;
  while (want > Math.PI) want -= Math.PI * 2; while (want < -Math.PI) want += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, want * 2.2));
  const bend = curvatureAhead(track, car.progress, 260); // sharp bend ahead: brake early
  const targetSpeed = bend > 0.0016 ? 240 : bend > 0.0009 ? 380 : car.spec.top;
  const throttle = car.speed < targetSpeed * car.skillTop ? 1 : 0;
  const brake = car.speed > targetSpeed * 1.02 ? 1 : 0;
  // Rubber band: a car far behind gets a nudge, a runaway leader is reined in.
  const leader = race.cars.reduce((a, c) => (c.progress > a.progress ? c : a), race.cars[0]);
  const gap = leader.progress - car.progress;
  const boost = gap > 900 ? 1.05 : gap < -900 ? 0.95 : 1;
  return { throttle, brake: brake * car.skillBrake, steer, handbrake: 0, boost };
}
// How sharply the road bends ahead: mean turn per pixel over the next stretch.
export function curvatureAhead(track, progress, ahead) {
  const a0 = trackPointAt(track, progress).angle;
  const a1 = trackPointAt(track, progress + ahead).angle;
  let d = a1 - a0; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) / ahead;
}
