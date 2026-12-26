import Image from "next/image";
import { inserts, reactions, type Issue, type Shot } from "./issues";

export function panelSource(issue: Issue, art: Shot["art"]) {
  if (art === 0) return `/images/notes/${issue}-shelf.webp`;
  const base = "/images/notes/panels/";
  if (typeof art === "number") return `${base}${issue}-${art}.webp`;
  const portrait = reactions.findIndex(key => key === art);
  if (portrait >= 0) return `${base}reaction-${portrait}.webp`;
  return `${base}insert-${inserts.findIndex(key => key === art)}.webp`;
}

export function Panel({ issue, shot }: { issue: Issue; shot: Shot }) {
  const first = shot.art === 0;
  return <Image src={panelSource(issue, shot.art)} alt={shot.alt ?? ""} fill unoptimized
    loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"}/>;
}
