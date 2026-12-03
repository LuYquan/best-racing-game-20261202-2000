// Cinder Circuit — shared constants: roster, tracks, palette, race rules.
export const RACE = { laps: 3, cars: 4, countdownMs: 3200, finishMs: 1500 };
export const VIEW = { width: 1280, height: 720, zoom: 0.7, lookAhead: 90 };
export const PALETTE = { grass: '#3d7a34', grassDark: '#356b2d', asphalt: '#3a3d44', kerbA: '#e8e4da', kerbB: '#d23b2e', line: '#f5f2e8', hud: '#10131a', hudText: '#f5f2e8', accent: '#ffb02e' };
export const CARS = [
  { id: 'comet', name: 'Comet', color: '#e8442e', dark: '#8f1d10', shape: 'wedge', top: 560, accel: 430, brake: 700, grip: 3.4, turn: 2.9, desc: 'Balanced all-rounder' },
  { id: 'dart', name: 'Dart', color: '#ffc21c', dark: '#8a6400', shape: 'needle', top: 620, accel: 380, brake: 640, grip: 2.9, turn: 3.1, desc: 'Fastest top speed, slides wide' },
  { id: 'mule', name: 'Mule', color: '#2e7de8', dark: '#123f7d', shape: 'box', top: 520, accel: 470, brake: 760, grip: 4.2, turn: 2.6, desc: 'Grips hard, brakes late' },
  { id: 'wisp', name: 'Wisp', color: '#37c978', dark: '#14663a', shape: 'pod', top: 540, accel: 520, brake: 680, grip: 3.8, turn: 3.3, desc: 'Quick off the line' },
];
export const TRACKS = [
  { id: 'ember', name: 'Ember Loop', desc: 'Fast sweepers, one hairpin', width: 210 },
  { id: 'cinder', name: 'Cinder Climb', desc: 'Tight, technical, punishes late braking', width: 190 },
];
export function fmtTime(ms) { const t = Math.max(0, ms); const m = Math.floor(t / 60000); const s = Math.floor(t / 1000) % 60; const d = Math.floor(t / 10) % 100; return `${m}:${String(s).padStart(2, '0')}.${String(d).padStart(2, '0')}`; }
