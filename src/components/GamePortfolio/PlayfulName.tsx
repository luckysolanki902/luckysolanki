"use client";

import { useEffect, useRef } from "react";
import styles from "./PlayfulName.module.css";

const letters = "Lucky Solanki";
const dotIndex = letters.length - 1;
type Point = { x: number; y: number };
const random = (low: number, high: number) =>
  low + Math.random() * (high - low);
const position = ({ x, y }: Point) => `translate(${x}em,${y}em)`;

// Spring from the tall stem of the k to its lower arm. The reverse
// movement sets the ball back in place before the cat lets go.
const grip = { x: 0.205, y: -0.065 };
const contact = 0.54;
function pounce(perch: Point, home: Point, t: number) {
  const outbound = Math.min(1, Math.max(0, (t - 0.16) / 0.29));
  const retreat = Math.min(1, Math.max(0, (t - 0.62) / 0.32));
  const reach = outbound - retreat;
  const arch = 4 * reach * (1 - reach);
  const windup = t < 0.16 ? Math.sin(Math.PI * t / 0.16) : 0;
  return {
    x: perch.x + (home.x - grip.x - perch.x) * reach - 0.045 * windup,
    y: perch.y + (-0.46 - perch.y) * reach - arch * (retreat ? 0.26 : 0.14),
    lift: 0.055 * reach,
    squash: 1 - 0.22 * windup - 0.12 * Math.max(0, 1 - Math.abs(t - contact) / 0.09),
  };
}

// Coordinates relative to the type baseline, in em. Use the left stem on
// split letters so the paws don't float over a gap.
function perches(root: HTMLElement) {
  const unit = parseFloat(getComputedStyle(root).fontSize);
  const left = root.getBoundingClientRect().left;
  return Array.from(
    root.querySelectorAll<HTMLElement>("[data-glyph]"),
    (el) => {
      const letter = el.dataset.glyph!;
      const stem = "Lukylni".includes(letter) ? 0.115 : 0.295;
      return {
        x: (el.getBoundingClientRect().left - left) / unit + stem,
        y: "LkSli".includes(letter) ? -0.64 : -0.46,
      };
    },
  );
}

export function PlayfulName() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current!;
    const cat = root.querySelector<HTMLElement>("[data-cat]")!;
    const ball = root.querySelector<HTMLElement>("[data-ball]")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let loaded = false;
    let frame = 0;
    let stops: Point[] = [];
    let current = 0;
    let facing = 1;
    let previousFace = 1;
    let carrying = false;
    let time = 0;
    let last = 0;
    let duration = 950;
    let action: "sit" | "leap" | "take" | "play" | "return" = "sit";
    let target = 0;
    const pickup = dotIndex - 1;
    let goal = pickup;
    let turns = 0;
    let hasJumpedWithBall = false;
    let toss = 0;
    let chase = false;
    const draw = (now: number) => {
      time += last ? Math.min(64, now - last) : 0;
      last = now;
      const t = Math.min(1, time / duration);
      const from = stops[current],
        to = stops[target];
      const home = { x: stops[dotIndex].x, y: -0.58 };

      // Let the ball get a head start. The cat follows a separate jump arc.
      const jump = chase ? Math.max(0, (t - 0.36) / 0.64) : t;
      let x = from.x + (to.x - from.x) * jump;
      let y =
        from.y +
        (to.y - from.y) * jump -
        (action === "leap"
          ? 4 * jump * (1 - jump) * (0.3 + 0.115 * Math.abs(to.x - from.x))
          : 0);
      const reach =
        grip.x * (previousFace + (facing - previousFace) * Math.min(1, t * 5));
      const chin = { x: x + reach, y: y + grip.y };
      let dot = carrying ? chin : home;
      if (action === "take" || action === "return") {
        const phase = action === "take" ? t : 1 - t;
        const pose = pounce(from, home, phase);
        x = pose.x;
        y = pose.y;
        cat.style.setProperty("--squash", String(pose.squash));
        cat.style.setProperty("--lift", (-pose.lift * 26 / 0.49) + "px");
        // Only the paw can move the dot. Keep the original painted until
        // contact, including when a resize resumes the animation.
        if (phase >= contact) {
          root.dataset.away = "true";
          dot = { x: x + grip.x, y: y + grip.y - pose.lift };
        } else {
          delete root.dataset.away;
          dot = home;
        }
      } else if (chase) {
        const flight = Math.min(1, t / 0.54);
        const rebound = Math.max(0, (t - 0.54) / 0.46);
        dot = {
          x: from.x + (to.x - from.x) * flight + reach * (1 - flight + rebound),
          y:
            from.y +
            (to.y - from.y) * flight -
            0.065 -
            4 * flight * (1 - flight) * 0.47 -
            4 * rebound * (1 - rebound) * 0.23,
        };
      } else if (action === "play") {
        // Drop to the letter, then bat the ball back up to the paw.
        const bounce = t < 0.58 ? t / 0.58 : (t - 0.58) / 0.42;
        dot = {
          x: chin.x + facing * 0.14 * Math.sin(t * Math.PI),
          y: chin.y - toss * 4 * bounce * (1 - bounce) * (t < 0.58 ? 1 : 0.45),
        };
      }
      if (action !== "sit" || time === 0 || t === 1) {
        cat.style.transform = position({ x, y });
        ball.style.transform = position(dot);
      }
      if (t === 1) {
        chase = false;
        current = target;
        previousFace = facing;
        time = 0;
        if (action === "leap") {
          action = "sit";
          duration = random(300, 1250);
        } else if (action === "take" || action === "return") {
          carrying = action === "take";
          hasJumpedWithBall = false;
          turns = carrying ? Math.floor(random(3, 7)) : 0;
          goal = -1;
          action = "sit";
          duration = random(400, 1100);
        } else if (
          current === pickup &&
          (goal === pickup || (carrying && turns === 0))
        ) {
          facing = 1;
          action = carrying ? "return" : "take";
          duration = carrying ? 1050 : 1320;
        } else if (
          carrying &&
          turns > 0 &&
          ((hasJumpedWithBall && action !== "play" && Math.random() < 0.55) ||
            turns === 1)
        ) {
          turns--;
          action = "play";
          toss = random(0.22, 0.48);
          duration = random(850, 1400);
        } else {
          if (goal === current) goal = -1;
          if (
            (carrying && turns === 0) ||
            (!carrying && goal < 0 && current !== pickup && Math.random() < 0.3)
          )
            goal = pickup;
          const options = stops
            .map((_, i) => i)
            .filter(
              (i) =>
                letters[i] !== " " &&
                i !== current &&
                (i !== dotIndex || (!carrying && goal < 0)) &&
                Math.abs(i - current) <= 5 &&
                (goal < 0 || i > current),
            );
          target =
            options[Math.floor(Math.random() * options.length)] ?? pickup;
          if (goal === pickup && current >= pickup - 3) target = pickup;
          if (carrying && turns > 0) turns--;
          facing = target > current ? 1 : -1;
          action = "leap";
          chase = carrying && (!hasJumpedWithBall || Math.random() < 0.55);
          if (carrying) hasJumpedWithBall = true;
          duration =
            (chase ? 880 : 420) +
            Math.abs(stops[target].x - stops[current].x) * 115;
        }
        if (!carrying && action !== "take") delete root.dataset.away;
        cat.dataset.action = action;
        cat.style.setProperty("--face", String(facing));
      }
      frame = requestAnimationFrame(draw);
    };
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!loaded || !visible || document.hidden || motion.matches) {
        if (motion.matches) {
          cat.style.removeProperty("transform");
          cat.style.removeProperty("--squash");
          cat.style.removeProperty("--lift");
          ball.style.removeProperty("transform");
          delete root.dataset.away;
        }
        return;
      }
      stops = perches(root);
      if (carrying && action !== "return") root.dataset.away = "true";
      frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(sync);
    observer.observe(root);
    resize.observe(root);
    document.fonts.ready.then(() => {
      loaded = true;
      sync();
    });
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <span ref={ref} className={styles.name} aria-hidden="true">
      <span className={styles.origin}>
        <span className={styles.cat} data-cat="">
          <svg viewBox="0 0 26 24" fill="currentColor">
            <path className={styles.tail} d="M10 18H4v4H2v-5h2v-1h6z" />
            <path d="M6 18v-6h2V9h2V5h2v2h2v1h4V7h2V5h2v9h-2v1h-2v3h-4v-2h-2v2z" />
            <path
              className={styles.eyes}
              fill="var(--canvas)"
              d="M14 10h2v2h-2zm5 0h2v2h-2z"
            />
            <path className={styles.paw} d="M17 16h4v-1h2v3h-6z" />
          </svg>
        </span>
        <span className={styles.ball} data-ball="" />
      </span>
      {Array.from(letters, (char, i) => (
        <span key={i} data-glyph={char}>
          {i === dotIndex && <span className={styles.stem} />}
          <span
            style={
              i === dotIndex
                ? { WebkitTextFillColor: "transparent" }
                : undefined
            }
          >
            {char}
          </span>
        </span>
      ))}
      .
    </span>
  );
}
