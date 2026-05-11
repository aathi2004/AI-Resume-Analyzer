"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  SCORE_CATEGORY_LABELS,
  SCORE_WEIGHTS,
  type AtsAnalysisResult,
  type ScoreBreakdown,
} from "@/types/analysis";

interface ExportPdfButtonProps {
  resumeTitle: string;
  result: AtsAnalysisResult;
}

export function ExportPdfButton({ resumeTitle, result }: ExportPdfButtonProps) {
  async function exportPdf() {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 48;
    const width = doc.internal.pageSize.getWidth() - margin * 2;
    let y = margin;

    const heading = (text: string, size = 14) => {
      if (y > doc.internal.pageSize.getHeight() - margin - size) {
        doc.addPage();
        y = margin;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(size);
      doc.text(text, margin, y);
      y += size + 8;
    };
    const body = (text: string, size = 10) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(text, width) as string[];
      lines.forEach((line) => {
        if (y > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          y = margin;
        }
        doc.text(line, margin, y);
        y += size + 4;
      });
      y += 6;
    };
    const bullets = (items?: string[]) => {
      if (!items?.length) return;
      items.forEach((s) => body(`• ${s}`));
    };

    heading(`Resume Analysis — ${resumeTitle}`, 18);
    body(`ATS Score: ${result.atsScore} / 100${result.targetRole ? ` · ${result.targetRole}` : ""}`);
    if (result.summary) body(result.summary);

    // ─── v2 fields ──────────────────────────────────────────────────────────
    if (result.scoreBreakdown) {
      heading("Score breakdown");
      const breakdown = result.scoreBreakdown as ScoreBreakdown;
      (Object.keys(SCORE_WEIGHTS) as (keyof ScoreBreakdown)[]).forEach((key) => {
        const cat = breakdown[key];
        if (!cat) return;
        body(`${SCORE_CATEGORY_LABELS[key]} (${SCORE_WEIGHTS[key]}%): ${cat.score} / 100`);
        if (cat.notes) body(`    ${cat.notes}`);
      });
    }

    if (result.topImprovements?.length) {
      heading("Top improvements");
      result.topImprovements.forEach((s, i) => body(`${i + 1}. ${s}`));
    } else if (result.improvements?.length) {
      heading("Improvements");
      bullets(result.improvements);
    }

    if (result.rejectionRisk) {
      heading("Rejection risk");
      body(`Confidence: ${result.rejectionRisk.confidence}`);
      if (result.rejectionRisk.competitivePositioning) {
        body(result.rejectionRisk.competitivePositioning);
      }
      if (result.rejectionRisk.topReasons?.length) {
        body("Top reasons:");
        result.rejectionRisk.topReasons.forEach((r, i) => body(`  ${i + 1}. ${r}`));
      }
      if (result.rejectionRisk.missingTechnologies?.length) {
        body(`Missing tech: ${result.rejectionRisk.missingTechnologies.join(", ")}`);
      }
    }

    if (result.keywordAnalysis) {
      heading("Keyword analysis");
      body(`Density: ${result.keywordAnalysis.densityScore} · Relevance: ${result.keywordAnalysis.relevanceScore} · Role alignment: ${result.keywordAnalysis.roleAlignmentScore}`);
      if (result.keywordAnalysis.matched?.length) body(`Matched: ${result.keywordAnalysis.matched.join(", ")}`);
      if (result.keywordAnalysis.missing?.length) body(`Missing: ${result.keywordAnalysis.missing.join(", ")}`);
      if (result.keywordAnalysis.overusedBuzzwords?.length) {
        body(`Overused buzzwords: ${result.keywordAnalysis.overusedBuzzwords.join(", ")}`);
      }
    }

    if (result.hireProbability) {
      heading("Hire probability");
      body(`Product company: ${result.hireProbability.productCompany}%`);
      body(`Service company: ${result.hireProbability.serviceCompany}%`);
      body(`Startup: ${result.hireProbability.startup}%`);
      body(`ATS pass: ${result.hireProbability.atsPassProbability}%`);
      body(`Interview probability: ${result.hireProbability.interviewProbability}%`);
      body(`Market competitiveness: ${result.hireProbability.marketCompetitiveness}`);
    }

    if (result.sectionReviews?.length) {
      heading("Section-by-section");
      result.sectionReviews.forEach((sr) => {
        heading(`${sr.section} (${sr.present ? sr.score + "/100" : "MISSING"})`, 12);
        body(sr.recruiterView);
        if (sr.issues?.length) {
          body("Issues:");
          bullets(sr.issues);
        }
        if (sr.missing?.length) body(`Missing: ${sr.missing.join(", ")}`);
        if (sr.improvements?.length) {
          body("Improvements:");
          bullets(sr.improvements);
        }
      });
    }

    // ─── legacy fallbacks (older analyses) ──────────────────────────────────
    if (!result.schemaVersion) {
      if (result.strengths?.length) {
        heading("Strengths");
        bullets(result.strengths);
      }
      if (result.weaknesses?.length) {
        heading("Weaknesses");
        bullets(result.weaknesses);
      }
      if (result.missingSkills?.length) {
        heading("Missing skills");
        body(result.missingSkills.join(", "));
      }
      if (result.keywordSuggestions?.length) {
        heading("Keyword suggestions");
        body(result.keywordSuggestions.join(", "));
      }
    }

    doc.save(`${resumeTitle.replace(/[^a-z0-9]+/gi, "-")}-analysis.pdf`);
  }

  return (
    <Button onClick={exportPdf} variant="outline" size="sm" className="gap-1.5">
      <Download className="h-4 w-4" /> Export PDF
    </Button>
  );
}
