"use client";

import { useEffect, useId, useRef, useState } from "react";
import { arrangeLetter, letterMotion } from "./letterMotion";
import styles from "./ContactBuild.module.css";

// Each line is set to the width of a slice through one fold of the letter.
type Line = [x: number, width: number, text: string];
const nearWing: Line[] = [
  [527, 7, "I"],
  [483, 24, "let"],
  [438, 47, "AI draw"],
  [394, 63, "this plane."],
  [350, 85, "In 2027,"],
  [305, 107, "who still writes"],
  [261, 128, "every line of code"],
  [217, 149, "by hand? Code was how"],
  [172, 170, "I explained my ideas to"],
  [128, 192, "a computer. These days,"],
  [152, 149, "I get there faster"],
  [183, 92, "with a good"],
  [214, 43, "prompt."],
];
const farWing: Line[] = [
  [516, 12, "If"],
  [496, 28, "you"],
  [481, 35, "tap"],
  [462, 50, "“Pay”"],
  [441, 64, "twice,"],
  [423, 78, "do you get"],
  [405, 92, "charged twice?"],
  [387, 107, "Years of work"],
  [369, 121, "with databases,"],
  [351, 128, "backend services,"],
  [333, 142, "Next.js and cloud"],
  [315, 156, "infrastructure taught"],
  [296, 170, "me to test that second"],
  [282, 178, "tap, the timeout and"],
  [302, 156, "the retry that"],
  [323, 128, "follows. I’ll wing"],
  [344, 99, "the art. Never"],
  [364, 78, "production."],
];
const signature = "— Lucky";

const folds = [
  { lines: nearWing, top: 24, style: styles.near },
  { lines: [...farWing, [385, 50, signature], [405, 21, "···"]] as Line[], top: 35, style: styles.far },
  { lines: [[272, 9, "·"], [266, 30, "····"], [262, 41, "······"], [258, 27, "····"], [254, 13, "··"]] as Line[], top: 189, style: styles.fold },
];

const message = folds.map(({lines, top, style}) =>
  <g key={style} className={style}>
    {lines.map(([x, width, words], i) => (
      <text key={i} data-ink={words.startsWith("·") ? undefined : ""} x={x} y={top + i * 11}
        textLength={width} lengthAdjust="spacingAndGlyphs">{words}</text>
    ))}
  </g>
);
const read = (lines: Line[]) => lines.map(line => line[2]).join(" ");

const postmark = "FROM LUCKNOW, INDIA";
const paragraphs = [read(nearWing), read(farWing)];

export function ContactBuild() {
  const scene = useRef<HTMLDivElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const pathId = useId();
  const [open, setOpen] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flight = useRef<ReturnType<typeof letterMotion>>(undefined);

  useEffect(() => {
    const element = scene.current!;
    const svg = art.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    flight.current = letterMotion(svg, canvas.current!);
    const stop = () => flight.current?.clear();
    // The character shares the arcade's large sprite sheet. Fetch it on approach.
    const warm = new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      element.dataset.near = "";
      observer.disconnect();
    }, { rootMargin: "900px 0px" });
    warm.observe(element);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .3 && !element.dataset.entered) {
        element.dataset.entered = "true";
        if (!motion.matches && svg.parentElement!.getAttribute("aria-expanded") === "false") {
          flight.current?.play("arrive");
        }
      } else if (!entry.isIntersecting) {
        delete element.dataset.entered;
        stop();
      }
    }, { threshold: [0, .3] });
    motion.addEventListener("change", stop);

    // Pretext lays out the same words at the actual reading size for this width.
    const layout = () => {
      if (!svg.isConnected || !svg.clientWidth) return;
      if (svg.hasAttribute("data-flying")) stop();
      arrangeLetter(svg, paragraphs, signature, postmark);
    };
    layout();
    observer.observe(element);
    const resize = new ResizeObserver(layout);
    resize.observe(svg);
    if (document.fonts.status === "loading") void document.fonts.ready.then(layout);
    return () => {
      warm.disconnect();
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", stop);
      stop();
    };
  }, []);

  function toggle() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flight.current?.play(open ? "fold" : "open");
    }
    setOpen(!open);
  }

  return (
    <div className={styles.scene} ref={scene}>
      <span className={styles.coder} aria-hidden="true"/>
      <button type="button" className={styles.art}
        aria-label={open ? "Fold back into a paper plane" : "Read Lucky’s paper plane"}
        aria-expanded={open} aria-describedby={open ? pathId + "-copy" : undefined}
        onClick={toggle} onKeyDown={event => { if (open && event.key === "Escape") toggle(); }}>
        <svg ref={art} viewBox="0 0 560 354" aria-hidden="true">
          <defs>
            <path id={pathId} d="M119 274 C156 277 193 241 169 232 C133 219 132 292 190 275 Q222 266 244 228"/>
          </defs>
          <text className={styles.trail}><textPath href={"#" + pathId}>{"· ".repeat(20)}</textPath></text>
          <g className={styles.plane} data-plane="">
            <path className={styles.hit} d="M105 113 551 0 432 265 284 188 237 242 243 168Z"/>
            {message}
            <text data-ink="" className={styles.postmark} transform="translate(250 174) rotate(-28.6)">{postmark}</text>
          </g>
          <g data-letter="" className={styles.letter}/>
        </svg>
        <canvas ref={canvas} width="0" height="0" aria-hidden="true"/>
      </button>
      <span hidden id={pathId + "-copy"}>{postmark}. {paragraphs.join(" ")} {signature}</span>
    </div>
  );
}
