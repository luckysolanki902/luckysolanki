"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ProjectPreview } from "./ProjectPreview";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, X } from "lucide-react";
import { projects, showcaseStories } from "@/lib/data";
import styles from "./ProjectShowcase.module.css";

const selected = projects.filter(
  (p) => !["blitzit", "maddycustom"].includes(p.slug),
);
const number = (i: number) => String(i).padStart(2, "0");

export function ProjectShowcase() {
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(1);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const viewer = useRef<HTMLDialogElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (index: number, focus = false) => {
    const next = (index + selected.length) % selected.length;
    if (next !== active) setExpanded(false);
    setActive(next);
    if (focus) buttons.current[next]?.focus({ preventScroll: true });
  };
  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = buttons.current.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? selected.length - 1
          : ["ArrowDown", "ArrowRight"].includes(event.key)
            ? index + 1
            : ["ArrowUp", "ArrowLeft"].includes(event.key)
              ? index - 1
              : null;
    if (next !== null) {
      event.preventDefault();
      move(next, true);
    }
  };
  const p = selected[active];
  const story = showcaseStories[p.slug];
  const dragMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.style.setProperty(
        "--drag",
        Math.max(-80, Math.min(80, dx * 0.5)) + "px",
      );
    }
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    if (event.type === "pointerup" && swiped.current && Math.abs(dx) > 32)
      move(active - Math.sign(dx));
    drag.current = null;
    event.currentTarget.style.removeProperty("--drag");
  };
  return (
    <section
      id="projects"
      className={styles.section}
      aria-labelledby="projects-heading"
    >
      <header className={styles.header}>
        <h2 id="projects-heading">Freelance &amp; founder work.</h2>
        <div className={styles.pager}>
          <button
            type="button"
            onClick={() => move(active - 1)}
            aria-label="Previous project"
          >
            <ArrowLeft size={18} />
          </button>
          <span>
            {number(active + 1)} / {number(selected.length)}
          </span>
          <button
            type="button"
            onClick={() => move(active + 1)}
            aria-label="Next project"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </header>
      <div
        className={styles.stage}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          swiped.current = false;
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            id: event.pointerId,
          };
        }}
        onPointerMove={dragMove}
        onPointerUp={release}
        onPointerCancel={release}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (swiped.current && e.detail) {
            e.stopPropagation();
            swiped.current = false;
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            move(active + (e.key === "ArrowLeft" ? -1 : 1), true);
          }
        }}
      >
        {selected.map((item, i) => {
          const offset = (i - active + selected.length) % selected.length;
          const slot = offset === selected.length - 1 ? -1 : offset;
          return (
            <div
              className={styles.slide}
              key={item.slug}
              data-slot={slot}
              inert={slot === 2}
            >
              {item.image && (
                <ProjectPreview
                  src={item.image}
                  alt={item.name + " product interface"}
                  eager={active === i}
                />
              )}
              <button
                className={styles.select}
                type="button"
                aria-label={
                  slot === 0 ? "Enlarge " + item.name : "Show " + item.name
                }
                onClick={() =>
                  slot === 0 ? viewer.current?.showModal() : move(i)
                }
              />
            </div>
          );
        })}
      </div>
      <div
        className={styles.choices}
        role="group"
        aria-label="Choose a project"
        onKeyDown={navigate}
      >
        {selected.map((item, i) => (
          <button
            type="button"
            key={item.slug}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            aria-pressed={active === i}
            aria-controls="project-details"
            onClick={() => move(i)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <article
        id="project-details"
        className={styles.project}
        key={p.slug}
        aria-labelledby="project-title"
      >
        <div className={styles.description} aria-live="polite">
          <span className={styles.context}>
            {p.category === "freelance" ? "Freelance" : "Founder"} · {p.year}
          </span>
          <h3 id="project-title">{p.name}</h3>
          <p className={styles.role}>{p.role.replace(/^(Freelance|Personal project) · /, "")}</p>
        </div>
        <div className={styles.projectBody}>
        <p className={styles.intro}>{story.intro}</p>
        <div className={styles.actions}>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="project-notes"
            onClick={() => setExpanded(!expanded)}
          >
            Behind the build <Plus size={16} aria-hidden="true" />
          </button>
          {p.url && (
            <a href={p.url} target="_blank" rel="noreferrer">
              {story.link} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>
        <div id="project-notes" className={styles.notes} hidden={!expanded}>
          <p>{story.build}</p>
          <dl>
            <dt>Built with</dt>
            <dd>{p.stack.join(" · ")}</dd>
          </dl>
        </div>
        </div>
      </article>
      <dialog
        ref={viewer}
        className={styles.viewer}
        aria-label={p.name + " screenshot"}
        onClick={(e) => {
          if (e.target === e.currentTarget) viewer.current?.close();
        }}
      >
        <button
          type="button"
          aria-label="Close screenshot"
          onClick={() => viewer.current?.close()}
        >
          <X />
        </button>
        {p.image && (
          <ProjectPreview src={p.image} alt={p.name + " enlarged screenshot"} />
        )}
      </dialog>
    </section>
  );
}
