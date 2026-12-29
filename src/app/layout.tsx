import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/ui/top-nav";
import { I18nProvider } from "@/components/i18n-provider";
import { getI18n } from "@/lib/i18n/server";

const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"] });
const title = Source_Serif_4({ variable: "--font-title", subsets: ["latin"] });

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
        className={`${body.variable} ${title.variable} ${geistMono.variable} font-sans antialiased bg-zinc-950 text-zinc-200`}
      >
        <I18nProvider locale={locale}>
          <TopNav />
          <div className="min-h-screen">
            {children}
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
