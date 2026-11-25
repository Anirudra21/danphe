"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MARQUEE_CLIENTS, type Client } from "@/data/clients";
import { motion, useReducedMotion } from "framer-motion";

/** Infinite, seamless, pause-on-hover client logo marquee. */
export function LogoMarquee({ clients }: { clients?: Client[] }) {
  const reduced = useReducedMotion();
  // The marquee is a logo strip: entries without an uploaded logo fall back
  // to the static list so the strip never renders empty tiles.
  const logoClients = (clients ?? MARQUEE_CLIENTS).filter(
    (c): c is Client & { logo: string } => Boolean(c.logo)
  );
  const source = logoClients.length > 0 ? logoClients : MARQUEE_CLIENTS;
  const items = [...source, ...source]; // duplicate for seamless loop

  return (
    <section id="trusted" className="bg-danphe-bg-light py-20 md:py-28" aria-label="Trusted Hospitals">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <motion.div
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <h2 className="font-heading mb-3 text-3xl font-bold text-danphe-primary md:text-4xl">
            Trusted by Leading Healthcare Institutions
          </h2>
        </motion.div>

        <div className="overflow-hidden" role="region" aria-label="Client logos carousel">
          <div className="animate-marquee flex w-max">
            {items.map((client, i) => (
              <div
                key={`${client.name}-${i}`}
                className="mx-2 flex-shrink-0 rounded-xl border border-danphe-border/30 bg-white px-6 py-4 transition-shadow hover:shadow-md"
                aria-label={client.name}
              >
                <Image
                  src={client.logo}
                  alt={client.name}
                  loading="lazy"
                  width={0}
                  height={0}
                  sizes="120px"
                  style={{ width: "auto", height: "2rem" }}
                  className="h-8 w-auto object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        <motion.div
          initial={reduced ? undefined : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 text-center"
        >
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-medium text-danphe-accent transition-colors hover:text-danphe-accent-light"
            href="/clients"
          >
            View All
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
