const tau = 2 * Math.PI;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const sweep = 2200;
const drift = 580;
const fade = 410;

// A flourish of light passes over the visible weeks. Each day branches
// off the same curve and turns into its actual square when it arrives.
export function contributionTrail(grid: HTMLElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!context || motion.matches) return;
  const ctx = context;
  const { width, height, left, top } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio, 2);
  const light = document.documentElement.dataset.theme === "light";
  const blue = light ? "#1453ae" : "#80beff";
  const bright = light ? "#1c3f8d" : "#e2f6ff";
  const gold = light ? "#b76a19" : "#ffda93";
  const field = grid.getBoundingClientRect();
  const mid = field.top - top + field.height / 2;
  const loops = width < 600 ? 1 : 2;
  const amplitude = Math.min(field.height * .44, width * .12);
  const path = (u: number, twist = 0) => {
    const a = (u * loops - .16) * tau;
    const r = amplitude * (.94 + .15 * Math.sin(a * 1.5));
    return {
      x: u * width - r * Math.sin(a * 2) * .87 + twist * Math.sin(a * 3),
      y: mid - r * Math.sin(a) + twist * Math.cos(a * 3),
    };
  };
  const days = Array.from(grid.querySelectorAll<HTMLElement>("[data-level]"), (el, i) => {
    const rect = el.getBoundingClientRect();
    const x = rect.left - left + rect.width / 2;
    const y = rect.top - top + rect.height / 2;
    const phase = Math.sin(i * 132.71);
    const u = clamp(x / width + .038 * phase);
    return { el, x, y, size: rect.width, phase, start: path(u), at: u * sweep,
      color: i % 11 === 0 ? gold : i % 3 === 0 ? bright : blue };
  }).filter(day => day.x > 0 && day.x < width);
  for (const day of days) day.el.dataset.pending = "";
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);

  function star(x: number, y: number, size: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const radius = (k % 2 ? .24 : 1) * size;
      ctx.lineTo(x + Math.cos(k * tau / 8) * radius, y + Math.sin(k * tau / 8) * radius);
    }
    ctx.fill();
  }

  function comet(progress: number) {
    const head = path(progress);
    const tail = loops === 1 ? .53 : .31;
    const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 70);
    glow.addColorStop(0, bright);
    glow.addColorStop(.18, blue + "80");
    glow.addColorStop(1, blue + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(head.x - 70, head.y - 70, 140, 140);
    for (const twist of [-12, 9, 0]) {
      ctx.strokeStyle = twist === 0 ? bright : blue;
      ctx.lineWidth = twist === 0 ? 1.6 : .9;
      let previous = head;
      for (let j = 1; j <= 110; j++) {
        const t = j / 110;
        const point = path(progress - t * tail, t * twist * 2);
        ctx.globalAlpha = (1 - t) ** 2 * (twist ? .55 : 1);
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
        previous = point;
      }
    }
    for (let i = 0; i < 280; i++) {
      const age = (i * .618 + progress * 2) % 1;
      const point = path(progress - age * tail);
      const spread = 6 + 53 * age;
      const x = point.x + spread * Math.cos(i * 321.9);
      const y = point.y + spread * Math.sin(i * 18.5 + age);
      ctx.globalAlpha = (1 - age) * (.6 + .4 * Math.sin(i + progress * 24));
      const color = i % 8 === 0 ? gold : i % 2 === 0 ? blue : bright;
      if (i % 13 === 0) star(x, y, 2 + 3 * age, color);
      else {
        ctx.fillStyle = color;
        const s = 1 + 1.5 * (1 - age);
        ctx.fillRect(x, y, s, s);
      }
    }
    ctx.globalAlpha = 1;
    star(head.x, head.y, 10 + 3 * Math.sin(progress * 31), bright);
  }

  let frame = 0;
  let start: number;
  function tick(time: number) {
    start ??= time;
    const elapsed = time - start;
    ctx.clearRect(0, 0, width, height);
    for (const day of days) {
      const age = elapsed - day.at;
      if (age < 0) continue;
      if (age >= drift && day.el.hasAttribute("data-pending")) delete day.el.dataset.pending;
      if (age >= drift + fade) continue;
      const t = clamp(age / drift);
      const p = t * t * (3 - 2 * t);
      const arc = Math.sin(p * Math.PI) * amplitude;
      const x = day.start.x * (1 - p) + day.x * p + arc * (.44 + .48 * day.phase);
      const y = day.start.y * (1 - p) + day.y * p + arc * day.phase;
      ctx.globalAlpha = clamp(t * 5) * (1 - clamp((age - drift) / fade)) ** 2;
      if (t < .78) {
        star(x, y, 1.8 + 3.4 * t, day.color);
      } else {
        const size = day.size * (.28 + .72 * ((t - .78) / .22));
        ctx.fillStyle = day.color;
        ctx.beginPath();
        ctx.roundRect(x - size / 2, y - size / 2, size, size, 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (elapsed < sweep * 1.33) comet(elapsed / sweep);
    if (elapsed < sweep + drift + fade) frame = requestAnimationFrame(tick);
    else stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    for (const day of days) delete day.el.dataset.pending;
    canvas.width = canvas.height = 0;
    grid.parentElement?.removeEventListener("scroll", stop);
    window.removeEventListener("resize", stop);
    motion.removeEventListener("change", stop);
  }
  grid.parentElement?.addEventListener("scroll", stop, { passive: true });
  window.addEventListener("resize", stop);
  motion.addEventListener("change", stop);
  frame = requestAnimationFrame(tick);
  return stop;
}
