import { DAY_START, NIGHT_START } from "@/lib/theme";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { PortfolioAudioProvider } from "@/components/GamePortfolio/usePortfolioAudio";
import { Analytics } from "@vercel/analytics/next";
import { siteConfig } from "@/lib/data";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  manifest: "/site.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  metadataBase: new URL(siteConfig.url),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var hour = new Date().getHours();
                var theme = hour >= ${DAY_START} && hour < ${NIGHT_START} ? "light" : "dark";
                try {
                  var stored = JSON.parse(localStorage.getItem('portfolio-theme') || '{}');
                  var choice = stored?.state;
                  if (choice?.userOverride === true && (choice.theme === "light" || choice.theme === "dark")) {
                    theme = choice.theme;
                  }
                } catch (e) {}
                document.documentElement.setAttribute('data-theme', theme);
                // Request only the room visible on this visit, before hydration.
                if (location.pathname === "/" || location.pathname === "/arcade") {
                  var room = document.createElement("link");
                  room.rel = "preload";
                  room.as = "image";
                  room.fetchPriority = "high";
                  var suffix = matchMedia("(max-width: 600px)").matches ? "-small" : "";
                  room.href = "/game/room-" + (theme === "dark" ? "night" : "day") + suffix + ".webp";
                  document.head.appendChild(room);
                }
                // Signal CSS that JS is active, enables bot-safe animations
                document.documentElement.classList.add('js');
              })();
            `,
          }}
        />
      </head>
      <body className={inter.variable}>
        <ThemeProvider>
          <a href="#main-content" className="skip-link">
            Skip to content
          </a>
          <PortfolioAudioProvider>{children}</PortfolioAudioProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
