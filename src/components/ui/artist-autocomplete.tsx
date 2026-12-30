"use client";

import { useI18n } from "@/components/i18n-provider";
import { useState, useEffect, useRef } from "react";
import { searchArtists } from "@/app/actions/search-artists";
import { User } from "lucide-react";

interface Artist {
  id: string;
  name: string;
  image_url: string | null;
}

interface ArtistAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function ArtistAutocomplete({ value, onChange, placeholder, className, disabled }: ArtistAutocompleteProps) {
  const query = value;
  const { t } = useI18n();
  const [results, setResults] = useState<Artist[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced Search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.trim().length >= 2 && isOpen && !disabled) {
        setIsLoading(true);
        const data = await searchArtists(query);
        setResults(data);
        setIsLoading(false);
      } else {
        setResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, isOpen, disabled]);

  const handleSelect = (artistName: string) => {
    onChange(artistName);
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative flex-1">
      <input
        type="text"
        required
        placeholder={placeholder}
        value={query}
        disabled={disabled}
        onChange={(e) => {
          const val = e.target.value;
          onChange(val);
          setIsOpen(true);
        }}
        onFocus={() => {
          if (query.trim().length >= 2 && !disabled) setIsOpen(true);
        }}
        className={className}
      />

      {isOpen && (results.length > 0 || isLoading) && !disabled && (
        <ul className="absolute z-50 w-full mt-1 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl custom-scrollbar max-h-60 overflow-y-auto overscroll-contain">
          {isLoading ? (
            <li className="px-4 py-3 text-xs text-zinc-500 text-center">{t.autocomplete.searching}</li>
          ) : (
            results.map((artist) => (
              <li
                key={artist.id}
                onClick={() => handleSelect(artist.name)}
                className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-zinc-800 transition-colors border-b border-zinc-800/50 last:border-0"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center shrink-0">
                  {artist.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={artist.image_url} alt={artist.name} className="w-full h-full object-cover" />
                  ) : (
                    <User size={14} className="text-zinc-500" />
                  )}
                </div>
                <span className="text-sm text-zinc-200 font-medium truncate">{artist.name}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
