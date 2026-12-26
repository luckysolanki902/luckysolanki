/* ============================================================
   Story page: The long way around, How I got into software
   Tone: honest, matter-of-fact, quiet confidence.
   No drama. Just the sequence of decisions that led here.
   ============================================================ */

import { ArticleData } from "@/components/StructuredData";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ComicReader } from "@/components/Journal/ComicReader";
import styles from "../story.module.css";

export const dynamic = "force-static";

const story = {
  headline: "How I got into software",
  description: "How a Unity game and a bike-wrap business took me from mechanical engineering to building MaddyCustom and working on backend and AI systems.",
  path: "/stories/journey",
  image: "/images/notes/journey-anime.webp",
};
export const metadata = pageMetadata({
  title: `${story.headline} | Lucky Solanki`, description: story.description, path: story.path, card: "journey", article: true,
});

import { journeyChapters as chapters } from "@/lib/journey";

export default function JourneyPage() {
  return (
    <ComicReader issue="journey">
    <article className={styles.page}>
      <ArticleData {...story} />
      <div className={styles.container}>
        {/* Header */}
        <header className={styles.header}>
          <p className={styles.lede}>
            I studied mechanical engineering and taught myself to code by building a game.
            When our bike-wrap business needed a storefront, I built that too.
          </p>
        </header>

        {/* Timeline */}
        <div className={styles.timeline}>
          {chapters.map((chapter, i) => (
            <div key={i} className={styles.chapter}>
              <div className={styles.chapterMeta}>
                <span className={styles.year}>{chapter.year}</span>
              </div>
              <div className={styles.chapterContent}>
                <h2 className={styles.chapterTitle}>{chapter.title}</h2>
                <p className={styles.chapterBody}>{chapter.body}</p>
                {chapter.tags.length > 0 && (
                  <div className={styles.tags}>
                    {chapter.tags.map((tag) => (
                      <span key={tag} className={styles.tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Closing note */}
        <footer className={styles.closing}>
          <p>
            I still make games. In the <Link href="/arcade" prefetch={false} style={{ textDecoration: "underline" }}>portfolio arcade</Link>,
            the thing you have to outrun is a growing backlog.
          </p>
          <Link href="/stories/ai" className={styles.nextLink}>
            How I use AI in practice →
          </Link>
        </footer>
      </div>
    </article>
    </ComicReader>
  );
}
