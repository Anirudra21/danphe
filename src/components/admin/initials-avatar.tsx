import { initialsFromName } from "@/components/admin/clients/shared";

/**
 * Teal initials tile used where a client/testimonial has no logo.
 * Mirrors the avatar the public site renders for logo-less clients.
 */
export function InitialsAvatar({
  name,
  initials,
  size = "md",
  className = "",
}: {
  name: string;
  initials?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const text = (initials && initials.trim()) || initialsFromName(name);
  const dims =
    size === "sm" ? "h-8 w-8 text-[11px]" : size === "lg" ? "h-16 w-16 text-lg" : "h-10 w-10 text-xs";
  return (
    <div
      aria-hidden
      className={`flex shrink-0 select-none items-center justify-center rounded-lg bg-teal-600/15 font-bold tracking-wide text-teal-700 dark:bg-teal-400/20 dark:text-teal-300 ${dims} ${className}`}
    >
      {text || "?"}
    </div>
  );
}
