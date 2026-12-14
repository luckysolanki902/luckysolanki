"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Gamepad2, Smartphone, Puzzle, List, Search, Plus, ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { ProjectPreview } from "./ProjectPreview";
import styles from "./SideProjects.module.css";

const github = "https://github.com/luckysolanki902/";
const categories = ["All", "Games", "Apps", "Tools"] as const;
const icons = { All: List, Games: Gamepad2, Apps: Smartphone, Tools: Puzzle };
type Category = (typeof categories)[number];
type Project = {
  name: string;
  category: Exclude<Category, "All">;
  summary: string;
  url?: string;
  screens: [file: string, alt: string][];
};

const projects: Project[] = [
  {
    name: "Orbfall", category: "Games",
    summary: "Jetpack battles for two to four players.",
    screens: [
      ["orbfall", "Orbfall sunset arena"],
      ["orbfall-forest", "Orbfall forest platforms"],
      ["orbfall-night", "Orbfall practice match"],
      ["orbfall-friends", "Orbfall private room"],
    ],
  },
  {
    name: "Rolebird", category: "Apps", url: "https://rolebird.app/",
    summary: "Find jobs and review applications in chat.",
    screens: [["rolebird", "Rolebird daily matches"], ["rolebird-review", "Rolebird application review"]],
  },
  {
    name: "Levelkin", category: "Apps", url: "https://levelkin.rolebird.app/",
    summary: "Grow a companion with each habit check-in.",
    screens: [["levelkin", "Levelkin habit tracker"], ["levelkin-checkin", "Levelkin check-in reward"]],
  },
  {
    name: "Switchboard AI", category: "Tools", url: github + "switchboard-ai",
    summary: "Separate work and personal profiles for Codex and Claude Desktop.",
    screens: [["switchboard", "Switchboard AI profile manager"]],
  },
  {
    name: "Crashguns", category: "Games",
    summary: "One-tap physics duels with friends or bots.",
    screens: [["crashguns", "Crashguns lobby"], ["crashguns-match", "Crashguns practice arena"]],
  },
  {
    name: "Petal", category: "Tools", url: github + "petal",
    summary: "A local task board for coding agents.",
    screens: [["petal", "Petal project board"], ["petal-details", "Petal task details"]],
  },
  {
    name: "Spyllio", category: "Games", url: "https://spyllio.vercel.app/",
    summary: "Multiplayer word and drawing games without a sign-up.",
    screens: [["spyllio", "Spyllio game selection"]],
  },
  {
    name: "Sleep Right Now", category: "Apps", url: github + "sleep-right-now",
    summary: "A macOS bedtime countdown with limited snoozes.",
    screens: [["sleep", "Sleep Right Now bedtime countdown"]],
  },
  {
    name: "Auto Chess Player", category: "Tools", url: github + "chessdotcom-autoplay-helper",
    summary: "A Stockfish-powered Chrome extension for chess study.",
    screens: [["chess", "Auto Chess Player extension controls"]],
  },
];

export function SideProjects() {
  const [category, setCategory] = useState<Category>("All");
  const [project, setProject] = useState(projects[0]);
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const visible = projects.filter(item =>
    (category === "All" || item.category === category) &&
    (item.name + " " + item.summary).toLowerCase().includes(query.trim().toLowerCase())
  );
  const [file, alt] = project.screens[index];
  const count = project.screens.length;
  const move = (by: number) => setIndex(previous => (previous + by + count) % count);

  return (
    <section id="side-projects" className={styles.section} aria-labelledby="side-projects-title">
      <header className={styles.header}>
        <h2 id="side-projects-title">Side projects.</h2>
        <div className={styles.toolbar}>
          <div role="group" aria-label="Filter side projects" className={styles.filters}>
            {categories.map(label => {
              const Icon = icons[label];
              return (
                <button key={label} type="button" aria-pressed={category === label} onClick={() => setCategory(label)}>
                  <Icon size={17} aria-hidden="true"/>{label}
                </button>
              );
            })}
          </div>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true"/>
            <input type="search" aria-label="Search side projects" placeholder="Search" value={query}
              onChange={event => setQuery(event.target.value)}/>
          </label>
        </div>
      </header>
      {visible.length === 0 && <p role="status">No matching projects. <button type="button" onClick={() => {
        setQuery("");
        setCategory("All");
      }}>Clear filters</button></p>}
      {visible.map(item => {
        const id = item.screens[0][0];
        const Icon = icons[item.category];
        const shown = expanded.includes(id);
        return (
          <article key={id} className={styles.entry}>
            <div className={styles.row}>
              <button type="button" className={styles.toggle} aria-label={item.name}
                aria-expanded={shown} aria-controls={`screens-${id}`}
                onClick={() => setExpanded(prev => prev.includes(id) ? prev.filter(key => key !== id) : [...prev, id])}>
                <span className={styles.print}>
                  <Image src={`/images/side-projects/${id}-small.webp`} width={90} height={51} unoptimized alt=""/>
                </span>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.summary}>{item.summary}</span>
                <span className={styles.kind}><Icon size={17} aria-hidden="true"/>{item.category}</span>
                <Plus size={18} className={styles.plus} aria-hidden="true"/>
              </button>
              {item.url && <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.name}`}>
                <ArrowUpRight size={19} aria-hidden="true"/>
              </a>}
            </div>
            <div id={`screens-${id}`} hidden={!shown}>
              {shown && <div className={styles.screens}>
                {item.screens.map(([src, caption], i) => (
                  <ProjectPreview key={src} src={`/images/side-projects/${src}.webp`} alt={caption}
                    onOpen={() => {
                      setProject(item);
                      setIndex(i);
                      dialog.current?.showModal();
                    }}/>
                ))}
              </div>}
            </div>
          </article>
        );
      })}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="screen-title"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <div className={styles.viewer}>
          <header>
            <h3 id="screen-title">{project.name}</h3>
            {count > 1 && <div className={styles.pager}>
              <button type="button" aria-label="Previous screenshot" onClick={() => move(-1)}><ArrowLeft size={18}/></button>
              <span aria-live="polite">{index + 1} / {count}</span>
              <button type="button" aria-label="Next screenshot" onClick={() => move(1)}><ArrowRight size={18}/></button>
            </div>}
            <button type="button" aria-label="Close preview" onClick={() => dialog.current?.close()}><X size={20}/></button>
          </header>
          <ProjectPreview className={styles.large} src={`/images/side-projects/${file}.webp`} alt={alt}/>
        </div>
      </dialog>
    </section>
  );
}
