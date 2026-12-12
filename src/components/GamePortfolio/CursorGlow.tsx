"use client";

import { useEffect, useRef } from "react";
import styles from "./Portfolio.module.css";

export function CursorGlow() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = glow.current!;
    const media = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let flash: Animation | undefined;

    const hide = () => {
      light.removeAttribute("data-visible");
      flash?.cancel();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !media.matches) return hide();
      light.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      if (!light.hasAttribute("data-visible")) light.setAttribute("data-visible", "");
    };
    const pulse = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType !== "mouse" || !media.matches) return;
      move(event);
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
    media.addEventListener("change", hide, options);
    return () => {
      controller.abort();
      flash?.cancel();
    };
  }, []);

  return <div ref={glow} className={styles.cursorGlow} aria-hidden="true"><span/></div>;
}
