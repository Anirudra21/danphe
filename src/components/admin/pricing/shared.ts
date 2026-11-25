/** Pricing plan row as serialized by the admin API + server pages. */
export interface PlanRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  highlight: boolean;
  features: string[];
  order: number;
}

export const MAX_FEATURES = 60;

export function serializePlan(p: {
  id: string;
  slug: string;
  name: string;
  description: string;
  highlight: boolean;
  features: string;
  order: number;
}): PlanRow {
  let features: string[] = [];
  try {
    const parsed = JSON.parse(p.features);
    if (Array.isArray(parsed)) features = parsed.filter((v): v is string => typeof v === "string");
  } catch {
    features = [];
  }
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    highlight: p.highlight,
    features,
    order: p.order,
  };
}
