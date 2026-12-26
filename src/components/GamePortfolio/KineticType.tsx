"use client";

import { useEffect, useRef } from "react";
import { measureNaturalWidth, prepareWithSegments } from "@chenglou/pretext";
import styles from "./Portfolio.module.css";

// Measure in ems so the letter positions scale with the fluid heading.
// A prefix minus its final glyph gives the kerned start of that glyph.
function measureLetters(phrase: HTMLElement, letters: HTMLElement[]) {
  const style = getComputedStyle(phrase);
  const size = parseFloat(style.fontSize);
  const font = style.fontStyle + " " + style.fontWeight + " " + size + "px " + style.fontFamily;
  const options = { whiteSpace: "pre-wrap" as const, letterSpacing: parseFloat(style.letterSpacing) || 0 };
  const width = (text: string) => measureNaturalWidth(prepareWithSegments(text, font, options)) / size;
  let prefix = "";
  const starts = letters.map(letter => {
    const char = letter.textContent || "";
    prefix += char;
    return width(prefix) - width(char);
  });
  const total = width(prefix);
  return letters.map((letter, i) => {
    const end = starts[i + 1] ?? total;
    letter.style.width = (end - starts[i]) + "em";
    return (starts[i] + end) / (2 * total);
  });
}

export function KineticType({ children }: { children: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const phrase = ref.current!;
    const letters = Array.from(phrase.querySelectorAll("span"));
    const fine = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    let centers: number[] = [];
    let bounds: DOMRect | null = null;
    let frame = 0;
    let last = 0;
    let x = 0;
    let target = 0;
    let strength = 0;
    let intensity = 0;

    document.fonts.ready.then(() => {
      if (!controller.signal.aborted) centers = measureLetters(phrase, letters);
    });

    function tick(time: number) {
      const dt = last ? Math.min(time - last, 50) : 16;
      last = time;
      x += (target - x) * (1 - Math.exp(-dt / 62));
      strength += (intensity - strength) * (1 - Math.exp(-dt / (intensity ? 74 : 120)));
      const still = Math.abs(strength - intensity) < .002 && Math.abs(x - target) < .001;
      if (still) strength = intensity;
      // Pull letters towards the passing spark. Neighbours tilt into its wake.
      centers.forEach((center, i) => {
        const dx = (center - x) * 5.6;
        const lift = strength * Math.exp(-dx * dx);
        const style = letters[i].style;
        style.transform = lift < .001 ? "" : `translate(${-.065 * dx * lift}em,${-.145 * lift}em) rotate(${16 * dx * lift}deg)`;
        style.color = lift < .001 ? "" : "color-mix(in srgb, var(--ink) " + (lift * 94) + "%, currentColor)";
      });
      frame = still ? 0 : requestAnimationFrame(tick);
      if (still) last = 0;
    }

    function move(event: PointerEvent) {
      if (!fine.matches || event.pointerType !== "mouse" || !centers.length) return;
      bounds ??= phrase.getBoundingClientRect();
      target = (event.clientX - bounds.left) / bounds.width;
      if (!strength) x = target;
      intensity = 1;
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function release() {
      bounds = null;
      if (!intensity && !strength) return;
      intensity = 0;
      if (!fine.matches) strength = 0;
      if (!frame) frame = requestAnimationFrame(tick);
    }

    phrase.addEventListener("pointermove", move, options);
    phrase.addEventListener("pointerleave", release, options);
    window.addEventListener("blur", release, options);
    window.addEventListener("scroll", release, options);
    window.addEventListener("resize", release, options);
    fine.addEventListener("change", release, options);
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, [children]);

  return <em ref={ref} className={styles.ink} aria-hidden="true">{Array.from(children, (letter, i) =>
    <span key={i} style={{ animationDelay: (85 + 39 * i) + "ms" }}>{letter}</span>
  )}</em>;
}
