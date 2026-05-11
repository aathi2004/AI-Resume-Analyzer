"use client";

import { motion } from "motion/react";
import {
  BarChart3,
  Brain,
  FileSearch,
  GitCompare,
  PenLine,
  Target,
} from "lucide-react";

const features = [
  {
    icon: BarChart3,
    title: "ATS Score with diagnostics",
    desc: "A 0-100 readability score and exactly which sections are dragging you down.",
  },
  {
    icon: Target,
    title: "Job description matching",
    desc: "Paste a JD, get a match score, missing keywords, and tailoring suggestions.",
  },
  {
    icon: PenLine,
    title: "Cover letters that don't sound like AI",
    desc: "Tailored to the company and role, grounded in your actual achievements.",
  },
  {
    icon: GitCompare,
    title: "Version comparison",
    desc: "Diff two versions of your resume — see what improved, what regressed.",
  },
  {
    icon: FileSearch,
    title: "Recruiter simulation",
    desc: "What a senior recruiter would flag in the first 30 seconds of skimming.",
  },
  {
    icon: Brain,
    title: "Skill-gap analysis",
    desc: "Highlights the in-demand skills you're missing for your target role.",
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 border-t bg-muted/20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-medium text-primary">Features</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
            Every tool a serious job seeker actually needs.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Built around what real recruiters look for, not generic checklists.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
              className="rounded-xl border bg-card p-6 hover:shadow-md transition-shadow"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
