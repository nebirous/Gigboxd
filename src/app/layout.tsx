import type { Metadata } from "next";
import { Jersey_10, Source_Sans_3, Source_Serif_4, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/ui/top-nav";
import { I18nProvider } from "@/components/i18n-provider";
import { getI18n } from "@/lib/i18n/server";

const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });
const title = Source_Serif_4({ variable: "--font-title", subsets: ["latin"] });

// Only for the drawn posters.
const pixel = Jersey_10({ variable: "--font-pixel-face", weight: "400", subsets: ["latin", "latin-ext"], preload: false });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  return (await getI18n()).t.meta;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale } = await getI18n();

  return (
    <html lang={locale} className="dark">
      <body
        className={`${body.variable} ${title.variable} ${pixel.variable} ${geistMono.variable} flex min-h-dvh flex-col font-sans antialiased bg-zinc-950 text-zinc-200`}
      >
        <I18nProvider locale={locale}>
          <TopNav />
          <div className="flex-1">
            {children}
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
