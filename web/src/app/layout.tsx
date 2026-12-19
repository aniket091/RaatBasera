import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Devanagari } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "./providers";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex" });
const plexDev = IBM_Plex_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-plex-dev" });

export const metadata: Metadata = {
  title: "Raat Basera",
  description: "Report someone sleeping out in the cold and get them to a night shelter with a free bed.",
  applicationName: "Raat Basera",
  icons: { icon: [{ url: "/icon-192.png", type: "image/png", sizes: "192x192" }], apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "Raat Basera", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Raat Basera",
    description: "Report someone sleeping out in the cold and get them to a night shelter with a free bed.",
    images: [{ url: "/icon-512.png", width: 512, height: 512 }],
  },
};

export const viewport: Viewport = { themeColor: "#101114", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plex.variable} ${plexDev.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans text-ink antialiased">
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-12">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
