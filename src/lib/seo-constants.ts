/**
 * Client-safe SEO constants (no server-only imports — usable from both the
 * admin client components and the server-side seo lib).
 */

export const CHANGE_FREQ_OPTIONS = ["daily", "weekly", "monthly", "yearly"] as const;
export type ChangeFreq = (typeof CHANGE_FREQ_OPTIONS)[number];
