"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Search, Users } from "lucide-react";
import { CLIENTS, initialOf, type Client } from "@/data/clients";

function ClientCard({ client }: { client: Client }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-danphe-border bg-white p-4 shadow-sm transition-shadow hover:shadow-lg">
      <div className="relative h-12 w-12 shrink-0">
        {client.logo ? (
          <Image
            src={client.logo}
            alt={client.name}
            loading="lazy"
            fill
            sizes="48px"
            className="object-contain"
          />
        ) : (
          <div
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-danphe-primary/10 text-lg font-bold text-danphe-primary"
            aria-hidden
          >
            {initialOf(client.name)}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-danphe-primary">{client.name}</p>
      </div>
    </div>
  );
}

export function ClientsGrid({ clients }: { clients?: Client[] }) {
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const LIST = clients ?? CLIENTS;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LIST;
    return LIST.filter((c) => c.name.toLowerCase().includes(q));
  }, [query, LIST]);

  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4">
        {/* Search filter */}
        <div className="mb-8 flex justify-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-danphe-text-light/60" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients by name…"
              aria-label="Search clients by name"
              className="h-11 w-full rounded-full border border-danphe-border bg-white pl-10 pr-4 text-sm text-danphe-text shadow-sm outline-none transition-all placeholder:text-danphe-text-light/60 focus-visible:border-danphe-accent/50 focus-visible:ring-2 focus-visible:ring-danphe-accent/30"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Users className="h-10 w-10 text-danphe-accent/40" aria-hidden />
            <p className="text-sm text-danphe-text-light">
              No clients match &ldquo;{query}&rdquo;. Try a different search.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="list" aria-label="Client list">
            {filtered.map((client, i) => (
              <motion.div
                key={client.name}
                role="listitem"
                initial={reduced ? undefined : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ duration: 0.4, delay: Math.min(i * 0.04, 0.6) }}
              >
                <ClientCard client={client} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
