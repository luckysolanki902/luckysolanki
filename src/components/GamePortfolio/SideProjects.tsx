"use client";

import { useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, Expand, Gamepad2,
  Github, Images, LayoutGrid, PanelsTopLeft, Search, Terminal, X,
} from "lucide-react";
import { ProjectPreview, usePreview } from "./ProjectPreview";
import { NpmChart, NpmSummary, useNpmDownloads } from "./NpmDownloads";
import styles from "./SideProjects.module.css";

const github = "https://github.com/luckysolanki902/";
const groups = ["Tools", "Games", "Apps"] as const;
const icons = { All: LayoutGrid, Tools: Terminal, Games: Gamepad2, Apps: PanelsTopLeft };
type Category = keyof typeof icons;
type Screen = [file: string, alt: string];
type Project = {
  name: string;
  category: (typeof groups)[number];
  summary: string;
  url?: string;
  npm?: string;
  screens: Screen[];
};

const npmProjects = [
  {
    name: "webpilot-cli", npm: "webpilot-cli", category: "Tools", url: github + "webpilot",
    summary: "A browser CLI for AI agents. It numbers the controls on a page so agents can click, type and check the result.",
    screens: [],
  },
  {
    name: "CmdJet", npm: "cmdjet", category: "Tools", url: github + "cmdjet",
    summary: "Run builds and tests in parallel over MCP. Your agent sees only new log lines.",
    screens: [],
  },
  {
    name: "Petal", npm: "petal-workspace", category: "Tools", url: github + "petal",
    summary: "A local dashboard showing which coding agents need your input and what’s ready for review.",
    screens: [
      ["petal", "Petal live sessions with Claude awaiting input, Codex ready for review and two agents running"],
      ["petal-details", "Petal handoff showing findings, changes and test results for an OAuth callback"],
    ],
  },
] satisfies Project[];
const projects: Project[] = [
  {
    name: "Orbfall", category: "Games", url: "https://orbfall.luckysolanki.com/",
    summary: "Dodge grenades and watch your jetpack fuel in arena battles for two to four players.",
    screens: [
      ["orbfall", "Orbfall title screen"],
      ["orbfall-whiteout", "Orbfall jetpack flight at Whiteout Ridge"],
      ["orbfall-splitworks", "Orbfall combat in Splitworks"],
      ["orbfall-practice", "Orbfall practice map and difficulty selection"],
    ],
  },
  {
    name: "Ghostplay", category: "Games", url: "https://ghostplay.luckysolanki.com/",
    summary: "Race friends in Wordle or take turns drawing and guessing in Scribble. No sign-up needed.",
    screens: [["spyllio", "Ghostplay’s Wordle and Scribble game picker"]],
  },
  {
    name: "Crashguns", category: "Games",
    summary: "Tap to fire in a one-on-one duel. Every shot sends you flying backward.",
    screens: [["crashguns", "Crashguns lobby"], ["crashguns-match", "Crashguns practice arena"]],
  },
  {
    name: "Rolebird", category: "Apps", url: "https://rolebird.app/",
    summary: "Get daily job matches and let AI autofill applications using your résumé.",
    screens: [["rolebird", "Rolebird daily matches"], ["rolebird-review", "Rolebird application review"]],
  },
  {
    name: "Levelkin", category: "Apps", url: "https://levelkin.rolebird.app/",
    summary: "Check off habits to level up your companion. Miss a day? You keep your XP.",
    screens: [["levelkin", "Levelkin habit tracker"], ["levelkin-checkin", "Levelkin check-in reward"]],
  },
  {
    name: "Decko", category: "Apps", url: "https://decko.vercel.app/",
    summary: "Free engineering courses that quiz you as you go and revisit concepts you missed.",
    screens: [["decko", "Decko course library"], ["decko-lesson", "Decko interactive CSS quiz"]],
  },
  {
    name: "Sleep Right Now", category: "Apps", url: github + "sleep-right-now",
    summary: "Set a bedtime and a snooze limit. When the countdown ends, your Mac shuts down.",
    // Captured from SleepEnforcer's native OverlayView.swift at f320deb.
    screens: [
      ["sleep-shutdown", "Sleep Right Now’s “Shutting Down Now” warning with 0:30 remaining"],
      ["sleep-countdown", "Sleep Right Now’s five-minute bedtime countdown with two snoozes remaining"],
    ],
  },
  ...npmProjects,
  {
    name: "Switchboard AI", category: "Tools", url: github + "switchboard-ai",
    summary: "Use multiple Claude and Codex accounts at once and switch between them easily.",
    screens: [["switchboard", "Switchboard AI dashboard with sample activity across six profiles and usage limits for a Codex profile"]],
  },

  {
    name: "Auto Chess Player", category: "Tools", url: github + "chessdotcom-autoplay-helper",
    summary: "A Stockfish-powered Chrome extension for autoplay on Chess.com. Just a fun experiment.",
    screens: [["chess", "Auto Chess Player extension controls"]],
  },
];
const featured = ["Rolebird", "Switchboard AI", "Orbfall"].map(name => projects.find(item => item.name === name)!);
const file = (id: string) => `/images/side-projects/${id}.webp`;

function PackageHighlight({ project, name, reports, open }: {
  project: Project;
  name: string;
  reports: ReturnType<typeof useNpmDownloads>;
  open: (project: Project, index: number) => void;
}) {
  const [copied, setCopied] = useState(false);
  const command = "npm i " + name;
  const preview = project.screens.length > 0 && (
    <button className={styles.screens} type="button" aria-label={project.name} aria-haspopup="dialog"
      title={"View " + project.name + " screenshots"} onClick={() => open(project, 0)}>
      {reports?.[name] === "Pending" ?
        <><Image src={file(project.screens[0][0])} alt={project.screens[0][1]} fill unoptimized/><Expand size={16}/></> :
        <Images size={17}/>}
    </button>
  );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const node = document.getElementById(name + "-command");
      if (node) window.getSelection()?.selectAllChildren(node);
    }
  };
  return (
    <article className={styles.package} id={name} tabIndex={-1} aria-labelledby={name + "-title"}>
      <div className={styles.packageInfo}>
        <h4 id={name + "-title"}>
          <a href={"https://www.npmjs.com/package/" + name} target="_blank" rel="noreferrer">
            {name}<ArrowUpRight size={18} aria-hidden="true"/>
          </a>
        </h4>
        <p>{project.summary}</p>
      </div>
      <NpmChart name={name} reports={reports}>{preview}</NpmChart>
      <div className={styles.commands}>
        <button type="button" aria-label={copied ? "Copied" : "Copy install command for " + name} onClick={copy}>
          <code id={name + "-command"}>{command}</code>
          {copied ? <Check size={15}/> : <Copy size={15}/>}
          <span className={styles.srOnly} role="status">{copied && "Copied"}</span>
        </button>
        <a href={project.url} aria-label={"Open " + project.name} title={project.name + " on GitHub"} target="_blank" rel="noreferrer">
          <Github size={17} aria-hidden="true"/><span>GitHub</span>
        </a>
        {reports?.[name] !== "Pending" && preview}
      </div>
    </article>
  );
}

function GalleryItem({project, open, highlight = false}: {
  project: Project;
  open: (project: Project, index: number) => void;
  highlight?: boolean;
}) {
  const Title = highlight ? "h3" : "h4";
  const [active, setActive] = useState(0);
  const { screens, name, url } = project;
  const multiple = screens.length > 1;
  const entryX = useRef<number | null>(null);
  const { frame, show } = usePreview<HTMLButtonElement>();
  return (
    <article className={styles.entry} data-category={project.category}>
      {screens.length > 0 && (
        <button ref={frame} type="button" className={styles.preview} aria-haspopup="dialog" aria-label={name}
          onClick={() => open(project, active)}
          onPointerEnter={event => { entryX.current = event.clientX; }}
          onPointerMove={event => {
            if (!multiple || event.pointerType !== "mouse") return;
            if (entryX.current !== null && Math.abs(entryX.current - event.clientX) < 14) return;
            entryX.current = null;
            const rect = event.currentTarget.getBoundingClientRect();
            const portion = (event.clientX - rect.left) / rect.width;
            setActive(Math.max(0, Math.min(screens.length - 1, Math.floor(portion * screens.length))));
          }}
          onPointerLeave={() => setActive(0)}>
          {!show && <noscript><Image src={file(screens[0][0])} alt={screens[0][1]} fill unoptimized className={styles.current}/></noscript>}
          {show && screens.map(([src, alt], i) => (
            <Image key={src} src={file(src)} alt={alt} fill unoptimized
              className={i === active ? styles.current : ""}
              data-fit={src === "chess" || src === "rolebird-review" || src === "levelkin-checkin" ? "contain" : "cover"}/>
          ))}
          <span className={styles.zoom}><Expand size={16}/></span>
          {multiple && <span className={styles.track} aria-hidden="true">
            {screens.map(([id],i) => <i key={id} data-active={i === active}/>)}
          </span>}
        </button>
      )}
      <Title className={styles.entryTitle}>{url ? <a aria-label={`Open ${name}`} href={url} target="_blank" rel="noreferrer">
        {name}<ArrowUpRight size={18} aria-hidden="true"/>
      </a> : name}</Title>
      <p>{project.summary}</p>
    </article>
  );
}

function Viewer({project, initial, close}: {project: Project; initial: number; close: () => void}) {
  const [index, setIndex] = useState(initial);
  const start = useRef<number | null>(null);
  const count = project.screens.length;
  const [id, alt] = project.screens[index];
  const move = (delta: number) => setIndex(i => (i + delta + count) % count);
  const swipe = (event: TouchEvent) => {
    const dx = event.changedTouches[0].clientX - (start.current ?? event.changedTouches[0].clientX);
    if (Math.abs(dx) > 50 && event.changedTouches.length === 1) move(dx < 0 ? 1 : -1);
    start.current = null;
  };
  return (
    <dialog className={styles.dialog} ref={node => { if (node && !node.open) node.showModal(); }}
      aria-labelledby="screen-title" onClose={close}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className={styles.viewer}>
        <header>
          <h3 id="screen-title">{project.name}</h3>
          {count > 1 && <>
            <button type="button" aria-label="Previous screenshot" onClick={() => move(-1)}><ArrowLeft size={19}/></button>
            <span aria-live="polite">{index + 1} / {count}</span>
            <button type="button" aria-label="Next screenshot" onClick={() => move(1)}><ArrowRight size={19}/></button>
          </>}
          <form method="dialog"><button type="submit" aria-label="Close preview"><X size={20}/></button></form>
        </header>
        <div onTouchStart={event => { start.current = event.touches.length === 1 ? event.touches[0].clientX : null; }}
          onTouchEnd={swipe}>
          <ProjectPreview className={styles.large} src={file(id)} alt={alt} eager/>
        </div>
        {count > 1 && <div className={styles.thumbs}>
          {project.screens.map(([src,label],i) => (
            <button key={src} type="button" onClick={() => setIndex(i)} aria-label={label} aria-pressed={i === index}>
              <Image src={file(src)} width={80} height={45} unoptimized alt=""/>
            </button>
          ))}
        </div>}
      </div>
    </dialog>
  );
}

export function SideProjects() {
  const reports = useNpmDownloads();
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [viewer, setViewer] = useState<{ project: Project; index: number } | null>(null);
  function open(project: Project, index: number) {
    setViewer({ project, index });
  }
  function clearFilters() {
    setQuery("");
    setCategory("All");
  }
  const visible = expanded ? projects.filter(item =>
    (category === "All" || item.category === category) &&
    [item.name, item.category, item.summary, item.url, item.npm, item.npm && "npm"].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ) : featured;

  function showPackage(name: string) {
    setExpanded(true);
    setCategory("Tools");
    setQuery("");
    requestAnimationFrame(() => {
      const card = document.getElementById(name);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({
        block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    });
  }

  function toggleGallery() {
    clearFilters();
    setExpanded(!expanded);
    // The same control sits below the previews and above the full index.
    requestAnimationFrame(() => {
      const button = toggleRef.current;
      if (!button) return;
      button.focus({ preventScroll: true });
      if (button.getBoundingClientRect().top < 0) {
        button.closest("section")?.scrollIntoView({
          block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }
    });
  }
  const toggle = (
    <button ref={toggleRef} type="button" className={styles.toggle} aria-expanded={expanded}
      aria-controls="project-list" onClick={toggleGallery}>
      {expanded ? "Show fewer" : `Show all ${projects.length} projects`}
      <ChevronDown size={18} aria-hidden="true"/>
    </button>
  );

  return (
    <section id="side-projects" className={styles.section} aria-labelledby="side-projects-title">
      <header>
        <div className={styles.kicker}>03 &nbsp; / &nbsp; Independent work</div>
        <div className={styles.heading}>
          <h2 id="side-projects-title">Side projects.</h2>
          {expanded && toggle}
        </div>
      </header>
      <div id="project-list">
        {expanded && <div className={styles.toolbar}>
          <div role="group" aria-label="Filter side projects" className={styles.filters}>
            {(["All", ...groups] as const).map(label => {
              const Icon = icons[label];
              return <button key={label} data-category={label} type="button" aria-pressed={category === label}
                onClick={() => setCategory(label)}>
                <Icon size={17} aria-hidden="true"/>{label}
                <sup aria-hidden="true">{label === "All" ? projects.length : projects.filter(p => p.category === label).length}</sup>
              </button>;
            })}
          </div>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true"/>
            <input type="search" aria-label="Search side projects" placeholder="Search projects" value={query}
              onChange={event => setQuery(event.target.value)}/>
          </label>
        </div>}
        <div role="status" className={styles.srOnly}>{visible.length} projects</div>
        {!visible.length && <div className={styles.empty}>No matching projects. <button type="button" onClick={clearFilters}>Clear filters</button></div>}
        {!expanded && <div className={`${styles.shelf} ${styles.featured}`} data-shelf="">
          <div className={styles.grid}>
            {featured.map(item => <GalleryItem key={item.name} project={item} open={open} highlight/>)}
          </div>
          <NpmSummary names={npmProjects.map(item => item.npm)} reports={reports} onSelect={showPackage}/>
        </div>}
        {groups.map(group => {
          const items = expanded ? visible.filter(p => p.category === group) : [];
          const Icon = icons[group];
          return <div key={group} className={styles.shelf} data-shelf="" data-category={group} hidden={!items.length}
            role="group" aria-label={group}>
            <h3><Icon size={26} strokeWidth={1.7} aria-hidden="true"/>{group}</h3>
            <div className={styles.grid}>
              {items.map(item => item.npm ?
                <PackageHighlight key={item.name} project={item} name={item.npm} reports={reports} open={open}/> :
                <GalleryItem key={item.name} project={item} open={open}/>)}
            </div>
          </div>;
        })}
      </div>
      {!expanded && toggle}
      {viewer && <Viewer project={viewer.project} initial={viewer.index} close={() => setViewer(null)}/>}
    </section>
  );
}
