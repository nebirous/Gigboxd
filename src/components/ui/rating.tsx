"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { clsx } from "clsx";
import { useI18n } from "@/components/i18n-provider";

interface RatingProps {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
  size?: number;
  label?: string;
}

export function Rating({ value, onChange, readonly = false, size = 28, label }: RatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const displayValue = hoverValue !== null ? hoverValue : value;

  const { t, locale } = useI18n();
  const editable = !readonly && Boolean(onChange);

  const valueAt = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const halves = Math.ceil(((e.clientX - left) / width) * 10);
    return Math.max(1, Math.min(10, halves)) / 2;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, Home: -5, End: 5 }[e.key];
    if (!editable || !step) return;
    e.preventDefault();
    setHoverValue(null);
    onChange!(Math.max(0, Math.min(5, value + step)));
  };

  const valueText = value ? t.log.ratingValue.replace("{value}", value.toLocaleString(locale)) : t.log.ratingNone;

  return (
    <div
      className={clsx(
        "inline-flex items-center gap-1",
        editable && "cursor-pointer touch-pan-y rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      )}
      role={editable ? "slider" : "img"}
      tabIndex={editable ? 0 : undefined}
      aria-label={editable ? label ?? t.log.rating : valueText}
      aria-valuemin={editable ? 0 : undefined}
      aria-valuemax={editable ? 5 : undefined}
      aria-valuenow={editable ? value : undefined}
      aria-valuetext={editable ? valueText : undefined}
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => editable && e.pointerType === "mouse" && setHoverValue(valueAt(e))}
      onPointerLeave={() => setHoverValue(null)}
      // Picking the current value again removes it.
      onClick={(e) => {
        if (!editable) return;
        const picked = valueAt(e);
        onChange!(picked === value ? 0 : picked);
        setHoverValue(null);
      }}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        // Full star if displayValue >= starIndex (e.g. 4 >= 4)
        // Half star if displayValue is 0.5 below starIndex (e.g. 3.5 is half of star 4)
        const isFull = displayValue >= starIndex;
        const isHalf = displayValue === starIndex - 0.5;
        const isActive = isFull || isHalf;

        return (
          <div key={starIndex} className="relative">
            {/* Base empty star */}
            <Star
              size={size}
              strokeWidth={1.5}
              className="text-zinc-700"
            />
            
            {/* Active filled star overlay */}
            {isActive && (
              <div
                className={clsx(
                  "absolute top-0 left-0 overflow-hidden text-neon-cyan transition-all",
                )}
                style={{ width: isHalf ? "50%" : "100%" }}
              >
                <Star
                  size={size}
                  fill="currentColor"
                  strokeWidth={1.5}
                  className="text-neon-cyan"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
