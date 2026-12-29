"use client";

import { useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { maskDate, parseDate, toDateText } from "@/lib/date-text";

interface DateInputProps {
  name: string;
  value: string;
  onChange: (isoDate: string) => void;
  className?: string;
}

/** The browser's own date box follows its language settings, so this one is ours. */
export function DateInput({ name, value, onChange, className }: DateInputProps) {
  const { t } = useI18n();
  const [text, setText] = useState(() => toDateText(value));
  const picker = useRef<HTMLInputElement>(null);
  const invalid = text.length === 10 && !parseDate(text);

  return (
    <div className="space-y-1">
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={text}
          placeholder={t.log.datePlaceholder}
          aria-label={t.log.date}
          aria-invalid={invalid}
          onChange={(e) => {
            const typed = e.target.value;
            // Leave deletions alone, or a removed slash would come straight back.
            const next = typed.length < text.length ? typed : maskDate(typed);
            setText(next);
            onChange(parseDate(next));
          }}
          className={`${className} pr-11`}
        />
        <button
          type="button"
          aria-label={t.log.openCalendar}
          onClick={() => picker.current?.showPicker()}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white"
        >
          <Calendar size={16} />
        </button>
        <input
          ref={picker}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={value}
          onChange={(e) => {
            setText(toDateText(e.target.value));
            onChange(e.target.value);
          }}
          className="pointer-events-none absolute bottom-0 right-0 h-px w-px opacity-0 [color-scheme:dark]"
        />
      </div>
      <input type="hidden" name={name} value={value} />
      {invalid && <p className="text-xs text-red-300">{t.log.badDate}</p>}
    </div>
  );
}
