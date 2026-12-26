// First publication in UTC (registry.npmjs.org/<package> → time.created).
// npm fills days before publication with zeros, even on a package's first day.
const launches = {
  "webpilot-cli": "2026-04-06",
  "cmdjet": "2026-12-25",
  "petal-workspace": "2026-12-26",
};
const packages = Object.keys(launches) as (keyof typeof launches)[];
const dayMs = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

type Range = {
  package: string;
  start: string;
  end: string;
  downloads: { day: string; downloads: number }[];
};
type Batch = Record<string, Range | null>;

async function fetchBatch(period: string, signal: AbortSignal): Promise<Batch> {
  const response = await fetch("https://api.npmjs.org/downloads/range/" + period + "/" + packages.join(","), {
    cache: "no-store", signal,
  });
  if (!response.ok) throw new Error("npm unavailable");
  return response.json();
}

function history(name: keyof typeof launches, batches: Batch[], end: string) {
  const start = launches[name];
  if (start > end) return null;
  const downloads: number[] = [];
  let next = Date.parse(start);
  for (const batch of batches) {
    const range = batch[name];
    // A newer package can be absent from older batches. The date check below catches gaps.
    if (!range || range.end < start) continue;
    if (range.package !== name || !Array.isArray(range.downloads)) return { unavailable: true };
    for (const entry of range.downloads) {
      if (entry?.day < start) continue;
      if (entry?.day !== isoDay(next) || !Number.isSafeInteger(entry.downloads) || entry.downloads < 0) {
        return { unavailable: true };
      }
      downloads.push(entry.downloads);
      next += dayMs;
    }
  }
  if (next !== Date.parse(end) + dayMs) return { unavailable: true };
  return { start, end, downloads };
}

export async function GET() {
  try {
    const signal = AbortSignal.timeout(8000);
    // Use npm's reporting cutoff. Requesting today's date explicitly can return a false zero.
    const latest = await fetchBatch("last-year", signal);
    const anchor = packages.map(name => latest[name]).find(range => range?.end);
    if (!anchor || !/^\d{4}-\d{2}-\d{2}$/.test(anchor.end) || !(Date.parse(anchor.end) <= Date.now())) {
      throw new Error("Missing npm reporting date");
    }
    const { end } = anchor;
    const firstLaunch = Math.min(...Object.values(launches).map(day => Date.parse(day)));
    // Bulk queries are limited to 365 days. Keep the oldest downloads as each package ages.
    const older = [];
    for (let until = Date.parse(end) - 365 * dayMs; until >= firstLaunch; until -= 365 * dayMs) {
      const from = Math.max(firstLaunch, until - 364 * dayMs);
      older.unshift(fetchBatch(isoDay(from) + ":" + isoDay(until), signal));
    }
    const batches = [...await Promise.all(older), latest];
    const histories = packages.map(name => [name, history(name, batches, end)] as const);
    const available = histories.filter(([, item]) => item && "downloads" in item);
    if (!available.length) throw new Error("No valid npm data");
    const ttl = available.length === packages.length ? 86400 : 3600;
    return Response.json(Object.fromEntries(histories), {
      headers: { "Cache-Control": `public, max-age=300, s-maxage=${ttl}, stale-while-revalidate=3600, stale-if-error=86400` },
    });
  } catch {
    return Response.json({ unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
