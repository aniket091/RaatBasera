import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Header from "@/components/Header";
import Providers from "./providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Raat Basera",
  description: "Report someone sleeping out in the cold and get them to a night shelter with a free bed.",
};

export const viewport: Viewport = { themeColor: "#0a0f1f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans text-ink antialiased">
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-5xl px-5 pb-16">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
