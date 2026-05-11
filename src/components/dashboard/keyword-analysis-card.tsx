"use client";

import { CheckCircle2, XCircle, Repeat, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { KeywordAnalysis } from "@/types/analysis";

interface KeywordAnalysisCardProps {
  analysis: KeywordAnalysis;
}

function metric(label: string, value: number) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{clamped}</span>
      </div>
      <Progress value={clamped} />
    </div>
  );
}

export function KeywordAnalysisCard({ analysis }: KeywordAnalysisCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Keyword intelligence</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          {metric("Density", analysis.densityScore ?? 0)}
          {metric("Relevance", analysis.relevanceScore ?? 0)}
          {metric("Role alignment", analysis.roleAlignmentScore ?? 0)}
        </div>

        {analysis.matched?.length > 0 && (
          <KeywordRow
            icon={<CheckCircle2 className="h-3.5 w-3.5 text-[color:var(--success)]" />}
            label="Matched"
            items={analysis.matched}
            variant="success"
          />
        )}
        {analysis.missing?.length > 0 && (
          <KeywordRow
            icon={<XCircle className="h-3.5 w-3.5 text-destructive" />}
            label="Missing (high value)"
            items={analysis.missing}
            variant="destructive"
          />
        )}
        {analysis.overusedBuzzwords?.length > 0 && (
          <KeywordRow
            icon={<Repeat className="h-3.5 w-3.5 text-[color:var(--warning)]" />}
            label="Overused buzzwords"
            items={analysis.overusedBuzzwords}
            variant="warning"
          />
        )}
        {analysis.fillerTerms?.length > 0 && (
          <KeywordRow
            icon={<AlertCircle className="h-3.5 w-3.5 text-muted-foreground" />}
            label="Filler terms"
            items={analysis.fillerTerms}
            variant="secondary"
          />
        )}
      </CardContent>
    </Card>
  );
}

function KeywordRow({
  icon,
  label,
  items,
  variant,
}: {
  icon: React.ReactNode;
  label: string;
  items: string[];
  variant: "success" | "destructive" | "warning" | "secondary";
}) {
  return (
    <div>
      <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        {icon}
        {label}
        <span className="text-muted-foreground/60 normal-case font-normal">
          · {items.length}
        </span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((k, i) => (
          <Badge key={i} variant={variant}>
            {k}
          </Badge>
        ))}
      </div>
    </div>
  );
}
