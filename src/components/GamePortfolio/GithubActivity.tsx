"use client";

import { Pin } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { contributionTrail } from "./contributionTrail";
import layout from "./Portfolio.module.css";
import styles from "./GithubActivity.module.css";

type Activity = { days: { date: string; level: number; count: number }[]; total: number };
const formatDay = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function Calendar({ data }: { data: Activity }) {
  const grid = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const [selection, select] = useState<{index: number; pinned: boolean} | null>(null);
  const [tabStop, setTabStop] = useState(0);
  const day = selection && data.days[selection.index];
  const start = new Date(data.days[0].date + "T00:00:00Z").getUTCDay();
  useEffect(() => {
    const el = grid.current!;
    const trail = canvas.current!;
    let stop: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .24 && !el.dataset.lit) {
        el.dataset.lit = "true";
        stop = contributionTrail(el, trail);
      } else if (!entry.isIntersecting) {
        stop?.();
        delete el.dataset.lit;
        select(null);
      }
    }, { threshold: [0, .24] });
    observer.observe(el.parentElement!);
    return () => {
      observer.disconnect();
      stop?.();
      delete el.dataset.lit;
    };
  }, []);

  // Keep the popover outside the horizontal scroller so the top row isn't clipped.
  useLayoutEffect(() => {
    const tip = detail.current;
    const cells = grid.current;
    if (!selection || !tip || !cells) return;
    const cell = cells.children[start + selection.index];
    const scroller = cells.parentElement!;
    const wrapper = tip.parentElement!;
    const position = () => {
      const area = wrapper.getBoundingClientRect();
      const rect = cell.getBoundingClientRect();
      const x = rect.left + rect.width / 2 - area.left;
      const width = tip.offsetWidth;
      const left = Math.max(0, Math.min(x - width / 2, area.width - width));
      const below = rect.top < tip.offsetHeight + 20;
      if (x < 0 || x > area.width) {
        select(null);
        return;
      }
      tip.dataset.side = below ? "below" : "above";
      tip.style.left = left + "px";
      tip.style.top = (below ? rect.bottom + 10 : rect.top - tip.offsetHeight - 10) - area.top + "px";
      tip.style.setProperty("--arrow", Math.min(width - 12, Math.max(12, x - left)) + "px");
    };
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !cells.contains(event.target as Node)) select(null);
    };
    position();
    const resize = new ResizeObserver(position);
    resize.observe(wrapper);
    resize.observe(tip);
    scroller.addEventListener("scroll", position, { passive: true });
    window.addEventListener("scroll", position, { passive: true });
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", dismiss);
    return () => {
      resize.disconnect();
      scroller.removeEventListener("scroll", position);
      window.removeEventListener("scroll", position);
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", dismiss);
    };
  }, [selection, start]);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const offset: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    const step = offset[event.key];
    if (!step || !(event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(data.days.length - 1, Number(event.target.dataset.index) + step));
    (event.currentTarget.children[start + index] as HTMLButtonElement).focus();
  }

  return <>
    <div className={styles.calendar}>
      <div className={styles.heatmapScroll}>
        <div ref={grid} className={styles.heatmap} role="group" aria-label={`${data.total.toLocaleString("en-US")} contributions over the last year`}
          onKeyDown={navigate}
          onPointerLeave={() => select(current => current?.pinned ? current : null)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) select(null); }}>
          {Array.from({ length: start }, (_, i) => <i key={i} aria-hidden="true"/>)}
          {data.days.map(({date, count, level}, i) => (
            <button type="button" key={date} data-level={level} data-index={i}
              aria-label={`${date}: ${count} contribution${count === 1 ? "" : "s"}`}
              tabIndex={i === tabStop ? 0 : -1}
              aria-pressed={selection?.index === i && selection.pinned}
              data-preview={selection?.index === i || undefined}
              onPointerEnter={event => {
                if (event.pointerType === "mouse" && !selection?.pinned) select({index: i, pinned: false});
              }}
              onFocus={event => {
                setTabStop(i);
                if (event.currentTarget.matches(":focus-visible")) select({index: i, pinned: false});
              }}
              onClick={() => select(current => current?.pinned && current.index === i ? null : {index: i, pinned: true})}/>
          ))}
        </div>
      </div>
      <canvas ref={canvas} className={styles.trail} aria-hidden="true"/>
      {day && <div ref={detail} role="tooltip" className={styles.popover}>
        <strong>{day.count.toLocaleString("en-US")} contribution{day.count === 1 ? "" : "s"}</strong>
        <time dateTime={day.date}>{formatDay.format(new Date(day.date))}</time>
        {selection.pinned ? <Pin size={15} aria-hidden="true"/> : <i aria-hidden="true" data-shade={day.level}/>}
      </div>}
    </div>
    <div className={styles.activityCaption}>
      <p><strong>{data.total.toLocaleString("en-US")}</strong> contributions in the last year</p>
      <span className={styles.legend} aria-hidden="true">
        Less {[0, 1, 2, 3, 4].map(level => <i key={level} data-shade={level}/>)} More
      </span>
    </div>
  </>;
}

export function GithubActivity() {
  const [data, setData] = useState<Activity | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/api/github-activity", {signal: controller.signal});
        if (!response.ok) throw Error();
        const activity: Activity = await response.json();
        if (!activity.days?.length) throw Error();
        setData(activity);
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    };
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 3600000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);

  return (
    <section id="github" className={layout.section} aria-label="GitHub activity">
      <div className={layout.sectionHeading}>
        <div><span className={layout.eyebrow}>Building, one day at a time</span><h2>On GitHub.</h2></div>
        <a href="https://github.com/luckysolanki902">View GitHub ↗</a>
      </div>
      {data ? <Calendar data={data}/> : <>
        <div className={styles.heatmapScroll}>
          <p className={styles.heatmapFallback}>{failed ? "The calendar is unavailable right now. Your GitHub profile is still one click away." : "Loading the contribution calendar…"}</p>
        </div>
        <p className={styles.activityCaption}>Public contribution activity from GitHub</p>
      </>}
    </section>
  );
}
