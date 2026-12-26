import { notFound, permanentRedirect } from "next/navigation";

export default async function LegacyComic({ params }: { params: Promise<{ issue: string }> }) {
  const { issue } = await params;
  if (issue === "blitzit") permanentRedirect("/work/blitzit");
  if (issue === "maddycustom") permanentRedirect("/stories/journey");
  notFound();
}
