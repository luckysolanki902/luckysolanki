import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/data";
import { workStories } from "@/lib/work-stories";
import { notes } from "@/components/Journal/issues";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set([
    "/", "/work", ...workStories.map(story => `/work/${story.slug}`),
    "/blog", ...notes.map(note => note.href), "/arcade", "/privacy",
  ]);
  return Array.from(paths, path => ({ url: new URL(path, siteConfig.url).href }));
}
