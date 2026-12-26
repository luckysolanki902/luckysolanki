"use client";

import { useEffect, useId, useState } from "react";
import styles from "./SideProjects.module.css";

type History = { start: string; end: string; downloads: number[] };
const dayMs = 86_400_000;
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

function summarize({ start, end, downloads }: History) {
  // Work backwards from npm's last published day so the most recent week is complete.
  const first = Date.parse(start);
  const weeks = [];
  for (let until = downloads.length; until > 0; until -= 7) {
    const from = Math.max(0, until - 7);
    weeks.push({
      start: first + from * dayMs,
      end: first + (until - 1) * dayMs,
      count: downloads.slice(from, until).reduce((sum, n) => sum + n, 0),
    });
  }
  weeks.reverse();
  const peak = Math.max(1, ...weeks.map(week => week.count));
  const points = weeks.map((week, index) => ({
    ...week,
    x: 4 + index * 392 / (weeks.length - 1),
    y: 84 - 76 * week.count / peak,
  }));
  return {
    start: first,
    end: Date.parse(end),
    total: weeks.reduce((sum, week) => sum + week.count, 0),
    points,
    line: "M" + points.map(point => point.x + " " + point.y).join(" L"),
  };
}

function DownloadChart({ report }: { report: ReturnType<typeof summarize> }) {
  const gradient = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const { points, line, start, end, total } = report;
  const last = points.length - 1;
  const point = points[selected ?? last];
  const period = date.formatRange(point.start, point.end);
  const count = point.count.toLocaleString("en-US") + (point.count === 1 ? " download" : " downloads");

  return <>
    <figcaption>
      <strong>{total.toLocaleString("en-US")}</strong>
      <span>npm downloads<small>365 days through {date.format(end)}</small></span>
    </figcaption>
    <div className={styles.graph}>
      <svg viewBox="0 0 400 90" role="img" aria-label={`Weekly npm downloads for webpilot-cli, ${date.formatRange(start, end)}`}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".4"/>
            <stop offset="1" stopColor="currentColor" stopOpacity=".08"/>
          </linearGradient>
        </defs>
        <path d="M4 84H396" stroke="currentColor" strokeOpacity=".28"/>
        <path d={line + " L396 84 H4 Z"} fill={`url(#${gradient})`}/>
        <path d={line} stroke="currentColor" strokeWidth="2.75" vectorEffect="non-scaling-stroke"
          fill="none" strokeLinejoin="round" strokeLinecap="round"/>
        {selected !== null && <path d={`M${point.x} 4 V84`} stroke="currentColor" strokeOpacity=".55" strokeDasharray="3 3"/>}
        <circle cx={point.x} cy={point.y} r="3.5" fill="currentColor"/>
      </svg>
      <input type="range" min={0} max={last} value={selected ?? last}
        aria-label="Explore weekly npm downloads" aria-valuetext={period + " · " + count}
        onChange={event => setSelected(event.currentTarget.valueAsNumber)}
        onFocus={() => setSelected(index => index ?? last)}
        onBlur={() => setSelected(null)}
        onPointerMove={event => {
          if (event.pointerType !== "mouse" || event.buttons) return;
          const box = event.currentTarget.getBoundingClientRect();
          const fraction = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
          setSelected(Math.round(fraction * last));
        }}
        onPointerLeave={event => { if (event.pointerType === "mouse") setSelected(null); }}/>
      <div aria-hidden="true">
        {selected === null
          ? <><span>{month.format(start)}</span><span>{month.format(end)}</span></>
          : <><span>{period}</span><b>{count}</b></>}
      </div>
    </div>
  </>;
}

export function WebpilotDownloads() {
  const [report, setReport] = useState<ReturnType<typeof summarize> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/api/webpilot-downloads", { signal: controller.signal });
        if (!response.ok) throw new Error("Downloads unavailable");
        setReport(summarize(await response.json()));
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    };
    void load();
    const refresh = window.setInterval(load, dayMs);
    return () => {
      controller.abort();
      window.clearInterval(refresh);
    };
  }, []);

  return (
    <figure>
      {report ? <DownloadChart report={report}/> : (
        <figcaption className={styles.downloadStatus} role="status">
          {failed ? "npm downloads are temporarily unavailable." : "Loading npm downloads…"}
        </figcaption>
      )}
    </figure>
  );
}
