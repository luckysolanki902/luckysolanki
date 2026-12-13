"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { ProjectPreview } from "./ProjectPreview";
import styles from "./SideProjects.module.css";

const github = "https://github.com/luckysolanki902/";
const categories = ["All", "Apps", "Games", "Tools"] as const;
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
  const visible = projects.filter(item => category === "All" || item.category === category);
  const [file, alt] = project.screens[index];
  const count = project.screens.length;
  const move = (by: number) => setIndex(previous => (previous + by + count) % count);

  return (
    <section id="side-projects" className={styles.section} aria-labelledby="side-projects-title">
      <header className={styles.header}>
        <h2 id="side-projects-title">Side projects.</h2>
        <div role="group" aria-label="Filter side projects" className={styles.filters}>
          {categories.map(label => (
            <button key={label} type="button" aria-pressed={category === label} onClick={() => setCategory(label)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <div className={styles.grid}>
        {visible.map(item => {
          const [cover, description] = item.screens[0];
          return (
            <article key={cover}>
              <ProjectPreview
                className={styles.cover}
                src={`/images/side-projects/${cover}-small.webp`}
                alt={description}
                onOpen={() => {
                  setProject(item);
                  setIndex(0);
                  dialog.current?.showModal();
                }}
              />
              <h3>
                {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.name} <ArrowUpRight size={16} aria-hidden="true"/></a> : item.name}
              </h3>
              <p>{item.summary}</p>
            </article>
          );
        })}
      </div>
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
