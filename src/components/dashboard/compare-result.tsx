import { TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CompareResult } from "@/types/analysis";

const RECOMMENDATION_LABEL: Record<CompareResult["recommendation"], { label: string; variant: "success" | "warning" | "default" }> = {
  "ship-new": { label: "Ship the new version", variant: "success" },
  "keep-base": { label: "Keep the base version", variant: "warning" },
  "merge-best-of-both": { label: "Merge the best of both", variant: "default" },
};

export function CompareResultView({ result }: { result: CompareResult }) {
  const rec = RECOMMENDATION_LABEL[result.recommendation];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center justify-between">
            <span>Verdict</span>
            <Badge variant={rec.variant}>{rec.label}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground italic">{result.verdict}</p>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[color:var(--success)]" /> What improved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {result.improvedAreas.length === 0 ? (
                <li className="text-muted-foreground text-xs">No notable improvements detected.</li>
              ) : (
                result.improvedAreas.map((a, i) => (
                  <li key={i} className="text-muted-foreground">• {a}</li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-destructive" /> What regressed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {result.regressedAreas.length === 0 ? (
                <li className="text-muted-foreground text-xs">Nothing got worse — clean upgrade.</li>
              ) : (
                result.regressedAreas.map((a, i) => (
                  <li key={i} className="text-muted-foreground">• {a}</li>
                ))
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[color:var(--warning)]" /> Still missing in both
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {result.remainingGaps.length === 0 ? (
              <li className="text-muted-foreground text-xs">No persistent gaps. Solid resume.</li>
            ) : (
              result.remainingGaps.map((a, i) => (
                <li key={i} className="text-muted-foreground">• {a}</li>
              ))
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
