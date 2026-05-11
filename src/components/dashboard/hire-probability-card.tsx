"use client";

import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { HireProbability, MarketTier } from "@/types/analysis";
import { cn } from "@/lib/utils";

interface HireProbabilityCardProps {
  prob: HireProbability;
}

function tierColor(score: number) {
  if (score >= 75) return "var(--success)";
  if (score >= 50) return "var(--primary)";
  if (score >= 30) return "var(--warning)";
  return "var(--destructive)";
}

const TIER_VARIANT: Record<MarketTier, "success" | "default" | "warning" | "destructive"> = {
  "Top 10%": "success",
  "Top 25%": "success",
  Average: "default",
  "Below Average": "warning",
  "Bottom 25%": "destructive",
};

function Row({ label, value }: { label: string; value: number }) {
  const score = Math.max(0, Math.min(100, Math.round(value)));
  const color = tierColor(score);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-sm font-semibold tabular-nums" style={{ color }}>
          {score}%
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full")}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{ background: color }}
        />
      </div>
    </div>
  );
}

export function HireProbabilityCard({ prob }: HireProbabilityCardProps) {
  const tier = prob.marketCompetitiveness ?? "Average";
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span>Hire probability</span>
          <Badge variant={TIER_VARIANT[tier] ?? "default"}>{tier}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          By company type
        </p>
        <Row label="Product company (FAANG-tier)" value={prob.productCompany ?? 0} />
        <Row label="Service company (IT services)" value={prob.serviceCompany ?? 0} />
        <Row label="Startup (early-stage)" value={prob.startup ?? 0} />

        <p className="text-xs uppercase tracking-wider text-muted-foreground pt-2">
          Funnel probabilities
        </p>
        <Row label="ATS pass" value={prob.atsPassProbability ?? 0} />
        <Row label="Interview screen" value={prob.interviewProbability ?? 0} />
      </CardContent>
    </Card>
  );
}
