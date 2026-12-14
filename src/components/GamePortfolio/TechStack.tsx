"use client";
import { useState } from "react";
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
    ["TypeScript", "typescript", "Typed APIs, domain modules and shared product tools at Blitzit."],
    ["Node.js", "nodedotjs", "API services and independent background workers."],
    ["Fastify", "fastify", "Backend foundations for Blitzit, Spyll and AutoRemov."],
    ["Python", "python", "Voice experiments and custom wake-word training."],
    ["Socket.IO", "socketdotio", "Realtime chat and presence for Spyll."],
  ] },
  { label: "Data & storage", tools: [
    ["MongoDB", "mongodb", "Product data models for collaboration, commerce and publishing."],
    ["PostgreSQL", "postgresql", "AutoRemov’s data layer and durable job pipeline."],
    ["Redis", "redis", "Background queues and worker coordination."],
    ["Drizzle", "drizzle", "Type-safe SQL queries, schemas and database migrations."],
    ["AWS S3", "s3", "Asset storage for image processing and publishing workflows."],
  ] },
  { label: "Applied AI", tools: [
    ["OpenAI", "openai", "LLM-powered research and document-backed answers in Avana."],
    ["LLM agents", "agents", "Multi-step tool use, model routing, memory and provider fallback."],
    ["MCP", "mcp", "Scoped product tools shared by Blitzit’s in-app agent and external AI clients."],
    ["RAG", "rag", "Vector search and retrieval for answers grounded in source documents."],
    ["AI evals", "evals", "Golden datasets, LLM-as-judge and tool-selection checks."],
  ] },
  { label: "Web & delivery", tools: [
    ["React", "react", "Product interfaces and internal operations tools."],
    ["Next.js", "nextdotjs", "Storefronts, AI products and the Dailicle reading experience."],
    ["Docker", "docker", "Containerized development and service environments."],
    ["Cloudflare", "cloudflare", "Infrastructure and deployment tooling."],
    ["Git", "git", "Version control throughout the work."],
  ] },
];

export function TechStack() {
  const [selected, setSelected] = useState(groups[0].tools[0]);
  return (
    <div role="group" aria-label="Technology skills" className={styles.stack}>
      {groups.map(({label, tools}) => (
        <div key={label} className={styles.row} role="group" aria-label={label}>
          <h3>{label}</h3>
          {tools.map(tool => {
            const [name, icon] = tool;
            const Icon = toolIcons[icon]?.icon;
            return (
              <button key={name} type="button" onClick={() => setSelected(tool)}
                aria-pressed={selected === tool} aria-controls="skill-description">
                {Icon ? <Icon size={21} color={toolIcons[icon].color} aria-hidden="true"/>
                  : <Image src={`/icons/stack/${icon}.svg`} width={21} height={21} alt=""/>}
                {name}
              </button>
            );
          })}
        </div>
      ))}
      <div id="skill-description" className={styles.detail} aria-live="polite">
        <svg width="18" height="16" viewBox="0 0 18 16" fill="currentColor" aria-hidden="true">
          <path d="M0 2h3v3h3v2h3v3H6v2H3v3H0v-3h3v-2h3V7H3V5H0zM10 12h8v3h-8z"/>
        </svg>
        <strong>{selected[0]}</strong>
        <span>{selected[2]}</span>
      </div>
    </div>
  );
}
