import { layoutNextLine, layoutWithLines, prepareWithSegments } from "@chenglou/pretext";

const ns = "http://www.w3.org/2000/svg";

// Typeset in CSS pixels, then map back to the plane's 560-unit drawing space.
// The last lines on narrow screens wrap around the seated character.
export function arrangeLetter(svg: SVGSVGElement, paragraphs: string[], signature: string, postmark: string) {
  const target = svg.querySelector<SVGGElement>("[data-letter]")!;
  const width = svg.clientWidth;
  const scale = width / 560;
  const size = width >= 480 ? 17 : 16;
  const leading = size * 1.47;
  const inset = width * .235;
  const left = width >= 480 ? inset : 0;
  const measure = width - left - 6;
  const family = getComputedStyle(target).fontFamily;
  const font = size + "px " + family;
  const rows: SVGTextElement[] = [];
  let y = 12;
  function line(text: string, x: number, px: number, kind: string) {
    const node = document.createElementNS(ns, "text");
    node.textContent = text;
    node.setAttribute("x", String(x / scale));
    node.setAttribute("y", String(y / scale));
    node.style.fontSize = px / scale + "px";
    node.dataset.kind = kind;
    rows.push(node);
  }

  line(postmark, left, 11, "origin");
  y += 34;
  for (const [i, text] of paragraphs.entries()) {
    const prepared = prepareWithSegments(text, font);
    const { lineCount } = layoutWithLines(prepared, measure, leading);
    const wrapLast = Math.max(0, Math.ceil((width * .28 - 44) / leading));
    let cursor = { segmentIndex: 0, graphemeIndex: 0 };
    for (let row = 0; ; row++) {
      const x = i === paragraphs.length - 1 && row >= lineCount - wrapLast ? inset : left;
      const next = layoutNextLine(prepared, cursor, width - x - 6);
      if (!next) break;
      line(next.text.trimEnd(), x, size, "body");
      y += leading;
      cursor = next.end;
    }
    y += 14;
  }
  y += 8;
  line(signature, inset, 32, "signature");
  const height = Math.max(354 * scale, y + 12);
  target.setAttribute("transform", "translate(0 " + (height - y - 12) / (2 * scale) + ")");
  target.replaceChildren(...rows);
  svg.parentElement!.style.setProperty("--reading-height", height + "px");
}

type Point = {
  x: number; y: number; size: number; color: string; rotation: number;
  char: string; font: string; stretch: number;
};

// Measure the two printed layouts once, including kerning, the diagonal
// postmark and the compressed widths on the wings. No layout reads in flight.
function positions(nodes: Iterable<SVGTextElement>, root: DOMMatrix): Point[] {
  const points: Point[] = [];
  for (const node of nodes) {
    const style = getComputedStyle(node);
    const matrix = root.multiply(node.getScreenCTM()!);
    const size = parseFloat(style.fontSize);
    const rotation = Math.atan2(matrix.b, matrix.a);
    const font = `${style.fontStyle} ${style.fontWeight} 32px ${style.fontFamily}`;
    const text = node.textContent!;
    // Only the monospaced plane rows use SVG's spacingAndGlyphs.
    const stretch = node.hasAttribute("textLength") ? node.textLength.baseVal.value / (size * .602 * text.length) : 1;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === " ") continue;
      const start = node.getStartPositionOfChar(i);
      const end = node.getEndPositionOfChar(i);
      const { x, y } = new DOMPoint((start.x + end.x) / 2, start.y).matrixTransform(matrix);
      points.push({ x, y, size, rotation, color: style.fill, char: text[i], font, stretch });
    }
  }
  return points;
}

const clamp = (t: number) => Math.max(0, Math.min(t, 1));
function ease(t: number) {
  const p = clamp(t);
  return p * p * (3 - 2 * p);
}

// Cache each distinct letter in its actual typeface and ink once. Asking the
// browser to shape & rasterize rotating text at 368 new scales per frame stalls
// both scrolling and the animation, especially on high-density displays.
function measureFlight(svg: SVGSVGElement, cache: CanvasRenderingContext2D) {
  const root = svg.getScreenCTM()!.inverse();
  const folded = positions(svg.querySelectorAll("[data-ink]"), root);
  const rows = Array.from(svg.querySelectorAll<SVGTextElement>("[data-letter] text"));
  if (!rows.length) return [];
  // The postmark moves from the bottom of the plane to the top of the letter.
  rows.push(rows.shift()!);
  const open = positions(rows, root);
  if (folded.length !== open.length || folded.some((p, i) => p.char !== open[i].char)) return [];
  const light = document.documentElement.dataset.theme === "light";
  const accent = getComputedStyle(svg).getPropertyValue("--accent").trim();
  const tiles = new Map<string, { x: number; y: number; font: string; color: string; char: string }>();
  function ink(point: Point, color = point.color) {
    const key = [point.font, color, point.char].join("|");
    const existing = tiles.get(key);
    if (existing) return existing;
    const tile = { font: point.font, char: point.char, color, x: (tiles.size % 24) * 44, y: Math.floor(tiles.size / 24) * 44 };
    tiles.set(key, tile);
    return tile;
  }
  const letters = folded.map((from, i) => {
    const u = i / folded.length;
    const depth = Math.sin(u * 851.13);
    const glint = depth > .92 ? (light ? "#a9580f" : "#ffda93")
      : depth > .26 ? (light ? "#233d79" : "#e2f6ff") : accent;
    const to = open[i];
    return { from, to, u, depth, start: ink(from), end: ink(to), orbitInk: ink(from, accent), glint: ink(from, glint) };
  });
  cache.canvas.width = 24 * 44;
  cache.canvas.height = Math.ceil(tiles.size / 24) * 44;
  cache.textAlign = "center";
  for (const tile of tiles.values()) {
    cache.font = tile.font;
    cache.fillStyle = tile.color;
    cache.fillText(tile.char, tile.x + 22, tile.y + 32);
  }
  return letters;
}

// Both motions share one clock. A click during the launch steers the letters
// into the spiral from wherever they are, and reversing keeps that same clock.
export function letterMotion(svg: SVGSVGElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const source = document.createElement("canvas").getContext("2d");
  if (!context || !source) return;
  const cache = source;
  const ctx = context;
  let glyphs: ReturnType<typeof measureFlight> = [];
  let frame = 0;
  let last = 0;
  let scale = 1;
  let arrival = 1;
  let reading = 0;
  let opening = false;

  function draw() {
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const { from, to, u, depth, start, end, orbitInk, glint } of glyphs) {
      let { x, y, size, rotation, stretch } = from;
      let ink = start;
      let opacity = 1;
      if (arrival < 1) {
        // Rise from the laptop in a pair of curling streams and fan into the wings.
        const t = clamp((arrival - .028 - .34 * u - .025 * depth) / .54);
        const arc = Math.sin(Math.PI * t);
        const angle = t * 7 + 2 * Math.PI * (u + .08 * depth);
        const fan = ease((t - .24) / .76);
        x = 98 + (x - 98) * fan + arc * (76 + 52 * Math.cos(angle));
        y = 268 + (y - 268) * fan - arc * (46 + 52 * Math.sin(angle) + depth * 12);
        rotation = rotation * fan + arc * (1.28 * Math.cos(angle) - .56);
        size = 3 + (size - 3) * fan + arc * (4 + depth * 2.5);
        opacity = ease(t / .23) * (1 - arc * (.25 + .22 * depth));
        if (t < .7) ink = glint;
      }
      if (reading > 0) {
        // Lift in reading order, orbit collectively, then settle line by line.
        const delay = .17 * u + .016 * depth;
        const lift = 1 - ease((reading - delay) / .32);
        const settle = ease((reading - .48 - delay) / .29);
        const orbit = 1 - lift - settle;
        const angle = 22 * u - 6 * reading;
        const radius = .23 + .77 * u;
        const dx = radius * Math.cos(angle);
        const dy = radius * Math.sin(angle);
        x = x * lift + to.x * settle + (294 + 229 * dx + 22 * dy + 3 * depth) * orbit;
        y = y * lift + to.y * settle + (159 + 123 * dy - 48 * dx + 3 * depth) * orbit;
        rotation = rotation * lift + (1.13 * Math.cos(angle) + .28 * depth) * orbit;
        size = size * lift + to.size * settle + (8 + radius * 6 + 2 * depth) * orbit;
        stretch = 1 + (stretch - 1) * lift;
        if (lift <= .6) ink = settle > .86 ? end : orbitInk;
        opacity *= 1 - orbit * (.24 + .24 * Math.cos(angle + 14 * reading) + .14 * depth);
      }
      if (opacity < .01) continue;
      const factor = size * scale / 32;
      const cos = factor * Math.cos(rotation);
      const sin = factor * Math.sin(rotation);
      ctx.setTransform(cos * stretch, sin * stretch, -sin, cos, x * scale, y * scale);
      ctx.globalAlpha = Math.min(1, opacity);
      ctx.drawImage(cache.canvas, ink.x, ink.y, 44, 44, -22, -32, 44, 44);
    }
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    canvas.width = canvas.height = 0;
    delete svg.dataset.arriving;
    delete svg.dataset.flying;
    glyphs = [];
    cache.canvas.width = cache.canvas.height = 0;
  }

  function tick(time: number) {
    const dt = Math.max(0, time - last);
    last = time;
    arrival = Math.min(1, arrival + dt / (opening ? 600 : 1750));
    reading = clamp(reading + dt / (opening ? 2450 : -1580));
    if (arrival === 1 && reading === Number(opening)) return clear();
    draw();
    frame = requestAnimationFrame(tick);
  }

  function play(action: "arrive" | "open" | "fold") {
    opening = action === "open";
    if (!frame) {
      glyphs = measureFlight(svg, cache);
      if (!glyphs.length) return;
      arrival = action === "arrive" ? 0 : 1;
      reading = action === "fold" ? 1 : 0;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.ceil(svg.clientWidth * ratio);
      canvas.height = Math.ceil(canvas.clientHeight * ratio);
      scale = canvas.width / 560;
      last = performance.now();
      draw();
      frame = requestAnimationFrame(tick);
    }
    if (action === "arrive") svg.dataset.arriving = "";
    else {
      delete svg.dataset.arriving;
      svg.dataset.flying = "";
    }
  }
  return { clear, play };
}
