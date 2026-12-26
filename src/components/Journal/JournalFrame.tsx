import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ArrowRight } from "lucide-react";
import { Anton, Bangers, Comic_Neue, Geist, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";
import { issueDate, notes } from "./issues";
import Image from "next/image";
import { JournalAudio } from "@/components/GamePortfolio/SoundControl";
import styles from "./Journal.module.css";

const dialogue = Comic_Neue({weight:"700", subsets:["latin"], variable:"--lettering"});
const sound = Bangers({weight:"400", subsets:["latin"], variable:"--effects"});
const title = Anton({weight:"400", subsets:["latin"], variable:"--cover-font"});
const display = Geist({subsets:["latin"], variable:"--font-display"});
const serif = Instrument_Serif({weight:"400", style:"italic", subsets:["latin"], variable:"--font-serif"});

export function JournalFrame({ children, index }: { children: ReactNode; index?: "blog" | "work" }) {
  return (
    <div className={`${styles.world} ${title.variable} ${display.variable} ${serif.variable} ${dialogue.variable} ${sound.variable}`}>
      <header className={styles.navigation}>
        {index ? <Link href="/" className={styles.name}>Lucky Solanki<span>.</span></Link>
          : <Link href="/#blogs" aria-label="← Back to the portfolio"><ArrowLeft size={17}/> Portfolio</Link>}
        <nav aria-label="Explore" className={styles.sections}>
          <Link href="/work" aria-current={index === "work" ? "page" : undefined}>Work</Link>
          <Link href="/blog" aria-current={index === "blog" ? "page" : undefined}>Blogs</Link>
        </nav>
        <div className={styles.utilities}>
          <Link href="/#contact">Say hello <ArrowUpRight size={16}/></Link>
          <JournalAudio/>
        </div>
      </header>
      {children}
    </div>
  );
}

export function BlogShelf() {
  return (
    <div className={`${styles.shelf} ${title.variable}`}>
      {notes.map(note => (
        <Link key={note.slug} href={note.href} className={styles.issue}
          aria-label={`${note.number} ${note.kind} ${note.title}, ${issueDate(note.date)}`}>
          <div className={styles.cover}>
            <div className={styles.strip}><span>Nº {note.number}</span>{note.kind}</div>
            <h2 aria-label={note.title}>{note.cover.map(line => <span key={line}>{line}</span>)}</h2>
            <div className={styles.art}>
              <Image src={`/images/notes/${note.slug}-shelf.webp`} alt="" fill unoptimized
                loading={note === notes[0] ? "eager" : "lazy"}/>
            </div>
            <div className={styles.byline}><span aria-hidden="true"/> Lucky Solanki</div>
          </div>
          <div className={styles.open}>
            <time dateTime={note.date}>{issueDate(note.date)}</time>
            <ArrowRight size={18} aria-hidden="true"/>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function BlogIndex() {
  return (
    <JournalFrame index="blog">
      <main id="main-content" className={styles.index}>
        <header className={styles.masthead}>
          <h1>Technical <em>comics.</em></h1>
        </header>
        <BlogShelf/>
      </main>
    </JournalFrame>
  );
}
