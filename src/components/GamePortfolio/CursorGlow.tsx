"use client";

import { useEffect, useRef } from "react";
import styles from "./Portfolio.module.css";

export function CursorGlow() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = glow.current!;
    const media = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let flash: Animation | undefined;
    let frame = 0;
    let previous = 0;
    let x = 0, y = 0, goalX = 0, goalY = 0;

    const hide = () => {
      light.removeAttribute("data-visible");
      cancelAnimationFrame(frame);
      frame = previous = 0;
      flash?.cancel();
    };
    function follow(now: number) {
      const dt = previous ? Math.min(50, now - previous) : 16;
      const step = 1 - Math.exp(-dt / 68);
      x += (goalX - x) * step;
      y += (goalY - y) * step;
      light.style.transform = `translate3d(${x}px,${y}px,0)`;
      const moving = Math.abs(x - goalX) + Math.abs(y - goalY) > .2;
      previous = moving ? now : 0;
      frame = moving ? requestAnimationFrame(follow) : 0;
    }
    const move = (event: PointerEvent) => {
      const target = event.target;
      if (event.pointerType !== "mouse" || !media.matches || !(target instanceof Element) ||
        target.closest("#playable-room, dialog, input, textarea")) return hide();
      goalX = event.clientX;
      goalY = event.clientY;
      if (!light.hasAttribute("data-visible")) {
        x = goalX;
        y = goalY;
        light.setAttribute("data-visible", "");
      }
      light.toggleAttribute("data-active", !!target.closest("a,button,summary"));
      if (!frame) frame = requestAnimationFrame(follow);
    };
    const pulse = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType !== "mouse" || !media.matches) return;
      move(event);
      if (!light.hasAttribute("data-active") || !light.hasAttribute("data-visible")) return;
      flash?.cancel();
      flash = light.firstElementChild?.animate(
        [{ opacity: 1, transform: "scale(.25)" }, { opacity: 0, transform: "scale(1)" }],
        { duration: 340, easing: "ease-out" },
      );
    };

    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    document.addEventListener("pointermove", move, options);
    document.addEventListener("pointerdown", pulse, options);
    document.documentElement.addEventListener("pointerleave", hide, options);
    window.addEventListener("blur", hide, options);
    window.addEventListener("scroll", hide, options);
    media.addEventListener("change", hide, options);
    return () => {
      controller.abort();
      hide();
    };
  }, []);

  return <div ref={glow} className={styles.cursorGlow} aria-hidden="true"><span/></div>;
}
