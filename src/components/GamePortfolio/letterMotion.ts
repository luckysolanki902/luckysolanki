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

type Point = { x: number; y: number; size: number; color: string; rotation: number; char: string; kind?: string };

// Read the font engine's actual positions, including kerning, the diagonal
// postmark and the compressed text on each wing. No layout reads during flight.
function positions(nodes: Iterable<SVGTextElement>, root: DOMMatrix): Point[] {
  const points: Point[] = [];
  for (const node of nodes) {
    const style = getComputedStyle(node);
    const matrix = root.multiply(node.getScreenCTM()!);
    const size = parseFloat(style.fontSize);
    const rotation = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
    const text = node.textContent!;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === " ") continue;
      const start = node.getStartPositionOfChar(i);
      const end = node.getEndPositionOfChar(i);
      const { x, y } = new DOMPoint((start.x + end.x) / 2, start.y).matrixTransform(matrix);
      points.push({ x, y, size, rotation, color: style.fill, char: text[i], kind: node.dataset.kind });
    }
  }
  return points;
}

function ease(t: number) {
  const p = Math.max(0, Math.min(t, 1));
  return p * p * (3 - 2 * p);
}

// The words leave in reading order, trace a tilted spiral together, then
// unwind line by line. The same path runs backwards when the letter is folded.
function flightPath(start: Point, end: Point, u: number, accent: string) {
  const depth = Math.sin(u * 851.13);
  const radius = .23 + .77 * u;
  const delay = .18 * u + .018 * depth;
  return Array.from({ length: 29 }, (_, j) => {
    const t = j / 28;
    const lift = 1 - ease((t - delay) / .32);
    const settle = ease((t - .49 - delay) / .30);
    const orbit = 1 - lift - settle;
    const angle = 22 * u - 6 * t;
    const dx = radius * Math.cos(angle);
    const dy = radius * Math.sin(angle);
    const x = start.x * lift + end.x * settle + (294 + 229 * dx + 22 * dy + 3 * depth) * orbit;
    const y = start.y * lift + end.y * settle + (159 + 123 * dy - 48 * dx + 3 * depth) * orbit;
    const tilt = start.rotation * lift + (65 * Math.cos(angle) + 16 * depth) * orbit;
    const size = start.size * lift + end.size * settle + (8 + radius * 6 + 2 * depth) * orbit;
    return {
      transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${size / 16})`,
      fill: lift > .6 ? start.color : settle > .86 ? end.color : accent,
      opacity: 1 - orbit * (.24 + .24 * Math.cos(angle + 14 * t) + .14 * depth),
    };
  });
}

// The laptop is fixed at (98, 268) in the plane's drawing space. Send two
// twisting streams towards the nose, then fan out to both wings.
function arrivalPath(end: Point, u: number, accent: string) {
  const depth = Math.sin(u * 851.13);
  const delay = .035 + .38 * u + .028 * depth;
  const phase = 2 * Math.PI * (u + .08 * depth);
  const glint = depth > .92 ? "#ffda93" : depth > .26 ? "#e2f6ff" : accent;
  return Array.from({ length: 25 }, (_, j) => {
    const t = Math.min(1, Math.max(0, (j / 24 - delay) / .56));
    const arc = Math.sin(Math.PI * t);
    const angle = t * 7 + phase;
    const fan = ease((t - .24) / .76);
    const x = 98 + (end.x - 98) * fan + arc * (76 + 52 * Math.cos(angle));
    const y = 268 + (end.y - 268) * fan - arc * (63 + 57 * Math.sin(angle) + depth * 12);
    const tilt = end.rotation * fan + arc * (73 * Math.cos(angle) - 32);
    const size = 3 + (end.size - 3) * fan + arc * (4 + depth * 2.5);
    return {
      transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${size / 16})`,
      fill: t < .7 ? glint : end.color,
      opacity: ease(t / .23) * (1 - arc * (.25 + .22 * depth)),
    };
  });
}

function animateLetters(
  svg: SVGSVGElement, points: Point[], mode: "arriving" | "flying",
  frames: (index: number, accent: string) => Keyframe[], reverse = false,
) {
  const flight = svg.querySelector<SVGGElement>("[data-flight]")!;
  const accent = getComputedStyle(svg).getPropertyValue("--accent");
  const layer = document.createDocumentFragment();
  const duration = mode === "arriving" ? 1750 : 2450;
  const animations = points.map((point, i) => {
    const glyph = document.createElementNS(ns, "text");
    glyph.textContent = point.char;
    if (point.kind) glyph.dataset.kind = point.kind;
    layer.append(glyph);
    const animation = glyph.animate(frames(i, accent), { duration, fill: "both" });
    if (reverse) {
      animation.currentTime = duration;
      animation.playbackRate = -1.55;
    }
    return animation;
  });
  flight.replaceChildren(layer);
  svg.dataset[mode] = "";
  function clear() {
    if (!animations.length) return;
    animations[0].onfinish = null;
    animations.forEach(a => a.cancel());
    animations.length = 0;
    flight.replaceChildren();
    delete svg.dataset[mode];
  }
  animations[0].onfinish = clear;
  return { clear, reverse: () => animations.forEach(a => a.reverse()) };
}

export function summonPlane(svg: SVGSVGElement) {
  const points = positions(svg.querySelectorAll("[data-ink]"), svg.getScreenCTM()!.inverse());
  return animateLetters(svg, points, "arriving", (i, accent) => arrivalPath(points[i], i / points.length, accent));
}

export function moveLetters(svg: SVGSVGElement, reverse: boolean) {
  const root = svg.getScreenCTM()!.inverse();
  const from = positions(svg.querySelectorAll("[data-ink]"), root);
  // The address is the last line of the plane and the first line of the letter.
  const rows = Array.from(svg.querySelectorAll<SVGTextElement>("[data-letter] text"));
  rows.push(rows.shift()!);
  const to = positions(rows, root);
  if (from.length !== to.length || from.some((p, i) => p.char !== to[i].char)) return null;
  return animateLetters(svg, to, "flying", (i, accent) => flightPath(from[i], to[i], i / from.length, accent), reverse);
}
