"use client";

import { useEffect } from "react";

export function PageMotion() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = document.querySelectorAll<HTMLElement>(
      "#main-content > section:not(#home, #about), #side-projects [data-shelf], #main-content > footer"
    );
    const observer = new IntersectionObserver((entries) => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-enter", "visible");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px 32px" });
    function watch() {
      observer.disconnect();
      for (const item of targets) {
        if (motion.matches || item.getBoundingClientRect().top < window.innerHeight) {
          item.removeAttribute("data-enter");
        } else {
          item.dataset.enter = "waiting";
          observer.observe(item);
        }
      }
    }
    watch();
    motion.addEventListener("change", watch);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", watch);
      targets.forEach(item => item.removeAttribute("data-enter"));
    };
  }, []);
  return null;
}
