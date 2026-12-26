import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getWorkStory } from "@/lib/work-stories";

export const runtime = "nodejs";
const pages: Record<string, { heading: string; label: string }> = {
  arcade: { heading: "Ship It!", label: "PLAYABLE ARCADE" },
  work: { heading: "The work behind the interface.", label: "ENGINEERING STORIES" },
  notes: { heading: "Technical comics.", label: "BLOGS" },
  ai: { heading: "AI tools. Human judgment.", label: "APPLIED AI / BLOGS" },
  journey: { heading: "How I got into software.", label: "THE LONG WAY INTO SOFTWARE" },
};

// Static Latin faces from the hero fonts. ImageResponse can't use next/font's WOFF2 files.
const homeFonts = Promise.all([
  readFile(join(process.cwd(), "src/app/og/fonts/Geist-Regular.ttf")),
  readFile(join(process.cwd(), "src/app/og/fonts/Inter-Medium.ttf")),
  readFile(join(process.cwd(), "src/app/og/fonts/InstrumentSerif-Italic.ttf")),
]).then(([geist, inter, serif]) => [
  { name: "Geist", data: geist, weight: 400 as const },
  { name: "Inter", data: inter, weight: 500 as const },
  { name: "Instrument Serif", data: serif, weight: 400 as const, style: "italic" as const },
]);

function HomeHeadline() {
  return (
    <div style={{ display: "flex", flexDirection: "column", fontFamily: "Inter", fontSize: 86, fontWeight: 500, lineHeight: 1.05, letterSpacing: "-0.064em" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <span>I build the</span>
        <span style={{
          fontFamily: "Instrument Serif", fontStyle: "italic", fontWeight: 400,
          fontSize: 100, lineHeight: .83, letterSpacing: "-0.035em",
          marginLeft: 17, transform: "translateY(-4px)",
        }}>hard parts</span>
      </div>
      <div>of product software.</div>
    </div>
  );
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("post");
  const story = slug ? getWorkStory(slug) : undefined;
  const page = story
    ? { heading: story.heading, label: `${story.name.toUpperCase()} / ENGINEERING STORY` }
    : slug ? pages[slug] : undefined;
  if (slug && !page) return new Response("Not found", { status: 404 });

  const character = await readFile(join(process.cwd(), "public/game/sprites/v2/00.png"));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#f3f0e8", color: "#171918", fontFamily: page ? "sans-serif" : "Geist", position: "relative" }}>
      {/* Native img is required by the image renderer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/png;base64,${character.toString("base64")}`} alt="" width={100} height={140} style={{ position: "absolute", right: 64, bottom: 95, objectFit: "contain" }}/>
      <div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"58px 64px",width:"100%",position:"relative"}}>
        <div style={{display:"flex",fontSize:19,letterSpacing:3,color:"#386757"}}>{page?.label ?? "LUCKY SOLANKI"}</div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: page ? 820 : 960 }}>
          {page
            ? <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -3, lineHeight: 1.08 }}>{page.heading}</div>
            : <HomeHeadline/>}
          <div style={{ fontSize: 25, color: "#62665e", marginTop: 28 }}>Lucky Solanki · Backend &amp; AI engineer</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, borderTop: "1px solid #d4d4c9", paddingTop: 22 }}>
          <span>luckysolanki.com</span>
          {page && <span style={{ color: "#386757" }}>I build the hard parts of product software.</span>}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: page ? undefined : await homeFonts,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    },
  );
}
