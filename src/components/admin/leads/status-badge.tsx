import { Badge } from "@/components/ui/badge";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  type LeadStatus,
} from "@/components/admin/leads/shared";

/** Colored pipeline badge (teal/amber/emerald/rose/zinc families only). */
export function StatusBadge({
  status,
  className,
}: {
  status: LeadStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={`border-transparent ${STATUS_BADGE_CLASSES[status]} ${className ?? ""}`}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
