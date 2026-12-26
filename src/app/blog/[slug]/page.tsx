import { notFound, permanentRedirect } from "next/navigation";

// Only redirect titles that were actually published under the old blog URLs.
const backend = new Set([
  "blitzy-voice-shared-agent", "training-hey-blitzy", "designing-blitzy-orb",
  "one-tool-layer-two-agents", "blitzit-3-platform-rewrite", "blitzit-integration-plugin-system",
  "blitzit-undo-redo-change-journal", "not-every-failure-is-an-outage", "retries-need-a-source-of-truth",
]);
const projects = new Set([
  "autoremov-image-job-system", "avana-investment-research-assistant",
  "dailicle-weekly-reading-ritual", "spyll-anonymous-college-network",
]);

export default async function LegacyPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (backend.has(slug)) permanentRedirect("/work/blitzit");
  if (slug === "maddycustom-admin-ops") permanentRedirect("/work/maddycustom");
  if (projects.has(slug)) permanentRedirect("/#projects");
  notFound();
}
