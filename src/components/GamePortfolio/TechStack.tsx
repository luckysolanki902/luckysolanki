"use client";

import { useId, useRef, type PointerEvent } from "react";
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

function ToolRow({label, tools}: (typeof groups)[number]) {
  const id = useId();
  const marker = useRef<SVGGElement>(null);
  const center = useRef<number | null>(null);

  function locate(event: PointerEvent<HTMLLIElement>) {
    const point = marker.current;
    if (!point) return;
    const item = event.currentTarget;
    const content = item.firstElementChild as HTMLElement;
    // Start under the first label. Only glide between tools in the same row.
    point.toggleAttribute("data-glide", center.current !== null && event.pointerType === "mouse");
    center.current = content.offsetLeft + content.offsetWidth / 2;
    point.style.transform = `translateX(${center.current}px)`;
  }

  function follow(event: PointerEvent<HTMLLIElement>) {
    const point = marker.current;
    if (!point || center.current === null || event.pointerType !== "mouse") return;
    const x = event.currentTarget.offsetLeft + event.nativeEvent.offsetX;
    point.toggleAttribute("data-glide", true);
    point.style.transform = `translateX(${center.current + (x - center.current) * .24}px)`;
  }

  function pluck(event: PointerEvent<HTMLLIElement>) {
    if (event.button !== 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const point = marker.current;
    if (!point || center.current === null) return;
    // Let the two halves of the pulse travel out independently of the cursor.
    const line = point.ownerSVGElement!;
    const origin = point.getCTM()?.e ?? center.current;
    const reach = Math.min(line.clientWidth * .42, 290);
    for (const wave of line.querySelectorAll("path[data-direction]")) {
      const direction = Number(wave.getAttribute("data-direction"));
      wave.getAnimations().forEach(animation => animation.cancel());
      wave.animate([
        {transform: `translateX(${origin}px) scaleY(.25)`, opacity: 0},
        {opacity: .9, offset: .14},
        {transform: `translateX(${origin + direction * reach}px) scaleY(1)`, opacity: 0},
      ], {duration: 680, easing: "cubic-bezier(.22,.62,.3,1)"});
    }
    if (event.pointerType !== "mouse") {
      event.currentTarget.firstElementChild?.animate([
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
      <ul aria-labelledby={id} onPointerLeave={() => { center.current = null; }}>
        {tools.map(([name, icon]) => {
          const custom = toolIcons[icon];
          return (
            <li key={name} onPointerEnter={locate} onPointerMove={follow} onPointerUp={pluck}>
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
        </defs>
        <g transform="translate(0 20.5)">
          <line x2="100%" stroke="var(--line)"/>
          <g ref={marker} className={styles.marker}>
            <rect x="-90" y="-.5" width="180" height="1" fill="var(--canvas)"/>
            <path d="M-90 0 C-32 0 -29 -9 0 -9 S32 0 90 0" stroke={`url(#${id}-ink)`} fill="none" vectorEffect="non-scaling-stroke"/>
            <circle r="3" fill="var(--accent)"/>
          </g>
          {[-1,1].map(direction => <path key={direction} data-direction={direction}
            d="M-44 0 C-17 0 -14 -4 0 -4 S17 0 44 0" stroke={`url(#${id}-ink)`} fill="none" opacity="0"/>)}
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
