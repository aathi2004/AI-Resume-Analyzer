import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AtsAnalysisResult } from "@/types/analysis";

interface FeedbackSectionProps {
  result: AtsAnalysisResult;
}

/**
 * Compact summary + top improvements. Deep analysis (per-section reviews,
 * keyword intelligence, rejection risk, hire probability) lives in dedicated
 * components rendered around this one on the resume detail page.
 *
 * Falls back to legacy fields (`strengths`, `weaknesses`, `improvements`,
 * `sectionFeedback`) for analyses generated before schemaVersion=2.
 */
export function FeedbackSection({ result }: FeedbackSectionProps) {
  const improvements = result.topImprovements ?? result.improvements ?? [];
  const isLegacy = !result.schemaVersion;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between gap-3">
          <span>Recruiter summary</span>
          {result.targetRole && (
            <Badge variant="outline" className="font-normal">
              Scored for {result.targetRole}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {result.summary && (
          <p className="text-sm leading-relaxed italic text-muted-foreground border-l-2 border-primary/40 pl-4">
            {result.summary}
          </p>
        )}

        {improvements.length > 0 && (
          <div>
            <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
              Top improvements (prioritized)
            </p>
            <ol className="space-y-2 text-sm">
              {improvements.slice(0, 8).map((s, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {isLegacy && (
          <LegacyFields result={result} />
        )}
      </CardContent>
    </Card>
  );
}

/** Renders the old-schema arrays so analyses run before the strict rubric still look OK. */
function LegacyFields({ result }: { result: AtsAnalysisResult }) {
  if (!result.strengths?.length && !result.weaknesses?.length && !result.missingSkills?.length) {
    return null;
  }
  return (
    <div className="grid md:grid-cols-2 gap-6 pt-2 border-t">
      {result.strengths?.length ? (
        <div>
          <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
            Strengths
          </p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {result.strengths.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {result.weaknesses?.length ? (
        <div>
          <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
            Weaknesses
          </p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {result.weaknesses.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {result.missingSkills?.length ? (
        <div className="md:col-span-2">
          <p className="text-xs font-medium mb-2 uppercase tracking-wider text-muted-foreground">
            Missing skills
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.missingSkills.map((s) => (
              <Badge key={s} variant="warning">
                {s}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
