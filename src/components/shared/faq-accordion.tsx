"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQS } from "@/data/testimonials";
import { Reveal } from "./reveal";

interface FaqAccordionProps {
  questions?: { question: string; answer: string }[];
  className?: string;
}

/** Accessible animated accordion (one item open at a time). */
export function FaqAccordion({ questions = FAQS, className }: FaqAccordionProps) {
  return (
    <Reveal className={className}>
      <Accordion type="single" collapsible className="w-full">
        {questions.map((faq, i) => (
          <AccordionItem
            key={i}
            value={`item-${i}`}
            className="rounded-xl border border-danphe-border bg-white px-4 shadow-sm transition-all duration-300 data-[state=open]:border-danphe-accent/30 data-[state=open]:shadow-md"
          >
            <AccordionTrigger className="py-4 text-left text-base font-semibold text-danphe-text hover:text-danphe-primary hover:no-underline sm:text-lg">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-sm leading-relaxed text-danphe-text-light sm:text-base">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Reveal>
  );
}
