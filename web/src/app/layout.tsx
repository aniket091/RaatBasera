import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Devanagari } from "next/font/google";
import Header from "@/components/Header";
import Providers from "./providers";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex" });
const plexDev = IBM_Plex_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-plex-dev" });

export const metadata: Metadata = {
  title: "Raat Basera",
  description: "Report someone sleeping out in the cold and get them to a night shelter with a free bed.",
};

export const viewport: Viewport = { themeColor: "#101114" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plex.variable} ${plexDev.variable}`}>
      <body className="font-sans text-ink antialiased">
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-5xl px-5 pb-16">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
