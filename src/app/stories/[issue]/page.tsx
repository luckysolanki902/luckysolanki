import { notFound, redirect } from "next/navigation";

export default async function LegacyComic({ params }: { params: Promise<{ issue: string }> }) {
  const { issue } = await params;
  if (issue === "blitzit") redirect("/work/blitzit");
  if (issue === "maddycustom") redirect("/stories/journey");
  notFound();
}
