import { siteConfig, socials } from "@/lib/data";
import { notes } from "@/components/Journal/issues";

const home = siteConfig.url + "/";
const author = {
  "@type": "Person",
  "@id": home + "#person",
  name: siteConfig.name,
  url: home,
};

function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function ProfileData() {
  const website = {
    "@type": "WebSite", "@id": home + "#website", url: home, name: siteConfig.name,
    inLanguage: "en", publisher: { "@id": author["@id"] },
  };
  const profile = {
    "@type": "ProfilePage", "@id": home + "#profile", url: home,
    name: siteConfig.title, description: siteConfig.description,
    isPartOf: { "@id": website["@id"] },
    mainEntity: {
      ...author,
      jobTitle: "Backend & AI Engineer",
      sameAs: [socials.github, socials.linkedin, socials.x],
      worksFor: { "@type": "Organization", name: "Blitzit", url: "https://www.blitzit.app/" },
      knowsAbout: ["Backend engineering", "AI agents", "Model Context Protocol", "TypeScript", "Node.js"],
    },
  };
  return <JsonLd data={{ "@graph": [website, profile] }} />;
}

type ArticleProps = { path: string; headline: string; image: string; description: string };

export function ArticleData({ path, headline, image, description }: ArticleProps) {
  const url = new URL(path, home).href;
  const issue = notes.find(note => note.href === path);
  return <JsonLd data={{
    "@type": "Article", "@id": url + "#article", url, mainEntityOfPage: url,
    headline, author, description, image: new URL(image, home).href, inLanguage: "en",
    // Only some issues have a known publication day.
    datePublished: issue?.date.length === 10 ? issue.date : undefined,
  }} />;
}
