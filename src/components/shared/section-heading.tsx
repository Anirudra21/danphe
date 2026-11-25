import { Reveal } from "./reveal";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  /** highlight words inside the title rendered in the accent color */
  highlight?: string[];
  subtitle?: string;
  dark?: boolean;
  align?: "center" | "left";
  as?: "h2" | "h3";
}

/** Consistent section heading used across the site. */
export function SectionHeading({
  eyebrow,
  title,
  highlight = [],
  subtitle,
  dark = false,
  align = "center",
  as = "h2",
}: SectionHeadingProps) {
  const H = as;
  const titleParts: (string | { word: string })[] = [];
  if (highlight.length === 0) {
    titleParts.push(title);
  } else {
    // Split title into words, wrap matches of highlight terms
    const words = title.split(" ");
    words.forEach((w) => {
      const cleaned = w.replace(/[^a-zA-Z]/g, "");
      titleParts.push(highlight.includes(cleaned) ? { word: w } : w);
      titleParts.push(" ");
    });
  }

  return (
    <Reveal className={`${align === "center" ? "mx-auto text-center" : "text-left"} max-w-3xl`}>
      {eyebrow && (
        <span
          className={`mb-3 inline-block rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-wider ${
            dark
              ? "border border-danphe-accent-light/30 bg-danphe-accent/10 text-danphe-accent-light"
              : "border border-danphe-accent/20 bg-danphe-accent/5 text-danphe-accent"
          }`}
        >
          {eyebrow}
        </span>
      )}
      <H
        className={`font-heading text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15] ${
          dark ? "text-white" : "text-danphe-text"
        }`}
      >
        {titleParts.map((p, i) =>
          typeof p === "string" ? (
            <span key={i}>{p}</span>
          ) : (
            <span key={i} className={dark ? "text-danphe-accent-light" : "text-danphe-accent"}>
              {p.word}{" "}
            </span>
          )
        )}
      </H>
      {subtitle && (
        <p
          className={`mt-4 text-base leading-relaxed sm:text-lg ${
            dark ? "text-white/70" : "text-danphe-text-light"
          }`}
        >
          {subtitle}
        </p>
      )}
    </Reveal>
  );
}
