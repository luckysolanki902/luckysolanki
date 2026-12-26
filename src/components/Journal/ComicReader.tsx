"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, FileText } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { inserts, issueDate, notes, reactions, stories, type Issue, type Shot } from "./issues";
import { Panel } from "./Panel";
import styles from "./ComicReader.module.css";

const narrow = "(max-width: 760px)";
function subscribeLayout(notify: () => void) {
  const media = matchMedia(narrow);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

function Frame({ shot, issue }: { shot: Shot; issue: Issue }) {
  const { art, caption, say, think, fx, end, alt } = shot;
  const index = reactions.findIndex(key => key === art);
  const isPortrait = index >= 0;
  const grid = isPortrait ? 3 : 4;
  const slot = isPortrait ? index : inserts.findIndex(key => key === art);
  const size = 1254 / grid;
  return (
    <div className={styles.frame} data-art={art} data-wide={typeof art === "number" || undefined}>
      {typeof art === "number" ? <Panel issue={issue} index={art} alt={alt}/> : (
        <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
          viewBox={[slot % grid * size + 9, Math.floor(slot / grid) * size + 9, size - 18, size - 18].join(" ")}>
          <image href={isPortrait ? "/images/notes/reactions-anime.webp" : "/images/notes/inserts.webp"}
            width="1254" height="1254"/>
        </svg>
      )}
      {caption && <span className={styles.caption}>{caption}</span>}
      {fx && <span className={styles.sound}>{fx}</span>}
      {(say || think) && <span className={styles.balloon} data-thought={!!think}>{say || think}</span>}
      {end && <span className={styles.ending}>{end}</span>}
    </div>
  );
}

export function ComicReader({issue, children}: {issue: Issue; children: ReactNode}) {
  const index = notes.findIndex(n => n.slug === issue);
  const note = notes[index];
  const pages = stories[issue];
  const next = notes[(index + 1) % notes.length];
  const single = useSyncExternalStore(subscribeLayout, () => matchMedia(narrow).matches, () => false);
  const step = single ? 1 : 2;
  const hash = useSyncExternalStore(subscribeHash, () => location.hash.slice(1), () => "");
  const full = hash === "article" || (issue === "blitzit" && !!hash && !["comic", "main-content"].includes(hash));
  const [position, setPosition] = useState({ page: 0, from: -1 });
  const current = Math.floor(position.page / step) * step;
  const start = useRef<{x:number; y:number} | null>(null);
  const book = useRef<HTMLDivElement>(null);

  // Links to specific chapters still open the original case study.
  useEffect(() => {
    if (full && hash !== "article") {
      const id = requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({block:"start"}));
      return () => cancelAnimationFrame(id);
    }
  }, [full, hash]);

  const turn = useCallback((to: number) => {
    if (to < 0 || to >= pages.length || to === current) return;
    window.dispatchEvent(new Event("comic-turn"));
    setPosition({ page: to, from: current });
    const rect = book.current?.getBoundingClientRect();
    if (rect && rect.top < -5) book.current?.scrollIntoView({block:"start", behavior:"instant"});
  }, [current, pages.length]);

  useEffect(() => {
    if (position.from === -1) return;
    const timer = window.setTimeout(() => setPosition({page: position.page, from: -1}), 680);
    return () => clearTimeout(timer);
  }, [position]);

  useEffect(() => {
    if (full) return;
    function press(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      if (!e.repeat) turn(current + (e.key === "ArrowRight" ? step : -step));
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [full, current, step, turn]);

  const previous = position.from;
  const direction = previous < 0 ? undefined : previous < current ? "next" : "prev";
  const end = current + step >= pages.length;
  return (
    <>
      <div className={styles.reader} id="comic" data-issue={issue}>
        <header className={styles.heading} id="article">
          <div>
            <div className={styles.issue}>Nº {note.number} &nbsp; / &nbsp; {note.kind} &nbsp; / &nbsp; <time dateTime={note.date}>{issueDate(note.date)}</time></div>
            {(!full || issue !== "blitzit") && <h1>{note.title}<span>.</span></h1>}
          </div>
          {full ? <a href="#comic"><BookOpen size={16}/> Read comic</a> :
            <a href="#article"><FileText size={16}/> {issue === "blitzit" ? "Full case study" : "Full text"}</a>}
        </header>
        {!full && <>
          <div className={styles.book} ref={book} data-turn={direction}
            onTouchStart={e => {
              const finger = e.touches[0];
              start.current = e.touches.length === 1 ? {x:finger.clientX, y:finger.clientY} : null;
            }}
            onTouchEnd={e => {
              const finger = e.changedTouches[0];
              if (!start.current || !finger) return;
              const dx = finger.clientX - start.current.x;
              const dy = finger.clientY - start.current.y;
              start.current = null;
              if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) turn(current + (dx < 0 ? step : -step));
            }}
            onTouchCancel={() => { start.current = null; }}>
            {pages.map((shots, i) => {
              const visible = i >= current && i < current + step;
              const leaving = previous >= 0 && i >= previous && i < previous + step;
              if (!visible && !leaving) return null;
              return (
                <section key={i} className={styles.page} aria-hidden={!visible} aria-label={`Page ${i + 1}`}
                  data-page={i+1} data-side={i % 2 ? "right" : "left"} data-state={visible ? "current" : "previous"}>
                  <div className={styles.frames}>
                    {shots.map(shot => <Frame key={shot.art} shot={shot} issue={issue}/>)}
                  </div>
                  <div className={styles.folio} aria-hidden="true"><span>{i % 2 ? "Lucky Solanki" : "Nº " + note.number}</span>0{i+1}</div>
                </section>
              );
            })}
          </div>
          <nav className={styles.controls} aria-label="Comic pages">
            <button type="button" data-comic-turn onClick={()=>turn(current-step)} disabled={!current} aria-label="Previous page">
              <ArrowLeft size={18}/> Previous
            </button>
            <span role="status">{current+1}{!single && "–" + (current+2)} / {pages.length}</span>
            {end ? <Link href={next.href}>{next === notes[0] ? "First issue" : "Next issue"} <ArrowRight size={18}/></Link> :
              <button type="button" data-comic-turn onClick={()=>turn(current+step)}>Next page <ArrowRight size={18}/></button>}
          </nav>
        </>}
      </div>
      <div className={styles.fullText} data-collapsed={!full}>{children}</div>
    </>
  );
}
