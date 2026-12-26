const source = "https://api.npmjs.org/downloads/range/last-year/webpilot-cli";
const dayMs = 86_400_000;

export async function GET() {
  try {
    // Cache only the validated response at the edge, without a second day of upstream caching.
    const response = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error("npm unavailable");
    const data = await response.json();
    const { start, end, downloads } = data;
    const firstDay = Date.parse(start);
    if (data.package !== "webpilot-cli" || !Number.isFinite(firstDay) ||
        !Array.isArray(downloads) || downloads.length !== 365 ||
        downloads[0]?.day !== start || downloads.at(-1)?.day !== end) {
      throw new Error("Invalid npm reporting period");
    }
    const counts = downloads.map((entry, index) => {
      const day = new Date(firstDay + index * dayMs).toISOString().slice(0, 10);
      if (entry?.day !== day || !Number.isSafeInteger(entry.downloads) || entry.downloads < 0) {
        throw new Error("Incomplete npm download data");
      }
      return entry.downloads;
    });
    return Response.json({ start, end, downloads: counts }, {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=3600, stale-if-error=86400" },
    });
  } catch {
    return Response.json({ unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
