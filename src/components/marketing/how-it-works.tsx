"use client";

import { motion } from "motion/react";
import { UploadCloud, Brain, FileCheck2 } from "lucide-react";

const steps = [
  {
    icon: UploadCloud,
    title: "Upload your resume",
    desc: "Drop a PDF. We extract every line and section in seconds.",
  },
  {
    icon: Brain,
    title: "AI analyzes it like a recruiter",
    desc: "Section-by-section feedback, keyword density, role fit, and ATS readability.",
  },
  {
    icon: FileCheck2,
    title: "Apply with confidence",
    desc: "Get tailored cover letters, JD matching, and version-over-version improvement tracking.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-medium text-primary">How it works</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
            From upload to interview, in three steps.
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="relative rounded-xl border bg-card p-6"
            >
              <div className="absolute -top-3 left-6 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                {i + 1}
              </div>
              <s.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
