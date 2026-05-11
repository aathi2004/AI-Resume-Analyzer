"use client";

import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  SCORE_CATEGORY_LABELS,
  SCORE_WEIGHTS,
  type ScoreBreakdown,
} from "@/types/analysis";
import { cn } from "@/lib/utils";

interface ScoreBreakdownCardProps {
  breakdown: ScoreBreakdown;
}

const ORDER: (keyof ScoreBreakdown)[] = [
  "experienceQuality",
  "projectQuality",
  "skillsRelevance",
  "structureFormatting",
  "keywordMatch",
  "impactMetrics",
  "grammarClarity",
];

function tierColor(score: number) {
  if (score >= 85) return "var(--success)";
  if (score >= 70) return "var(--primary)";
  if (score >= 50) return "var(--warning)";
  return "var(--destructive)";
}

export function ScoreBreakdownCard({ breakdown }: ScoreBreakdownCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span>Score breakdown</span>
          <span className="text-xs text-muted-foreground font-normal">
            weighted to 100
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {ORDER.map((key) => {
          const cat = breakdown?.[key];
          if (!cat) return null;
          const score = Math.max(0, Math.min(100, Math.round(cat.score ?? 0)));
          const color = tierColor(score);
          const weight = SCORE_WEIGHTS[key];
          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">
                  {SCORE_CATEGORY_LABELS[key]}
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    · {weight}%
                  </span>
                </span>
                <span
                  className="text-sm font-semibold tabular-nums"
                  style={{ color }}
                >
                  {score}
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
              {cat.notes && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {cat.notes}
                </p>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
