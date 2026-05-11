import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AtsScoreCard } from "@/components/dashboard/ats-score-card";
import { SkillsChart } from "@/components/dashboard/skills-chart";
import { AnalyzeButton } from "@/components/dashboard/analyze-button";
import { FeedbackSection } from "@/components/dashboard/feedback-section";
import { ExportPdfButton } from "@/components/dashboard/export-pdf-button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { DeleteResumeButton } from "@/components/dashboard/delete-resume-button";
import { ScoreBreakdownCard } from "@/components/dashboard/score-breakdown-card";
import { SectionReviewPanel } from "@/components/dashboard/section-review-panel";
import { RejectionRiskCard } from "@/components/dashboard/rejection-risk-card";
import { KeywordAnalysisCard } from "@/components/dashboard/keyword-analysis-card";
import { HireProbabilityCard } from "@/components/dashboard/hire-probability-card";
import { formatBytes } from "@/lib/utils";
import type { AtsAnalysisResult } from "@/types/analysis";

const TYPE_LABEL: Record<string, string> = {
  ATS: "ATS analysis",
  JD_MATCH: "JD match",
  COVER_LETTER: "Cover letter",
  COMPARE: "Comparison",
};

export default async function ResumeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const resume = await db.resume.findFirst({
    where: { id, userId: user.id },
    include: {
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!resume) notFound();

  const atsAnalyses = resume.analyses.filter((a) => a.type === "ATS");
  const latestAts = atsAnalyses[0];
  const result = latestAts?.result as AtsAnalysisResult | null | undefined;
  const isV2 = result?.schemaVersion === 2;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold truncate">{resume.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {formatBytes(resume.fileSize)} ·{" "}
            uploaded {formatDistanceToNow(resume.createdAt, { addSuffix: true })}
            {result?.targetRole && (
              <> · scored for <span className="font-medium text-foreground">{result.targetRole}</span></>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" /> View PDF
            </a>
          </Button>
          <DeleteResumeButton resumeId={resume.id} resumeTitle={resume.title} />
          {result && <ExportPdfButton resumeTitle={resume.title} result={result} />}
          <AnalyzeButton resumeId={resume.id} />
        </div>
      </div>

      {!result ? (
        <EmptyState
          title="No analysis yet"
          description="Click 'Run new analysis' to score this resume against the strict recruiter rubric. Pick a target role for tighter scoring."
        />
      ) : (
        <>
          {/* Score + chart */}
          <div className="grid gap-4 md:grid-cols-2">
            <AtsScoreCard score={result.atsScore ?? latestAts!.atsScore ?? 0} />
            <SkillsChart data={result.skillsBreakdown ?? []} />
          </div>

          {/* v2 strict-mode panels */}
          {isV2 && result.scoreBreakdown && (
            <div className="grid gap-4 md:grid-cols-2">
              <ScoreBreakdownCard breakdown={result.scoreBreakdown} />
              {result.hireProbability && <HireProbabilityCard prob={result.hireProbability} />}
            </div>
          )}

          {isV2 && result.rejectionRisk && (
            <RejectionRiskCard risk={result.rejectionRisk} />
          )}

          {isV2 && result.keywordAnalysis && (
            <KeywordAnalysisCard analysis={result.keywordAnalysis} />
          )}

          {/* Recruiter summary + top improvements (works for v1 and v2) */}
          <FeedbackSection result={result} />

          {isV2 && result.sectionReviews && result.sectionReviews.length > 0 && (
            <SectionReviewPanel reviews={result.sectionReviews} />
          )}
        </>
      )}

      {resume.analyses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All analyses</CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y">
            {resume.analyses.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-medium truncate">{TYPE_LABEL[a.type] ?? a.type}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDistanceToNow(a.createdAt, { addSuffix: true })}
                    {a.targetRole && <> · {a.targetRole}</>}
                    {a.status !== "COMPLETED" && (
                      <> · <span className="capitalize">{a.status.toLowerCase()}</span></>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {a.atsScore != null && <Badge variant="default">ATS {a.atsScore}</Badge>}
                  {a.matchScore != null && <Badge variant="success">Match {a.matchScore}</Badge>}
                  {a.type === "COVER_LETTER" && <Badge variant="secondary">Letter</Badge>}
                  {a.type === "COMPARE" && <Badge variant="outline">Compare</Badge>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground text-center">
        <Link href="/dashboard/job-match" className="underline">Match this resume to a JD</Link>
        {" · "}
        <Link href="/dashboard/cover-letter" className="underline">Generate a cover letter</Link>
      </p>
    </div>
  );
}
