"use client";

import { useRef, useState } from "react";
import { Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { roundCoord } from "@/components/admin/globe/shared";

/**
 * Mini equirectangular map for picking marker coordinates.
 *
 * The box is a 2:1 world map (background /images/globe/earth-day.jpg). A click
 * maps pixel coordinates to lat/lng:
 *   lat = 90 - (y / height) * 180
 *   lng = (x / width) * 360 - 180
 * The current marker of the selected row is drawn in teal; the pending pick is
 * drawn in amber until "Use these coordinates" applies it.
 */
export function MiniMap({
  marker,
  onApply,
  disabled = false,
  selectedLabel,
}: {
  marker: { lat: number; lng: number } | null;
  onApply: (lat: number, lng: number) => void;
  disabled?: boolean;
  selectedLabel?: string | null;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(null);

  function handleClick(event: React.MouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const lat = Math.min(90, Math.max(-90, 90 - (y / rect.height) * 180));
    const lng = Math.min(180, Math.max(-180, (x / rect.width) * 360 - 180));
    setPending({ lat: roundCoord(lat), lng: roundCoord(lng) });
  }

  const toPercent = (lat: number, lng: number) => ({
    left: `${((lng + 180) / 360) * 100}%`,
    top: `${((90 - lat) / 180) * 100}%`,
  });

  return (
    <div className="grid gap-2">
      <div
        ref={boxRef}
        role="application"
        aria-label="World map. Click to pick marker coordinates."
        title="Click the map to pick coordinates"
        onClick={handleClick}
        className={`relative aspect-[2/1] w-full overflow-hidden rounded-xl border border-border bg-muted bg-cover bg-center ${
          disabled ? "cursor-not-allowed opacity-60" : "cursor-crosshair"
        }`}
        style={{ backgroundImage: "url('/images/globe/earth-day.jpg')" }}
      >
        {marker ? (
          <span
            aria-hidden
            style={toPercent(marker.lat, marker.lng)}
            className="absolute z-10 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span className="absolute h-4 w-4 rounded-full bg-teal-500/30" />
            <span className="relative h-2.5 w-2.5 rounded-full border border-white bg-teal-600 dark:border-background" />
          </span>
        ) : null}

        {pending ? (
          <span
            aria-hidden
            style={toPercent(pending.lat, pending.lng)}
            className="absolute z-20 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span className="absolute h-4 w-4 animate-pulse rounded-full bg-amber-400/40" />
            <span className="relative h-2.5 w-2.5 rounded-full border border-white bg-amber-500 dark:border-background" />
          </span>
        ) : null}

        {pending ? (
          <span
            aria-hidden
            className="absolute left-2 top-2 z-30 rounded-md bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground shadow-sm"
          >
            {pending.lat.toFixed(1)}, {pending.lng.toFixed(1)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {disabled
            ? "Select a row below, then click the map to pick coordinates."
            : selectedLabel
              ? `Click the map to pick coordinates for “${selectedLabel}”.`
              : "Click the map to pick coordinates."}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || !pending}
          onClick={() => {
            if (pending) {
              onApply(pending.lat, pending.lng);
              setPending(null);
            }
          }}
        >
          <Check className="mr-2 h-4 w-4" aria-hidden />
          Use these coordinates
        </Button>
      </div>
    </div>
  );
}
