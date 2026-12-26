"use client";

import { useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, Expand, Gamepad2,
  LayoutGrid, PanelsTopLeft, Search, Terminal, X,
} from "lucide-react";
import { ProjectPreview } from "./ProjectPreview";
import styles from "./SideProjects.module.css";

const github = "https://github.com/luckysolanki902/";
const groups = ["Games", "Apps", "Tools"] as const;
const icons = { All: LayoutGrid, Games: Gamepad2, Apps: PanelsTopLeft, Tools: Terminal };
type Category = keyof typeof icons;
type Screen = [file: string, alt: string];
type Project = {
  name: string;
  category: (typeof groups)[number];
  summary: string;
  url?: string;
  screens: Screen[];
};

const webpilot: Project = {
  name: "webpilot-cli", category: "Tools", url: "https://www.npmjs.com/package/webpilot-cli",
  summary: "A browser CLI for AI agents. It numbers the controls on a page so agents can click, type and check the result.",
  screens: [],
};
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
  webpilot,
  {
    name: "CmdJet", category: "Tools", url: github + "cmdjet",
    summary: "Run builds and tests in parallel over MCP. Your agent sees only new log lines.",
    screens: [],
  },
  {
    name: "Switchboard AI", category: "Tools", url: github + "switchboard-ai",
    summary: "Use multiple Claude and Codex accounts at once and switch between them easily.",
    screens: [["switchboard", "Switchboard AI dashboard with sample activity across six profiles and usage limits for a Codex profile"]],
  },
  {
    name: "Petal", category: "Tools", url: github + "petal",
    summary: "A local task board showing what your coding agents changed, tested and left unfinished.",
    screens: [["petal", "Petal project board"], ["petal-details", "Petal task details"]],
  },
  {
    name: "Auto Chess Player", category: "Tools", url: github + "chessdotcom-autoplay-helper",
    summary: "A Stockfish-powered Chrome extension for autoplay on Chess.com. Just a fun experiment.",
    screens: [["chess", "Auto Chess Player extension controls"]],
  },
];
const featured = ["Rolebird", "Switchboard AI", "Orbfall"].map(name => projects.find(item => item.name === name)!);
const file = (id: string) => `/images/side-projects/${id}.webp`;

function PackageHighlight() {
  const [copied, setCopied] = useState(false);
  const command = "npm i webpilot-cli";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const node = document.getElementById("webpilot-command");
      if (node) window.getSelection()?.selectAllChildren(node);
    }
  };
  return (
    <article className={styles.package} id="webpilot-cli">
      <div>
        <div className={styles.kicker}>Open source &nbsp; / &nbsp; npm</div>
        <h4><a href={webpilot.url} aria-label="Open webpilot-cli" target="_blank" rel="noreferrer">
          {webpilot.name}<ArrowUpRight size={23}/>
        </a></h4>
        <p>{webpilot.summary}</p>
        <div className={styles.commands}>
          <button type="button" aria-label={copied ? "Copied" : "Copy install command"} onClick={copy}>
            <code id="webpilot-command">{command}</code>
            {copied ? <Check size={16}/> : <Copy size={15}/>}
            <span className={styles.srOnly} role="status">{copied && "Copied"}</span>
          </button>
          <a href={github + "webpilot"} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15}/></a>
        </div>
      </div>
      <figure>
        <figcaption><strong>577</strong><span>npm downloads<small>Through Dec 24, 2026</small></span></figcaption>
        <div className={styles.graph}>
          <Image src="/images/side-projects/webpilot-downloads.png" width={458} height={158}
            unoptimized alt="webpilot-cli download history on npm, with an early spike in downloads"/>
        </div>
      </figure>
    </article>
  );
}

// The CLI has no screen. Visualize the parallel tasks in its README example.
function CommandDiagram() {
  return (
    <a className={styles.diagram} href={github + "cmdjet"} target="_blank" rel="noreferrer" aria-label="CmdJet on GitHub">
      <svg viewBox="0 0 300 150" aria-hidden="true">
        <path d="M-3 75H55C83 75 76 41 103 41H193C220 41 218 75 244 75H303M55 75C83 75 76 109 103 109H193C220 109 218 75 244 75"/>
        <path className={styles.pulse} d="M-3 75H55C83 75 76 41 103 41H193C220 41 218 75 244 75H303M55 75C83 75 76 109 103 109H193C220 109 218 75 244 75"/>
        <rect x="101" y="26" width="96" height="30" rx="7"/>
        <rect x="101" y="94" width="96" height="30" rx="7"/>
        <text x="149" y="45">git rev-parse</text><text x="149" y="113">pytest</text>
        <circle cx="55" cy="75" r="4"/><circle cx="244" cy="75" r="4"/>
      </svg>
    </a>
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
  return (
    <article className={styles.entry} data-category={project.category}>
      {screens.length ? (
        <button type="button" className={styles.preview} aria-haspopup="dialog" aria-label={name}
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
          {screens.map(([src, alt], i) => (
            <Image key={src} src={file(src)} alt={alt} fill unoptimized
              className={i === active ? styles.current : ""}
              data-fit={src === "chess" || src === "rolebird-review" || src === "levelkin-checkin" ? "contain" : "cover"}/>
          ))}
          <span className={styles.zoom}><Expand size={16}/></span>
          {multiple && <span className={styles.track} aria-hidden="true">
            {screens.map(([id],i) => <i key={id} data-active={i === active}/>)}
          </span>}
        </button>
      ) : <CommandDiagram/>}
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
    [item.name, item.category, item.summary, item.url].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ) : featured;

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
        </div>}
        {groups.map(group => {
          const items = expanded ? visible.filter(p => p.category === group) : [];
          const Icon = icons[group];
          return <div key={group} className={styles.shelf} data-shelf="" data-category={group} hidden={!items.length}
            role="group" aria-label={group}>
            <h3><Icon size={26} strokeWidth={1.7} aria-hidden="true"/>{group}</h3>
            <div className={styles.grid}>
              {items.map(item => item === webpilot ? <PackageHighlight key={item.name}/> :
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
