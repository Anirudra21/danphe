/** Globe marker row as serialized by the admin API + server pages. */
export interface MarkerRow {
  id: string;
  name: string;
  lat: number;
  lng: number;
  metric: string;
  type: "Hospital" | "Partner";
  /** Default/focus country on the public globe (max one row). */
  isHighlighted: boolean;
  order: number;
}

export const MARKER_TYPES = ["Hospital", "Partner"] as const;
export type MarkerType = (typeof MARKER_TYPES)[number];

export function serializeMarker(m: {
  id: string;
  name: string;
  lat: number;
  lng: number;
  metric: string;
  type: string;
  isHighlighted?: boolean;
  order: number;
}): MarkerRow {
  return {
    id: m.id,
    name: m.name,
    lat: m.lat,
    lng: m.lng,
    metric: m.metric,
    type: m.type === "Partner" ? "Partner" : "Hospital",
    isHighlighted: m.isHighlighted === true,
    order: m.order,
  };
}

/** Parses a coordinate input into a finite number (null when invalid). */
export function parseCoordinate(value: string): number | null {
  if (value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Rounds picked coordinates to one decimal (map precision). */
export function roundCoord(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Display formatting for coordinate inputs. Rounds to 4 decimals (≈ 11 m at
 * the equator) so transport-level float noise (e.g. 27.700000762939453)
 * never shows up in the form.
 */
export function formatCoordinate(value: number): string {
  return String(Math.round(value * 1e4) / 1e4);
}

export const LAT_MIN = -90;
export const LAT_MAX = 90;
export const LNG_MIN = -180;
export const LNG_MAX = 180;
