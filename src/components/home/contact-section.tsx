"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ContactForm } from "@/components/shared/contact-form";
import { SITE } from "@/data/site";

/** Home page contact section: form + embedded Google Map. */
export function ContactSection({
  email = SITE.email,
  mapEmbed = SITE.mapEmbed,
}: {
  email?: string;
  mapEmbed?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <section
      id="contact"
      className="dot-pattern-light relative overflow-x-hidden bg-danphe-bg-alt py-20 md:py-28"
      aria-label="Contact Us"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <motion.div
          className="mb-12 text-center"
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-heading mb-3 text-3xl font-bold text-danphe-primary md:text-4xl">
            Let us know how we can help you.
          </h2>
          <p className="text-danphe-text">
            You can send an email to {email}{" "}
            <a href={`mailto:${email}`} className="font-medium text-danphe-accent hover:underline">
              {email}
            </a>
          </p>
        </motion.div>

        <div className="grid gap-12 lg:grid-cols-2">
          <motion.div
            initial={reduced ? undefined : { opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <ContactForm />
          </motion.div>
          <motion.div
            initial={reduced ? undefined : { opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="h-full min-h-[400px] overflow-hidden rounded-3xl border border-danphe-border/30 shadow-premium-lg">
              <iframe
                src={mapEmbed}
                width="100%"
                height="100%"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Danphe Health Office Location"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
