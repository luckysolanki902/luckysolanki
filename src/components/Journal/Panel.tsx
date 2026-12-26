import type { Issue } from "./issues";

// Each sheet contains six ink drawings. The viewBox excludes the print gutters.
const sheets: Record<Issue, { cols: number[]; rows: number[] }> = {
  blitzit: { cols: [9, 619, 636, 1245], rows: [8, 428, 443, 821, 837, 1245] },
  journey: { cols: [11, 619, 636, 1242], rows: [10, 410, 427, 824, 842, 1243] },
  ai: { cols: [10, 617, 636, 1243], rows: [8, 407, 427, 823, 843, 1242] },
};

export function Panel({ issue, index, alt }: {issue: Issue; index: number; alt?: string}) {
  const { cols, rows } = sheets[issue];
  const col = index % 2 * 2;
  const row = index - index % 2;
  const x = cols[col], y = rows[row];
  return (
    <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice"
      viewBox={[x, y, cols[col+1] - x, rows[row+1] - y].join(" ")}
      role={alt ? "img" : undefined} aria-label={alt} aria-hidden={alt ? undefined : true}>
      <image href={`/images/notes/${issue}-anime.webp`} width={1254} height={1254} />
    </svg>
  );
}
