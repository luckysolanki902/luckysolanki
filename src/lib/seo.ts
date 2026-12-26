import type { Metadata } from "next";
import { siteConfig } from "./data";

const shareImage = "/og?v=7";
const shareAlt = "Lucky Solanki, backend and AI engineer, with a pixel-art character beside the headline.";

export function pageMetadata({ title, description, path, card, article = false }: {
  title: string; description: string; path: string; card?: string; article?: boolean;
}): Metadata {
  const image = card ? `/og?post=${encodeURIComponent(card)}&v=5` : shareImage;
  const url = new URL(path, siteConfig.url).href;
  const alt = card ? title : shareAlt;
  return {
    title, description, alternates: { canonical: url },
    openGraph: {
      title, description, url, siteName: siteConfig.name, locale: "en_US",
      type: article ? "article" : "website",
      images: [{ url: image, width: 1200, height: 630, alt }],
    },
    twitter: {
      card: "summary_large_image", title, description, creator: "@luckysolanki902",
      images: [{ url: image, alt }],
    },
  };
}
