import { GamePortfolio } from "./GamePortfolio";
import { ReviewQuote } from "./ReviewQuote";
import { ProjectShowcase } from "./ProjectShowcase";
import { SideProjects } from "./SideProjects";
import { NpmMilestone, NpmProvider } from "./NpmDownloads";
import { PageMotion } from "./PageMotion";
import { KineticType } from "./KineticType";
import { CursorGlow } from "./CursorGlow";
import { ContactBuild } from "./ContactBuild";
import { ThemeControl } from "./ThemeControl";
import { GithubActivity } from "./GithubActivity";
import type { PublicTestimonial } from "@/lib/testimonials";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight, ChevronDown, Github, Mail } from "lucide-react";
import { SmoothScroll } from "./SmoothScroll";
import { TechStack } from "./TechStack";
import { experience, socials } from "@/lib/data";
import { issueDate, notes } from "@/components/Journal/issues";
import styles from "./Portfolio.module.css";

function XLogo({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>
  </svg>;
}

export function Portfolio({ testimonials = [] }: { testimonials?: PublicTestimonial[] }) {
  return <div className={styles.site} id="top">
    <SmoothScroll/>
    <CursorGlow/>
    <PageMotion/>
    <header className={styles.nav}>
      <a href="#top" className={styles.brand}>Lucky Solanki<span>.</span></a>
      <nav aria-label="Portfolio navigation">
        <a href="#work">Work</a>
        <a href="#side-projects">Projects</a>
        <a href="#blogs">Blogs</a>
        <a href="#contact">Contact</a>
      </nav>
      <div className={styles.utilities}>
        <a href="/resume.pdf">Résumé <ArrowUpRight size={16} aria-hidden="true"/></a>
        <ThemeControl/>
      </div>
    </header>
    <NpmProvider>
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <section id="home" className={styles.hero}>
        <h1 aria-label="I build the hard parts of product software.">
          <span><span><span data-shine="">I build the</span> <KineticType>hard parts</KineticType></span></span>{" "}
          <span><span><span data-shine="">of product software</span><span className={styles.stop}>.</span></span></span>
        </h1>
        <div className={styles.lead}>
          <p>Backend &amp; AI engineer at <a href="#work">Blitzit <ArrowUpRight size={16} aria-hidden="true"/></a></p>
          <NpmMilestone className={styles.milestone}/>
        </div>
        <GamePortfolio compact/>
      </section>
      <section id="work" className={`${styles.section} ${styles.work}`}>
        <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>01 &nbsp; / &nbsp; Experience</span><h2>Where I’ve worked.</h2></div></div>
        <div>
          {experience.map((job, i) => <details key={job.company} className={styles.job}>
            <summary>
              <span className={`${styles.jobLogo} ${i === 0 ? styles.transparentLogo : ""}`}>
                <Image src={i === 0 ? "/icons/blitzit-job.webp" : "/icons/maddycustom-job.webp"} width={32} height={32} alt="" unoptimized/>
              </span>
              <span className={styles.jobTitle}>
                <strong>{job.company}{job.current && <em>Now</em>}</strong>
                <span>{job.role}</span>
                <span className={styles.jobProof}>{i === 0 ? "Backend from scratch · Recoverable sync · Reversible AI actions" : "Custom commerce platform · 100K+ monthly users at the business"}</span>
              </span>
              <span className={styles.date}>{i === 0 ? "Nov 2025 — Present" : "Dec 2022 — Feb 2026"}</span>
              <span className={styles.jobToggle} aria-hidden="true">
                <span className={styles.showDetails}>View details</span>
                <span className={styles.hideDetails}>Hide details</span>
                <ChevronDown size={16}/>
              </span>
            </summary>
            <div className={styles.jobBody}>
              <div className={styles.jobLinks}>
                <Link href={`/work/${i === 0 ? "blitzit" : "maddycustom"}#brief`}>Read the one-minute brief <ArrowUpRight size={14}/></Link>
                {job.url && <a href={job.url} target="_blank" rel="noreferrer" className={styles.visitSite}><ArrowUpRight size={14}/> {job.site}</a>}
              </div>
              <p className={styles.workLead}>{i === 0 ? "Building the Blitzit 3.0 backend: I designed and built the foundation from scratch, then added integrations, realtime collaboration and AI that can act on the product." : "I co-founded MaddyCustom and built its original commerce platform from scratch: the storefront, backend, admin tools and AI shopping assistant."}</p>
              <div className={styles.workEvidence}>
                {(i === 0 ? [["12", "connected providers"], ["70+", "scoped MCP tools"], ["One", "shared AI action layer"]] : [["100K+", "monthly users at the business"], ["~$62.4K", "USD annual business revenue"], ["End to end", "storefront through fulfillment"]]).map(([value,label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
              </div>
              <ul className={styles.workDetails}>{(i === 0 ? [
                ["Owned the foundation", "Designed the domain modules, typed event bus and separate API/worker runtimes, covering authentication, billing, shared lists and migration from 2.0."],
                ["Made integrations recoverable", "Built a common framework for 12 providers, with bidirectional sync, OAuth handling, retries and distinct recovery paths for revoked access, throttling and outages."],
                ["Connected AI to real actions", "The in-app agent and MCP clients share an executor and permission model. A per-user change journal makes their writes reversible."],
                ["Brought the agent into voice", "Separated realtime speech from the shared text/voice action agent, keeping business tools and permission checks in one execution path."]
              ] : [
                ["Built the customer journey", "Coded catalogue and variants, search, offers, cart and checkout in Next.js and MongoDB, plus an assistant for product discovery and order questions."],
                ["Handled the messy parts", "Connected Razorpay and PayU payment fallback, verification and shipping, with recovery paths for gateway failures and repeated callbacks."],
                ["Built beyond the storefront", "Created admin workflows for production artwork, inventory, fulfillment, customer journeys and analytics, shaped by the team’s daily operations."]
              ]).map(([title,body]) => <li key={title}><strong>{title}.</strong> {body}</li>)}</ul>
              <small>{i === 0 ? "Voice backend merged; complete frontend voice experience in review." : "Traffic and approximate revenue describe the business, not impact attributed to software alone. These details cover the original custom platform."}</small>
              <figure className={styles.workScreenshot}><Image src={i === 0 ? "/images/projects/blitzit/board-original.webp" : "/images/projects/maddycustom/storefront-original.webp"} alt={i === 0 ? "Blitzit 3.0 task board with sample tasks" : "MaddyCustom original custom storefront"} width={1200} height={675} sizes="(max-width: 650px) calc(100vw - 84px), (max-width: 1180px) calc(100vw - 152px), 948px"/><figcaption>{i === 0 ? "Blitzit 3.0 · sample task data" : "MaddyCustom · original custom-built storefront"}</figcaption></figure>
            </div>
          </details>)}
        </div>
      </section>
      <GithubActivity/>
      {testimonials.length > 0 && <section id="reviews" className={`${styles.section} ${styles.recommendations}`}>
        <div className={styles.sectionHeading}>
          <div><span className={styles.eyebrow}>Recommendations</span><h2>In their words.</h2></div>
        </div>
        <div className={styles.reviews}>
          {testimonials.map(({ id, testimonial, name, role, company }) => (
            <ReviewQuote key={id} text={testimonial} name={name} affiliation={[role, company].filter(Boolean).join(" · ")}/>
          ))}
        </div>
      </section>}
      <ProjectShowcase/>
      <section id="skills" className={`${styles.section} ${styles.skills}`}>
        <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>02 &nbsp; / &nbsp; Toolkit</span><h2>Tech I work with.</h2></div></div>
        <TechStack/>
      </section>
      <SideProjects/>
      <section id="about" className={`${styles.section} ${styles.about}`}>
        <div>
          <span className={styles.eyebrow}>Background</span>
          <h2>Games were the <em>beginning.</em></h2>
        </div>
        <div className={styles.originCopy}>
          <p>I started with a Unity game, then built the software behind our bike-wrap business. That path took me from a mechanical engineering degree to backend and AI systems. Still learning by building.</p>
          <Link href="/stories/journey">The longer story <ArrowUpRight size={14}/></Link>
          <a href="#playable-room">Play the arcade <ArrowUp size={14}/></a>
        </div>
      </section>
      <section id="blogs" className={styles.section}>
        <div id="notes" className={styles.sectionHeading}>
          <div><span className={styles.eyebrow}>04 &nbsp; / &nbsp; Blogs</span><h2>Technical comics.</h2></div>
        </div>
        <ol className={styles.comics}>
          {notes.map(note => (
            <li key={note.slug}>
              <Link href={note.href}>
                <span className={styles.thumbnail}><Image src={`/images/notes/${note.slug}-cover.webp`} fill unoptimized alt=""/></span>
                <h3>{note.title}</h3>
                <time dateTime={note.date}>{issueDate(note.date)}</time>
                <ArrowRight size={20} strokeWidth={1.5} aria-hidden="true"/>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <section id="contact" className={`${styles.section} ${styles.contact}`}>
        <div className={styles.invite}>
          <span className={styles.eyebrow}>05 &nbsp; / &nbsp; Contact</span>
          <h2 aria-label="Let’s build the next thing."><span data-shine="">Let’s build the</span> <KineticType>next thing.</KineticType></h2>
          <p>Open to backend and applied AI engineering roles.</p>
          <p>Based in Lucknow, India (UTC+5:30).</p>
          <a href={`mailto:${socials.email}`}><Mail size={18}/> Say hello <ArrowUpRight size={17}/></a>
        </div>
        <ContactBuild/>
      </section>
      <footer className={styles.footer}><span>© Lucky Solanki · <Link href="/privacy" prefetch={false}>Privacy</Link></span><div><a href={socials.github}><Github size={14}/> GitHub</a><a href={socials.linkedin}>LinkedIn ↗</a><a href={socials.x} aria-label="Lucky on X (@luckysolanki902)"><XLogo size={14}/> X</a><a href="/resume.pdf">Résumé ↗</a></div><a href="#top">Back to top <ArrowUp size={15}/></a></footer>
    </main>
    </NpmProvider>
  </div>;
}
