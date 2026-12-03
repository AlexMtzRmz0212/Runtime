import type { Metadata, Viewport } from "next";
import { Archivo, Big_Shoulders, Martian_Mono } from "next/font/google";
import Link from "next/link";
import { preconnect } from "react-dom";
import { ContinuePeek } from "@/components/ContinuePeek";
import { IntroSeen } from "@/components/IntroSeen";
import { ThemeGuard } from "@/components/ThemeGuard";
import { OwnerNav } from "@/components/OwnerNav";
import { Scenery } from "@/components/race/Scenery";
import { Toaster } from "@/components/Toaster";
import { Strip } from "@/components/race/Strip";
import "./globals.css";

export const metadata: Metadata = { title: { default: "Runtime", template: "%s · Runtime" }, description: "Every show I’m running, one episode at a time: what I’m watching, what I’ve finished and what’s next" };
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F1EA" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0F13" },
  ],
  colorScheme: "light dark",
};

// Big Shoulders (condensed street signage) for titles and race-bib figures, Archivo for text, Martian Mono only for timing digits.
// Next has no size measurements for Big Shoulders, so it can't build a matched fallback and would warn on every render;
// naming the fallback ourselves stops it looking for them.
const display = Big_Shoulders({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-shoulders", display: "swap", adjustFontFallback: false, fallback: ["Arial Narrow"] });
const sans = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const mono = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], variable: "--font-martian", display: "swap" });

// Runs before first paint: sets the theme (saved choice, else the system's) so there is no flash, and marks whether this session has
// already seen the hero intro. Kept in sync with the spec; do not move it below the stylesheet.
const HEAD_SCRIPT = `(function(){try{var d=document.documentElement,t=localStorage.getItem('runtime-theme');
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.dataset.theme=t;d.style.colorScheme=t;d.classList.add('js');
if(sessionStorage.getItem('runtime-intro'))d.classList.add('intro-seen');else sessionStorage.setItem('runtime-intro','1')}catch(e){}})()`;

/** The wordmark's mark: a tiny race bib, the same one as the tab icon. */
function BibMark() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 20 16" width="26" height="21" className="shrink-0">
      <rect width="20" height="16" rx="2.5" fill="var(--paper)" stroke="var(--text)" strokeWidth="1.2" />
      <path d="M0.6 2.5A1.9 1.9 0 0 1 2.5 .6h15A1.9 1.9 0 0 1 19.4 2.5V5.4H0.6z" fill="var(--primary)" />
      <circle cx="3.5" cy="12.5" r="1.2" fill="var(--bg)" />
      <circle cx="16.5" cy="12.5" r="1.2" fill="var(--bg)" />
    </svg>
  );
}

const links = [
  { href: "/", label: "Library" },
  { href: "/top", label: "Top" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Every poster comes from TVmaze's image host.
  preconnect("https://static.tvmaze.com");
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body>
        <Scenery />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="site-header">
          <nav aria-label="Main" className="site-nav">
            <Link href="/" className="wordmark" aria-label="Runtime, home">
              <BibMark />
              <span translate="no" aria-hidden="true">Runtime</span>
            </Link>
            <OwnerNav links={links} />
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col">
          {children}
        </main>
        <footer className="site-footer">
          <Strip kind="checker" square={12} />
          <div className="site-footer-band">
            <div className="site-footer-inner">
              <p className="text-sm">
                Episode data and covers from{" "}
                <a href="https://www.tvmaze.com" className="underline underline-offset-2" rel="noreferrer" translate="no">TVmaze</a>.
              </p>
              <a href="#main" className="btn btn-ghost">Back to the start line</a>
            </div>
            <div aria-hidden="true" translate="no" className="site-footer-mark">
              <span className="site-footer-mark-text">Runtime</span>
            </div>
          </div>
        </footer>
        <ContinuePeek />
        <Toaster />
        <IntroSeen />
        <ThemeGuard />
      </body>
    </html>
  );
}
