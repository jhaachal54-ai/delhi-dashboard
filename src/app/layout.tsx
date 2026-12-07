import type { Metadata } from "next";
import { Bricolage_Grotesque, Hind } from "next/font/google";
import "./globals.css";
import { FeedsProvider } from "@/lib/feeds";
import { LangProvider } from "@/lib/i18n";
import { BottomNav } from "@/components/BottomNav";
import { CommandPalette } from "@/components/CommandPalette";
import { ScrollFX } from "@/components/ScrollFX";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ScrollTop } from "@/components/ScrollTop";
import { SiteHeader } from "@/components/SiteHeader";
import { SwRegister } from "@/components/SwRegister";

// Display face for headings and big numbers; Hind (an Indian typeface) for body
// text, with Devanagari so the Hindi mode is as polished as English.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});
const body = Hind({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "NETRA — NCR events, transit, rain & air, live",
  description:
    "NETRA (नेत्र, 'the eye') is a real-time guide to Delhi: plan your visit with metro and bus routes, local events, restaurants, air quality and weather from public data feeds.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "NETRA" },
  openGraph: {
    title: "NETRA — the eye on Delhi",
    description:
      "NCR · Events · Transit · Rain · Air — one live view of everything that decides your day in Delhi.",
    siteName: "NETRA",
    type: "website",
    images: [{ url: "/netra-256.png", width: 256, height: 256, alt: "NETRA radar-eye logo" }],
  },
  twitter: {
    card: "summary",
    title: "NETRA — the eye on Delhi",
    description:
      "NCR · Events · Transit · Rain · Air — one live view of everything that decides your day in Delhi.",
    images: ["/netra-256.png"],
  },
};

export const viewport = {
  themeColor: "#101727",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <FeedsProvider>
        <LangProvider>
          <ScrollProgress />
          <div className="wrap">
            <SiteHeader />
            {children}
            <footer className="foot">
              <nav className="foot-explore" aria-label="Explore">
                <a href="/today">Delhi today</a> · <a href="/metro">Metro stations</a> ·{" "}
                <a href="/places">Places to visit</a> · <a href="/plans">Day plans</a> · <a href="/aqi">AQI by area</a> ·{" "}
                <a href="/passport">My passport</a>
              </nav>
              Data: Delhi Open Transit Data (bus routes) · Google Events (RapidAPI) · Open-Meteo · DMRC
              network · curated Delhi guide. Photos via Wikimedia Commons. Refreshes
              automatically.
            </footer>
          </div>
          <BottomNav />
          <ScrollFX />
          <ScrollTop />
          <CommandPalette />
          <SwRegister />
        </LangProvider>
        </FeedsProvider>
      </body>
    </html>
  );
}