"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Bot, ScanSearch, ListChecks, type LucideIcon } from "lucide-react";
import styles from "./TechStack.module.css";

const toolIcons: Record<string, { icon: LucideIcon; color: string }> = {
  agents: { icon: Bot, color: "#c5b4e8" },
  rag: { icon: ScanSearch, color: "#86bdd1" },
  evals: { icon: ListChecks, color: "#c4cf96" },
};

const groups = [
  { label: "Backend", tools: [
    ["TypeScript", "typescript"], ["Node.js", "nodedotjs"], ["Fastify", "fastify"],
    ["Python", "python"], ["Socket.IO", "socketdotio"],
  ] },
  { label: "Data & storage", tools: [
    ["MongoDB", "mongodb"], ["PostgreSQL", "postgresql"], ["Redis", "redis"],
    ["Drizzle", "drizzle"], ["AWS S3", "s3"],
  ] },
  { label: "Applied AI", tools: [
    ["OpenAI", "openai"], ["LLM agents", "agents"], ["MCP", "mcp"],
    ["RAG", "rag"], ["AI evals", "evals"],
  ] },
  { label: "Web & delivery", tools: [
    ["React", "react"], ["Next.js", "nextdotjs"], ["Docker", "docker"],
    ["Cloudflare", "cloudflare"], ["Git", "git"],
  ] },
] as const;

const spark = "M0 -8 Q1 -1 7 0 Q1 1 0 8 Q-1 1 -7 0 Q-1 -1 0 -8Z";

function ToolRow({label, tools}: (typeof groups)[number]) {
  const id = useId();
  const marker = useRef<SVGGElement>(null);
  const [tabStop, setTabStop] = useState(0);

  function locate(item: HTMLLIElement, glide = true) {
    const point = marker.current;
    if (!point) return;
    const content = item.firstElementChild as HTMLElement;
    // Anchor to the label, even when the pointer is in the whitespace beside it.
    point.toggleAttribute("data-glide", glide && getComputedStyle(point).opacity !== "0");
    point.style.transform = `translateX(${content.offsetLeft + content.offsetWidth / 2}px)`;
  }

  function navigate(event: KeyboardEvent<HTMLLIElement>, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Enter" && !event.repeat) pluck(event.currentTarget);
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + tools.length) % tools.length;
    (event.currentTarget.parentElement!.children[next] as HTMLLIElement).focus();
  }

  function pluck(item: HTMLLIElement, touch = false) {
    const line = marker.current?.ownerSVGElement;
    if (!line || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Let the two halves of the pulse travel out independently of the cursor.
    const content = item.firstElementChild as HTMLElement;
    const origin = content.offsetLeft + content.offsetWidth / 2;
    const reach = Math.min(line.clientWidth * .42, 290);
    for (const wave of line.querySelectorAll("[data-direction]")) {
      const direction = Number(wave.getAttribute("data-direction"));
      wave.getAnimations().forEach(animation => animation.cancel());
      wave.animate([
        {transform: `translateX(${origin}px) scale(${direction},.25)`, opacity: 0},
        {transform: `translateX(${origin + direction * 36}px) scale(${direction},1)`, opacity: 1, offset: .18},
        {transform: `translateX(${origin + direction * reach}px) scale(${direction},.45)`, opacity: 0},
      ], {duration: 760, easing: "cubic-bezier(.22,.62,.3,1)"});
    }
    if (touch) {
      content.animate([
        {transform:"translateY(1px)"},
        {transform:"translateY(-4px)", color:"var(--accent)", offset:.3},
        {transform:"none"},
      ], {duration:480, easing:"ease-out"});
    }
  }

  return (
    <div className={styles.row}>
      <h3 id={id}>
        <span>{label}</span>
        <em aria-hidden="true">{label}</em>
      </h3>
      <ul aria-labelledby={id} onPointerLeave={event => {
        const focused = event.currentTarget.querySelector<HTMLLIElement>(":focus-visible");
        if (focused) locate(focused);
      }}>
        {tools.map(([name, icon], index) => {
          const custom = toolIcons[icon];
          return (
            <li key={name} tabIndex={index === tabStop ? 0 : -1}
              onFocus={event => { setTabStop(index); locate(event.currentTarget); }}
              onKeyDown={event => navigate(event, index)}
              onPointerEnter={event => locate(event.currentTarget, event.pointerType === "mouse")}
              onPointerUp={event => { if (event.button === 0) pluck(event.currentTarget, event.pointerType !== "mouse"); }}>
              <span>
                {custom ? <custom.icon size={22} color={custom.color} aria-hidden="true"/>
                  : <Image src={`/icons/stack/${icon}.svg`} width={22} height={22} alt=""/>}
                {name}
              </span>
            </li>
          );
        })}
      </ul>
      <svg className={styles.rule} height="41" width="100%" aria-hidden="true">
        <defs>
          <linearGradient id={id + "-ink"} x1="-90" x2="90" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--line)"/>
            <stop offset=".5" stopColor="var(--accent)"/>
            <stop offset="1" stopColor="var(--line)"/>
          </linearGradient>
          <linearGradient id={id + "-tail"}>
            <stop stopColor="var(--accent)" stopOpacity="0"/>
            <stop offset=".76" stopColor="var(--accent)"/>
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <g transform="translate(0 20.5)">
          <line x2="100%" stroke="var(--line)"/>
          <g ref={marker} className={styles.marker}>
            <rect x="-90" y="-.5" width="180" height="1" fill="var(--canvas)"/>
            <path className={styles.arc} d="M-90 0 C-32 0 -29 -9 0 -9 S32 0 90 0" stroke={`url(#${id}-ink)`} fill="none" vectorEffect="non-scaling-stroke"/>
            <path className={styles.star} d={spark} fill="var(--accent)"/>
            <circle r="1.6" fill="var(--text)"/>
          </g>
          {[-1,1].map(direction => <g key={direction} data-direction={direction} opacity="0" fill="var(--accent)">
            <path d="M-90 0 C-30 0 -20 -5 0 -5 Q15 -5 28 0" stroke={`url(#${id}-tail)`} fill="none"/>
            <path d={spark} transform="translate(0 -5) scale(.67)"/>
            <path d={spark} transform={`translate(-23 ${direction > 0 ? -13 : 5}) scale(.38)`}/>
          </g>)}
        </g>
      </svg>
    </div>
  );
}

export function TechStack() {
  return (
    <div role="group" aria-label="Technology skills" className={styles.stack}>
      {groups.map(group => <ToolRow key={group.label} {...group}/>)}
    </div>
  );
}
