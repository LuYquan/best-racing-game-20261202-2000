// Track geometry: closed loops from control points, sampled smooth.
import { TRACKS } from './config.js';
export const CONTROL = {
  ember: [[520, 1480], [520, 720], [920, 360], [1720, 300], [2420, 460], [2860, 900], [2680, 1300], [2240, 1140], [1980, 1520], [1480, 1760], [900, 1660]],
  cinder: [[620, 1500], [560, 900], [980, 520], [1500, 760], [1960, 420], [2520, 560], [2820, 1020], [2380, 1380], [2580, 1720], [1800, 1820], [1180, 1560], [760, 1780]],
};
// Catmull-Rom through the control points, closed loop, evenly resampled.
function smoothLoop(points, step) {
  const out = []; const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    for (let t = 0; t < 1; t += step) {
      const t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  return out;
}
// Build a track: resampled centreline, cumulative lengths, start pose.
export function buildTrack(id) {
  const def = TRACKS.find((t) => t.id === id) || TRACKS[0];
  const pts = smoothLoop(CONTROL[id] || CONTROL.ember, 0.05);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const start = trackPointAt({ points: pts, cum, length: cum[pts.length] }, 0);
  return { id, name: def.name, desc: def.desc, width: def.width, points: pts, cum, length: cum[pts.length], start };
}
// Point and heading at a distance along the loop (wraps).
export function trackPointAt(track, dist) {
  const L = track.length; let d = ((dist % L) + L) % L;
  let lo = 0, hi = track.cum.length - 1;
  while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (track.cum[mid] <= d) lo = mid; else hi = mid; }
  const a = track.points[lo], b = track.points[(lo + 1) % track.points.length];
  const seg = track.cum[lo + 1] - track.cum[lo]; const t = seg ? (d - track.cum[lo]) / seg : 0;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
// Nearest centreline sample to a point: distance along, offset, and outward normal.
export function nearestTrack(track, x, y, hint) {
  const n = track.points.length;
  let best = 0, bestD = Infinity;
  if (hint === undefined) {
    for (let i = 0; i < n; i++) { const p = track.points[i]; const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < bestD) { bestD = d; best = i; } }
  } else { // windowed search around the last known sample: the loop folds near itself
    for (let k = -25; k <= 25; k++) { const i = (((hint + k) % n) + n) % n; const p = track.points[i]; const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < bestD) { bestD = d; best = i; } }
  }
  const p = track.points[best];
  const q = track.points[(best + 1) % track.points.length];
  let ax = q[0] - p[0], ay = q[1] - p[1]; const len = Math.hypot(ax, ay) || 1; ax /= len; ay /= len;
  const nx0 = -ay, ny0 = ax; // left normal of travel
  const signed = (x - p[0]) * nx0 + (y - p[1]) * ny0;
  const along = (x - p[0]) * ax + (y - p[1]) * ay;
  let dist = track.cum[best] + along;
  if (dist < 0) dist += track.length; if (dist >= track.length) dist -= track.length;
  const sign = signed >= 0 ? 1 : -1;
  return { dist, lateral: Math.abs(signed), nx: nx0 * sign, ny: ny0 * sign, index: best };
}
