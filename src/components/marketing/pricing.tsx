"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { PRICING } from "@/lib/constants";

const tiers = [
  {
    name: "Free",
    price: 0,
    blurb: "Perfect for trying it out.",
    cta: { label: "Start free", href: "/dashboard" },
    features: [
      "3 AI analyses per month",
      "Up to 2 stored resumes",
      "ATS score + section feedback",
      "Light keyword suggestions",
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    price: PRICING.monthly.amount,
    blurb: "For active job seekers and career switchers.",
    cta: { label: "Upgrade to Pro", href: "/dashboard/billing" },
    features: [
      "200 AI analyses per month",
      "Unlimited cover letters",
      "JD matching & keyword optimization",
      "Resume version comparison",
      "Recruiter simulation feedback",
      "PDF export of every analysis",
    ],
    highlighted: true,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="py-24 border-t bg-muted/20">
      <div className="mx-auto max-w-5xl px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-medium text-primary">Pricing</p>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">
            Simple pricing. Cancel any time.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Start free. Upgrade when you&apos;re ready to apply at scale.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className={`rounded-xl border p-6 ${
                tier.highlighted
                  ? "border-primary/50 bg-card shadow-lg shadow-primary/10 ring-1 ring-primary/20"
                  : "bg-card"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-semibold">{tier.name}</h3>
                {tier.highlighted && (
                  <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium">
                    Most popular
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{tier.blurb}</p>
              <div className="mt-5 flex items-baseline">
                <span className="text-4xl font-bold">${tier.price}</span>
                <span className="ml-1 text-sm text-muted-foreground">/ month</span>
              </div>
              <Button asChild className="mt-6 w-full" variant={tier.highlighted ? "default" : "outline"}>
                <Link href={tier.cta.href}>{tier.cta.label}</Link>
              </Button>
              <ul className="mt-6 space-y-2.5 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
