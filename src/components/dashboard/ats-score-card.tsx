"use client";

import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AtsScoreCardProps {
  score: number;
  label?: string;
  className?: string;
}

export function AtsScoreCard({ score, label = "ATS Score", className }: AtsScoreCardProps) {
  const tier = score >= 85 ? "great" : score >= 70 ? "good" : score >= 50 ? "fair" : "poor";
  const color =
    tier === "great"
      ? "var(--success)"
      : tier === "good"
        ? "var(--primary)"
        : tier === "fair"
          ? "var(--warning)"
          : "var(--destructive)";
  const tierLabel = { great: "Excellent", good: "Strong", fair: "Needs work", poor: "At risk" }[tier];

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.max(0, Math.min(100, score));

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader>
        <CardTitle className="text-base">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 140 140" className="h-32 w-32 -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke="var(--muted)"
                strokeWidth="10"
                fill="none"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                stroke={color}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                initial={{ strokeDasharray: circumference, strokeDashoffset: circumference }}
                animate={{
                  strokeDashoffset: circumference - (circumference * safeScore) / 100,
                }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tabular-nums">{Math.round(safeScore)}</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">/ 100</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm uppercase tracking-wide text-muted-foreground">Verdict</p>
            <p className="mt-1 text-xl font-semibold" style={{ color }}>
              {tierLabel}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Based on parseable sections, keyword density, action verbs, and role fit signals.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
