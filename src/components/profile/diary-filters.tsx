"use client";

import { Search } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/use-debounce";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";

const fieldClass =
  "rounded-lg border border-zinc-800 bg-zinc-950 py-2 text-sm text-white focus:border-neon-cyan focus:outline-none focus:ring-1 focus:ring-neon-cyan";

export function DiaryFilters({ showNotes }: { showNotes: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const current = searchParams.get("q") ?? "";
  const [search, setSearch] = useState(current);
  const debouncedSearch = useDebounce(search, 300);

  const updateUrl = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    // When the debounced search changes, update the URL
    if (debouncedSearch !== current) updateUrl("q", debouncedSearch);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <div className="relative min-w-full flex-1 sm:min-w-0">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.diary.search}
          aria-label={t.diary.search}
          className={`${fieldClass} w-full pl-10 pr-3`}
        />
      </div>
      <select
        value={searchParams.get("type") ?? ""}
        onChange={(e) => updateUrl("type", e.target.value)}
        aria-label={t.diary.type}
        className={`${fieldClass} flex-1 px-3 sm:flex-none`}
      >
        <option value="">{t.diary.allTypes}</option>
        <option value="gig">{t.diary.concerts}</option>
        <option value="festival">{t.diary.festivals}</option>
      </select>
      {/* Notes are private, so there is nothing to filter in someone else's diary. */}
      {showNotes && <select
        value={searchParams.get("reviewed") ?? ""}
        onChange={(e) => updateUrl("reviewed", e.target.value)}
        aria-label={t.diary.notes}
        className={`${fieldClass} flex-1 px-3 sm:flex-none`}
      >
        <option value="">{t.diary.anyNotes}</option>
        <option value="true">{t.diary.withNotes}</option>
        <option value="false">{t.diary.withoutNotes}</option>
      </select>}
    </div>
  );
}
