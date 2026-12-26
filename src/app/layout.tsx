import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/ui/top-nav";

const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });
const title = Source_Serif_4({ variable: "--font-title", subsets: ["latin"] });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gigboxd — Your Live Music Diary",
  description:
    "Log, rate, and review every concert and festival you attend. The Letterboxd for live music.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${body.variable} ${title.variable} ${geistMono.variable} font-sans antialiased bg-zinc-950 text-zinc-200`}
      >
        <TopNav />
        <div className="min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
