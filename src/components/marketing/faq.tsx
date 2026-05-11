"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Will my resume data be used to train AI models?",
    a: "No. Your resume is never used as training data. It's stored privately under your account and you can delete it any time.",
  },
  {
    q: "Which file formats are supported?",
    a: "PDF only — we want to score what an ATS will actually parse. Word docs may render differently.",
  },
  {
    q: "How accurate is the ATS score?",
    a: "We model the most common parser checks (sections, keywords, action verbs, dates, formatting) and grade for role fit. Treat it as directional, not a guarantee — every ATS is different.",
  },
  {
    q: "Can I cancel any time?",
    a: "Yes. Cancellation is one click in the billing portal. You keep Pro access until the end of the period.",
  },
  {
    q: "Do you support team or recruiter use?",
    a: "Coming soon. Drop us a note via the contact link and we'll add you to the waitlist.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="py-24">
      <div className="mx-auto max-w-3xl px-6">
        <div className="text-center mb-12">
          <p className="text-sm font-medium text-primary">FAQ</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
            Common questions
          </h2>
        </div>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
