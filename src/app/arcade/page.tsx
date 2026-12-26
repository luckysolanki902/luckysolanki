import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeControl } from "@/components/GamePortfolio/ThemeControl";
import { GamePortfolio } from "@/components/GamePortfolio/GamePortfolio";
import { Pixelify_Sans, Geist } from "next/font/google";
import styles from "@/components/GamePortfolio/Portfolio.module.css";

const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const display = Geist({ subsets: ["latin"], variable: "--font-display" });

export const metadata = pageMetadata({
  title: "Ship It! A playable pixel arcade | Lucky Solanki",
  description: "Explore Lucky Solanki’s pixel-art workspace and enter the green pipe to play Ship It, a browser game about clearing a growing backlog.",
  path: "/arcade",
  card: "arcade",
});

export default function Arcade() {
  return (
    <main id="main-content" className={`${styles.site} ${pixel.variable} ${display.variable}`}>
      <div className={styles.arcade}>
        <header>
          <Link href="/"><ArrowLeft size={17} aria-hidden="true"/> Back to the portfolio</Link>
          <ThemeControl/>
        </header>
        <div>
          <h1>Arcade<span>.</span></h1>
          <GamePortfolio compact/>
          <div className={styles.roomHelp}>
            <span><kbd>←</kbd> <kbd>→</kbd> Walk</span>
            <span><kbd>↑</kbd> Jump</span>
            <span>Enter the green pipe to play</span>
          </div>
        </div>
      </div>
    </main>
  );
}
