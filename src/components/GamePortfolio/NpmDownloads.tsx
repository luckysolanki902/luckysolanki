"use client";

import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { ArrowDownRight, ChartNoAxesColumn, ChevronRight, Download } from "lucide-react";
import styles from "./SideProjects.module.css";

type History = { start: string; end: string; downloads: number[] };
type Report = History & { total: number };
type Status = Report | "Pending" | "Unavailable" | undefined;
type Reports = Record<string, Status>;

const dayMs = 86_400_000;
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const monthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const number = new Intl.NumberFormat("en-US");

const DownloadContext = createContext<Reports | null>({});

export function useNpmDownloads() {
  return useContext(DownloadContext);
}

export function NpmProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Reports | null>({});
  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    async function load() {
      let retry = 5 * 60_000;
      try {
        const response = await fetch("/api/npm-downloads", { signal: controller.signal });
        if (!response.ok) throw new Error("npm unavailable");
        const data: Record<string, History | { unavailable: true } | null> = await response.json();
        const next: Reports = {};
        retry = dayMs;
        for (const [name, history] of Object.entries(data)) {
          if (!history || "unavailable" in history) {
            next[name] = history ? "Unavailable" : "Pending";
            retry = 3_600_000;
          } else {
            next[name] = { ...history, total: history.downloads.reduce((sum, n) => sum + n, 0) };
          }
        }
        setReports(next);
      } catch {
        if (!controller.signal.aborted) {
          setReports(previous => previous && Object.keys(previous).length ? previous : null);
        }
      }
      if (!controller.signal.aborted) timer = window.setTimeout(load, retry);
    }
    timer = window.setTimeout(load, 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);
  return <DownloadContext.Provider value={reports}>{children}</DownloadContext.Provider>;
}

function bestWeek(reports: Reports | null) {
  if (!reports || Object.values(reports).includes("Unavailable")) return null;
  const published = Object.values(reports).filter((item): item is Report => typeof item === "object");
  if (!published.length) return null;
  // Reports have a common cutoff. Count backwards so dates before a newer launch contribute zero.
  const length = Math.max(...published.map(item => item.downloads.length));
  const days = Array.from({ length }, (_, i) =>
    published.reduce((total, item) => total + (item.downloads.at(-1 - i) ?? 0), 0)
  );
  let total = 0;
  let peak = 0;
  let peakEnd = 0;
  for (let i = 0; i < days.length; i++) {
    total += days[i] - (days[i - 7] ?? 0);
    if (i >= 6 && total > peak) {
      peak = total;
      peakEnd = Date.parse(published[0].end) - (i - 6) * dayMs;
    }
  }
  if (!peak) return null;
  return { total: number.format(peak), range: date.formatRange(peakEnd - 6 * dayMs, peakEnd) };
}

export function NpmMilestone({ className }: { className: string }) {
  const week = bestWeek(useNpmDownloads());
  if (!week) return null;
  return (
    <a href="#side-projects" className={className} title={"Best week on npm, " + week.range}>
      <ChartNoAxesColumn size={17} aria-hidden="true"/>
      <span><strong>{week.total}</strong> npm downloads in one week</span>{" "}
      <small>{week.range}</small>
      <ArrowDownRight size={16} aria-hidden="true"/>
    </a>
  );
}

export function NpmSummary({ names, reports, onSelect }: {
  names: string[];
  reports: Reports | null;
  onSelect: (name: string) => void;
}) {
  const published = reports && Object.values(reports).find(item => typeof item === "object");
  return (
    <div className={styles.npmSummary} role="group" aria-label="npm downloads">
      <div className={styles.summaryLabel}>
        <span><Download size={15} aria-hidden="true"/>npm downloads</span>
        <small>Since launch{published && " · through " + date.format(Date.parse(published.end))}</small>
      </div>
      {names.map(name => {
        const report = reports ? reports[name] : "Unavailable";
        return <button key={name} type="button" onClick={() => onSelect(name)} aria-controls="project-list">
          <span>{name}</span>
          {typeof report === "object" ? <strong>{number.format(report.total)}</strong> : <small>{report ?? "…"}</small>}
          <ChevronRight size={17} aria-hidden="true"/>
        </button>;
      })}
    </div>
  );
}

function series({ start, downloads }: Report, weekly: boolean) {
  // Work backwards from the last reported day, keeping even a partial launch week.
  const first = Date.parse(start);
  const points = [];
  const step = weekly ? 7 : 1;
  for (let until = downloads.length; until > 0; until -= step) {
    const from = Math.max(0, until - step);
    points.push({
      start: first + from * dayMs,
      end: first + (until - 1) * dayMs,
      count: downloads.slice(from, until).reduce((sum, n) => sum + n, 0),
    });
  }
  const peak = Math.max(1, ...points.map(point => point.count));
  const bars = points.length <= 14;
  return points.reverse().map((point, index) => ({
    ...point,
    x: 5 + 390 * (bars ? (index + .5) / points.length : index / (points.length - 1)),
    y: 95 - 87 * point.count / peak,
  }));
}

function Chart({ name, report }: { name: string; report: Report }) {
  const gradient = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const [daily, setDaily] = useState(false);
  const canGroup = report.downloads.length > 60;
  const weekly = canGroup && !daily;
  const points = series(report, weekly);
  const last = points.length - 1;
  const point = points[selected ?? last];
  const bars = points.length <= 14;
  const width = Math.min(46, 270 / points.length);
  const line = "M" + points.map(p => p.x + " " + p.y).join(" L");
  const period = date.formatRange(point.start, point.end);
  const count = number.format(point.count) + (point.count === 1 ? " download" : " downloads");
  const range = date.formatRange(points[0].start, points[last].end);
  const interval = weekly ? "Weekly" : "Daily";

  return <>
    <figcaption>
      <strong>{number.format(report.total)}</strong>
      <span>npm downloads<small>{range}</small></span>
    </figcaption>
    <div className={styles.graph}>
      <svg viewBox="0 0 400 104" role="img" aria-label={interval + " npm downloads for " + name + ", " + range}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".4"/>
            <stop offset="1" stopColor="currentColor" stopOpacity=".08"/>
          </linearGradient>
        </defs>
        <path d="M5 8H395 M5 51.5H395" stroke="currentColor" strokeOpacity=".16" strokeDasharray="3 5"/>
        <path d="M5 95H395" stroke="currentColor" strokeOpacity=".32"/>
        {bars ? points.map(p =>
          <rect key={p.start} x={p.x - width / 2} y={p.y} width={width} height={95 - p.y} rx="3"
            fill="currentColor" opacity={p === point ? 1 : .55}/>
        ) : <>
          <path d={line + " L395 95 H5 Z"} fill={`url(#${gradient})`}/>
          <path d={line} stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke"
            fill="none" strokeLinejoin="round" strokeLinecap="round"/>
          {selected !== null && <path d={`M${point.x} 4 V95`} stroke="currentColor" strokeOpacity=".55" strokeDasharray="3 3"/>}
          <circle cx={point.x} cy={point.y} r="4" fill="currentColor"/>
        </>}
      </svg>
      {last > 0 && <input type="range" min={0} max={last} value={selected ?? last}
        aria-label={interval + " npm downloads for " + name} aria-valuetext={period + " · " + count}
        onChange={event => setSelected(event.currentTarget.valueAsNumber)}
        onFocus={() => setSelected(index => index ?? last)}
        onBlur={() => setSelected(null)}
        onPointerMove={event => {
          if (event.pointerType !== "mouse" || event.buttons) return;
          const box = event.currentTarget.getBoundingClientRect();
          const fraction = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
          setSelected(bars ? Math.min(last, Math.floor(fraction * points.length)) : Math.round(fraction * last));
        }}
        onPointerLeave={event => { if (event.pointerType === "mouse") setSelected(null); }}/>}
      <div aria-hidden="true">
        {selected !== null ? <><span>{period}</span><b>{count}</b></>
          : last === 0 ? <span className={styles.firstDay}>Launch day</span>
          : <><span>{monthDay.format(points[0].start)}</span><span>{monthDay.format(points[last].end)}</span></>}
      </div>
    </div>
    <div className={styles.interval}>
      {canGroup ? ["Weekly", "Daily"].map(label =>
        <button key={label} type="button" aria-pressed={label === interval}
          onClick={() => { setSelected(null); setDaily(label === "Daily"); }}>{label}</button>
      ) : last > 0 && "Daily"}
    </div>
  </>;
}

export function NpmChart({ name, reports, children }: { name: string; reports: Reports | null; children?: ReactNode }) {
  const report = reports ? reports[name] : "Unavailable";
  return (
    <figure>
      {typeof report === "object" ? <Chart key={report.end} name={name} report={report}/> : report === "Pending" ? <>
        {children}
        <figcaption className={styles.pending} role="status">Waiting for npm’s first report.</figcaption>
      </> : (
        <figcaption className={styles.downloadStatus} role="status">
          {report === "Unavailable" ? "npm downloads are temporarily unavailable." : "Loading npm downloads…"}
        </figcaption>
      )}
    </figure>
  );
}
