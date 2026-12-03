// Input: keyboard driving plus mouse clicks on menus and buttons.
export class Input {
  constructor(canvas) { this.keys = new Set(); this.mouse = { x: 0, y: 0, clicks: [] }; this.attach(canvas); }
  attach(canvas) {
    window.addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
    canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) * canvas.width / r.width; this.mouse.y = (e.clientY - r.top) * canvas.height / r.height; });
    canvas.addEventListener('mousedown', (e) => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) * canvas.width / r.width; this.mouse.y = (e.clientY - r.top) * canvas.height / r.height; this.mouse.clicks.push({ x: this.mouse.x, y: this.mouse.y }); });
  }
  // Driving controls from the keys: arrows or WASD, Space for the handbrake.
  read() {
    const k = this.keys;
    const up = k.has('ArrowUp') || k.has('w'), down = k.has('ArrowDown') || k.has('s');
    const left = k.has('ArrowLeft') || k.has('a'), right = k.has('ArrowRight') || k.has('d');
    return { throttle: up ? 1 : 0, brake: down ? 1 : 0, steer: (left ? -1 : 0) + (right ? 1 : 0), handbrake: k.has(' ') ? 1 : 0 };
  }
  pressed(key) { return this.keys.has(key); }
  consumeClick() { const c = this.mouse.clicks.shift() || null; if (c) { this.mouse.x = c.x; this.mouse.y = c.y; } return c; }
  inBox(x, y, w, h) { return this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h; }
}
