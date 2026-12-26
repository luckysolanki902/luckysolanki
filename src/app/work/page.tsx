import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JournalFrame } from "@/components/Journal/JournalFrame";
import styles from "@/components/Journal/Journal.module.css";
import { pageMetadata } from "@/lib/seo";
import { workStories } from "@/lib/work-stories";

export const metadata = pageMetadata({
  title: "Engineering case studies | Lucky Solanki",
  description: "How I built Blitzit’s backend and MaddyCustom’s commerce platform, from reversible AI actions and two-way sync to payment retries and fulfillment.",
  path: "/work",
  card: "work",
});

export default function WorkStoriesPage() {
  return (
    <JournalFrame index="work">
      <main id="main-content" className={styles.index}>
        <header className={styles.masthead}>
          <h1>Case <em>studies.</em></h1>
        </header>
        <div className={styles.studies}>
          {workStories.map(story => (
            <article key={story.slug}>
              <Link href={`/work/${story.slug}#brief`} prefetch={false}>
                <div className={styles.product}>
                  <Image src={story.image} alt="" fill sizes="(max-width: 760px) 90vw, (max-width: 1300px) 42vw, 550px"/>
                </div>
                <h2>{story.name} <ArrowUpRight size={24} aria-hidden="true"/></h2>
              </Link>
              <p>{story.slug === "blitzit"
                ? "I built the Blitzit 3.0 backend. Here’s how 12 integrations stay in sync and how users can undo an AI action without losing their own edits."
                : "I co-founded MaddyCustom and built its commerce platform. See how we handled failed payments, prevented duplicate orders and sent the right artwork to production."}</p>
            </article>
          ))}
        </div>
      </main>
    </JournalFrame>
  );
}
