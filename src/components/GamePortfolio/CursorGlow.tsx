"use client";

import { useEffect, useRef } from "react";
import styles from "./Portfolio.module.css";

type Point = { x: number; y: number; time: number };
type Spark = Point & { dx: number; dy: number; size: number; gold: boolean; letter?: string };
const radius = 216;
const life = 520;
const tail = 225;

// Paint only the small area around the pointer, even on a retina display.
function makeTrail(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = canvas.height = radius * 2 * ratio;
  canvas.style.width = radius * 2 + "px";
  ctx.scale(ratio, ratio);
  ctx.lineCap = "round";
  ctx.font = "italic 16px Georgia, serif";
  const path: Point[] = [];
  const sparks: Spark[] = [];
  let index = 0;
  let distance = 0;

  function emit(x: number, y: number, time: number, angle: number, speed: number, letter?: string) {
    index++;
    sparks.push({
      x, y, time, letter, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
      size: index % 4 === 0 ? 3.4 : 1.1 + .65 * Math.cos(index * 5),
      gold: index % 7 === 0,
    });
    if (sparks.length > 56) sparks.shift();
  }

  function reset() {
    path.length = sparks.length = distance = 0;
    ctx.clearRect(0, 0, radius * 2, radius * 2);
  }

  function move(x: number, y: number, time: number, letter?: string) {
    const prev = path.at(-1);
    path.push({ x, y, time });
    if (!prev || time - prev.time > 110) return;
    const dx = x - prev.x, dy = y - prev.y;
    const length = Math.hypot(dx, dy);
    if (length > radius) return;
    // Emit by distance, independent of mouse polling rate and refresh rate.
    for (distance += length; distance >= 9; distance -= 9) {
      const p = (distance - 9) / length;
      const angle = index * 2.4;
      emit(x - p * dx, y - p * dy, time, angle, 13 + 8 * Math.sin(index * 7),
        index % 5 === 0 ? letter : undefined);
    }
  }

  function burst(x: number, y: number, time: number, count: number) {
    for (let i = 0; i < count; i++) {
      emit(x, y, time, i * Math.PI * 2 / count + .32, (i % 2 ? 2.4 : 3.8) * count);
    }
  }

  function paint(x: number, y: number, time: number) {
    while (path.length && time - path[0].time > tail) path.shift();
    while (sparks.length && time - sparks[0].time > life) sparks.shift();
    const light = document.documentElement.dataset.theme === "light";
    const blue = light ? "#1b61bd" : "#81c5ff";
    const white = light ? "#27438a" : "#e4f6ff";
    const gold = light ? "#aa5a0a" : "#ffda93";
    ctx.clearRect(0, 0, radius * 2, radius * 2);
    ctx.save();
    ctx.translate(radius - x, radius - y);
    // The second filament unwinds from the first, then disperses into sparks.
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const strength = 1 - (time - a.time) / tail;
      const reach = Math.max(0, 1 - Math.hypot(a.x - x, a.y - y) / radius);
      if (!reach || b.time - a.time > 110) continue;
      for (let strand = 0; strand < 2; strand++) {
        const offset = strand * 8;
        ctx.globalAlpha = strength * reach * (strand ? .42 : .85);
        ctx.lineWidth = strand ? .75 : 1.65 * strength;
        ctx.strokeStyle = strand ? blue : white;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + offset * Math.sin((time - a.time) / 48));
        ctx.lineTo(b.x, b.y + offset * Math.sin((time - b.time) / 48));
        ctx.stroke();
      }
    }
    for (const spark of sparks) {
      const t = (time - spark.time) / life;
      const progress = t * (2 - t);
      const sx = spark.x + spark.dx * progress;
      const sy = spark.y + spark.dy * progress - (spark.letter ? 38 : 7) * t;
      const reach = Math.min(1, (radius - Math.hypot(sx - x, sy - y)) / 52);
      if (reach <= 0) continue;
      ctx.globalAlpha = reach * (1 - t * t) * .88;
      ctx.fillStyle = spark.gold ? gold : spark.size > 2 ? white : blue;
      if (spark.letter) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * spark.dx / 13);
        ctx.fillText(spark.letter, -4, 0);
        ctx.restore();
      } else if (spark.size > 2) {
        const r = spark.size * (1 + .33 * Math.sin(12 * t));
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 1.35);
        ctx.quadraticCurveTo(sx, sy, sx + r, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy + r * 1.35);
        ctx.quadraticCurveTo(sx, sy, sx - r, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy - r * 1.35);
        ctx.fill();
      } else {
        ctx.fillRect(sx, sy, spark.size, spark.size);
      }
    }
    ctx.restore();
    return !!(path.length || sparks.length);
  }

  return { move, burst, paint, reset };
}

export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = ref.current!;
    const media = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let trail: ReturnType<typeof makeTrail>;
    let frame = 0;
    let x = 0, y = 0;
    let moved = false;
    let burst = 0;
    let active: Element | null = null;
    let heading: HTMLElement | null = null;
    let bounds: DOMRect | undefined;
    let words = "";

    const hide = () => {
      if (!light.hasAttribute("data-visible")) return;
      light.removeAttribute("data-visible");
      light.removeAttribute("data-active");
      heading?.style.removeProperty("--shine");
      heading = active = null;
      cancelAnimationFrame(frame);
      frame = burst = 0;
      trail?.reset();
    };
    function follow(now: number) {
      if (moved) {
        moved = false;
        light.style.transform = `translate3d(${x}px,${y}px,0)`;
        let letter: string | undefined;
        if (heading && bounds) {
          const offset = x - bounds.left;
          heading.style.setProperty("--shine", offset + "px");
          letter = words[Math.floor(offset * words.length / bounds.width)]?.trim();
        }
        trail?.move(x, y, now, letter);
        if (burst) trail?.burst(x, y, now, burst);
        burst = 0;
      }
      frame = trail?.paint(x, y, now) ? requestAnimationFrame(follow) : 0;
    }
    const move = (event: PointerEvent) => {
      const target = event.target;
      if (event.pointerType !== "mouse" || !media.matches || !(target instanceof Element) ||
        target.closest("#playable-room, #about, #reviews, dialog, input, textarea, [contenteditable]")) return hide();
      trail ??= makeTrail(light.querySelector("canvas")!);
      x = event.clientX;
      y = event.clientY;
      const title = target.closest<HTMLElement>("h1 em, h2 em, [data-shine], h2:not(:has(em))");
      if (heading !== title) {
        heading?.style.removeProperty("--shine");
        heading = title;
        bounds = heading?.getBoundingClientRect();
        words = heading?.textContent ?? "";
      }
      const control = target.closest("a,button,summary");
      if (control !== active) {
        active = control;
        light.toggleAttribute("data-active", !!active);
        if (active && !active.hasAttribute("data-level")) burst = 6;
      }
      if (event.type === "pointerdown" && event.button === 0) burst = 13;
      moved = true;
      light.toggleAttribute("data-visible", true);
      if (!frame) frame = requestAnimationFrame(follow);
    };
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    document.addEventListener("pointermove", move, options);
    document.addEventListener("pointerdown", move, options);
    document.documentElement.addEventListener("pointerleave", hide, options);
    window.addEventListener("blur", hide, options);
    window.addEventListener("scroll", hide, options);
    window.addEventListener("resize", hide, options);
    media.addEventListener("change", hide, options);
    return () => {
      controller.abort();
      hide();
    };
  }, []);

  return <div ref={ref} className={styles.cursorGlow} aria-hidden="true">
    <canvas width="0" height="0"/>
  </div>;
}
