"use client";

import { ShieldAlert, AlertTriangle, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { RejectionRisk } from "@/types/analysis";

interface RejectionRiskCardProps {
  risk: RejectionRisk;
}

const CONFIDENCE = {
  Low: { label: "Low rejection risk", variant: "success" as const },
  Medium: { label: "Medium rejection risk", variant: "warning" as const },
  High: { label: "High rejection risk", variant: "destructive" as const },
};

export function RejectionRiskCard({ risk }: RejectionRiskCardProps) {
  const c = CONFIDENCE[risk.confidence] ?? CONFIDENCE.Medium;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            Why this resume may get rejected
          </span>
          <Badge variant={c.variant}>{c.label}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {risk.competitivePositioning && (
          <p className="text-sm italic text-muted-foreground border-l-2 border-destructive/40 pl-3">
            {risk.competitivePositioning}
          </p>
        )}

        {risk.topReasons?.length > 0 && (
          <div>
            <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
              Top rejection reasons
            </p>
            <ol className="space-y-2 text-sm">
              {risk.topReasons.slice(0, 5).map((r, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive text-xs font-semibold">
                    {i + 1}
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {risk.riskFactors?.length > 0 && (
          <div>
            <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
              Hiring risk factors
            </p>
            <ul className="space-y-1.5 text-sm">
              {risk.riskFactors.map((f, i) => (
                <li key={i} className="flex gap-2 text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[color:var(--warning)]" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {risk.missingTechnologies?.length > 0 && (
          <div>
            <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
              Missing technologies for this role
            </p>
            <div className="flex flex-wrap gap-1.5">
              {risk.missingTechnologies.map((m, i) => (
                <Badge key={i} variant="destructive" className="gap-1">
                  <X className="h-3 w-3" /> {m}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
