"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "section" | "article" | "li" | "span";
  once?: boolean;
}

/** Scroll-triggered fade-up reveal (respects prefers-reduced-motion). */
export function Reveal({ children, className, delay = 0, y = 24, as = "div", once = true }: RevealProps) {
  const reduced = useReducedMotion();
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </Comp>
  );
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } },
};

interface StaggerProps {
  children: ReactNode;
  className?: string;
  itemClassName?: string;
  items?: ReactNode[];
}

/** Staggered reveal container — pass children array via items, or children for single wrapper. */
export function Stagger({ children, className, items, itemClassName }: StaggerProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{items ? items.map((it, i) => <div key={i} className={itemClassName}>{it}</div>) : children}</div>;
  }
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className={className}
    >
      {items
        ? items.map((it, i) => (
            <motion.div key={i} variants={itemVariants} className={itemClassName}>
              {it}
            </motion.div>
          ))
        : children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}
