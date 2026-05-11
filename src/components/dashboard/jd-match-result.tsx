import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AtsScoreCard } from "@/components/dashboard/ats-score-card";
import type { JdMatchResult } from "@/types/analysis";

export function JdMatchResultView({ result }: { result: JdMatchResult }) {
  const verdictVariant =
    result.verdict === "Strong" ? "success" : result.verdict === "Moderate" ? "default" : "warning";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        <AtsScoreCard score={result.matchScore} label="JD match" />
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Verdict</span>
              <Badge variant={verdictVariant}>{result.verdict}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" /> Matched keywords
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.matchedKeywords.length === 0 ? (
                  <span className="text-xs text-muted-foreground">None detected.</span>
                ) : (
                  result.matchedKeywords.map((k) => <Badge key={k} variant="success">{k}</Badge>)
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <XCircle className="h-4 w-4 text-destructive" /> Missing keywords
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.missingKeywords.length === 0 ? (
                  <span className="text-xs text-muted-foreground">No critical gaps. Nice.</span>
                ) : (
                  result.missingKeywords.map((k) => <Badge key={k} variant="warning">{k}</Badge>)
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Required skills</CardTitle>
        </CardHeader>
        <CardContent className="p-0 divide-y">
          {result.requiredSkills.map((s, i) => (
            <div key={i} className="flex items-start gap-3 px-6 py-3">
              {s.present ? (
                <CheckCircle2 className="h-4 w-4 text-[color:var(--success)] mt-0.5 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{s.skill}</p>
                {s.evidence && <p className="text-xs text-muted-foreground mt-0.5">{s.evidence}</p>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {result.niceToHaveSkills.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nice to have</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {result.niceToHaveSkills.map((s, i) => (
                <Badge key={i} variant={s.present ? "success" : "outline"}>
                  {s.present ? "✓ " : ""}{s.skill}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {result.redFlags.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[color:var(--warning)]" /> Recruiter red flags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {result.redFlags.map((f, i) => (
                <li key={i} className="flex gap-2 text-muted-foreground">
                  <span className="text-[color:var(--warning)] mt-0.5">!</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tailoring suggestions</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {result.tailoringSuggestions.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-primary mt-0.5">→</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
