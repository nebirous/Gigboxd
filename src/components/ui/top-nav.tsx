"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Plus } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "./button";
import { LogGigModal } from "../log-gig-modal";
import { useI18n } from "../i18n-provider";
import { setLocale } from "@/app/actions/set-locale";
import { LOCALES } from "@/lib/i18n/config";

const navItems = [
  { href: "/discover", key: "discover" },
  { href: "/diary", key: "diary" },
  { href: "/profile", key: "profile" },
] as const;

const AUTH_PAGES = ["/login", "/signup", "/forgot-password", "/reset-password", "/error"];

export function TopNav() {
  const pathname = usePathname();
  const { locale, t } = useI18n();
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  // While signing in there is nowhere to go yet: only the name and the language.
  const isAuthPage = AUTH_PAGES.includes(pathname);

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-zinc-800/50 bg-zinc-950/95 backdrop-blur supports-[backdrop-filter]:bg-zinc-950/85">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        
        {/* Logo and Nav Links Container */}
        <div className="flex items-center gap-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold font-display text-white tracking-tight">
              Gig<span className="text-neon-fuchsia">boxd</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          {!isAuthPage && <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "text-xs font-bold tracking-wider transition-colors hover:text-white",
                    isActive ? "text-white" : "text-zinc-400"
                  )}
                >
                  {t.nav[item.key]}
                </Link>
              );
            })}
          </div>}
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          <div className="flex" role="group" aria-label={t.nav.language}>
            {LOCALES.map((option) => (
              <button
                key={option}
                onClick={() => setLocale(option)}
                aria-pressed={locale === option}
                className={clsx(
                  "h-11 min-w-9 text-xs font-bold uppercase transition-colors hover:text-white",
                  locale === option ? "text-white" : "text-zinc-500"
                )}
              >
                {option}
              </button>
            ))}
          </div>
          {!isAuthPage && <>
          <Link href="/discover" aria-label={t.nav.search} className="hidden h-11 w-11 items-center justify-center text-zinc-400 transition-colors hover:text-white md:flex">
            <Search size={20} strokeWidth={2} />
          </Link>
          
          <div className="flex">
            <Button onClick={() => setIsLogModalOpen(true)} variant="neon" size="sm" className="hidden sm:flex gap-1.5 font-bold rounded-lg h-8 px-4 text-xs">
              <Plus size={16} strokeWidth={3} />
              {t.nav.log}
            </Button>
            {/* Mobile icon-only log button */}
            <Button onClick={() => setIsLogModalOpen(true)} variant="neon" size="icon" aria-label={t.nav.logAria} className="sm:hidden rounded-lg">
              <Plus size={16} strokeWidth={3} />
            </Button>
          </div>
          </>}
        </div>

      </div>

      {!isAuthPage && <div className="flex md:hidden items-center justify-around px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex h-11 flex-1 items-center justify-center text-xs font-bold tracking-wider transition-colors hover:text-white whitespace-nowrap",
                isActive ? "text-white" : "text-zinc-400"
              )}
            >
              {t.nav[item.key]}
            </Link>
          );
        })}
      </div>}
      </nav>

      <LogGigModal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} />
    </>
  );
}
