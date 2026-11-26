/** Country markers for the interactive 3D globe */
export interface GlobeCountry {
  name: string;
  lat: number;
  lng: number;
  metric: string;
  type: "Hospital" | "Partner";
  /** Default/focus country — set from the admin panel (GlobeMarker.isHighlighted). */
  highlighted?: boolean;
}

export const GLOBE_COUNTRIES: GlobeCountry[] = [
  { name: "Nepal", lat: 27.7, lng: 85.3, metric: "60+ Hospitals", type: "Hospital", highlighted: true },
  { name: "India", lat: 20.6, lng: 78.9, metric: "15+ Hospitals", type: "Hospital" },
  { name: "Bangladesh", lat: 23.7, lng: 90.3, metric: "5+ Hospitals", type: "Hospital" },
  { name: "Kenya", lat: -1.3, lng: 36.8, metric: "4+ Hospitals", type: "Hospital" },
  { name: "Sri Lanka", lat: 7.9, lng: 80.7, metric: "3+ Hospitals", type: "Hospital" },
  { name: "Nigeria", lat: 9.1, lng: 8.7, metric: "3+ Hospitals", type: "Hospital" },
  { name: "Bhutan", lat: 27.5, lng: 90.4, metric: "3+ Hospitals", type: "Hospital" },
  { name: "Myanmar", lat: 19.8, lng: 96.1, metric: "2+ Hospitals", type: "Hospital" },
  { name: "United States", lat: 39.8, lng: -98.6, metric: "2+ Partners", type: "Partner" },
  { name: "Ethiopia", lat: 9.1, lng: 40.5, metric: "2+ Hospitals", type: "Hospital" },
  { name: "United Kingdom", lat: 54.4, lng: -2.9, metric: "1+ Partner", type: "Partner" },
];

export const ACTIVE_REGIONS: { name: string; metric: string }[] = GLOBE_COUNTRIES.map(
  ({ name, metric }) => ({ name, metric })
);
