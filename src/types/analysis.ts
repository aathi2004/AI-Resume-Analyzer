// Canonical shapes for AI analysis JSON output.
//
// ATS analysis is split into seven weighted categories, a section-by-section
// review, a rejection-risk report, keyword intelligence, and hire-probability
// estimates. The renderer uses optional chaining so older analyses (without
// the new fields) still render the parts they have.

// ─────────────────────────────────────────────────────────────────────────────
//  Score breakdown (weighted)
// ─────────────────────────────────────────────────────────────────────────────

export interface CategoryScore {
  score: number; // 0-100, raw category score from the LLM
  notes: string; // 1-2 sentence evidence-based explanation
}

export interface ScoreBreakdown {
  structureFormatting: CategoryScore; // weight 15
  experienceQuality: CategoryScore; // weight 25
  projectQuality: CategoryScore; // weight 20
  skillsRelevance: CategoryScore; // weight 15
  keywordMatch: CategoryScore; // weight 10
  impactMetrics: CategoryScore; // weight 10
  grammarClarity: CategoryScore; // weight 5
}

// Stable weights, exported so client + server agree on the deterministic
// weighted-sum math. Total = 100.
export const SCORE_WEIGHTS = {
  structureFormatting: 15,
  experienceQuality: 25,
  projectQuality: 20,
  skillsRelevance: 15,
  keywordMatch: 10,
  impactMetrics: 10,
  grammarClarity: 5,
} as const satisfies Record<keyof ScoreBreakdown, number>;

export const SCORE_CATEGORY_LABELS: Record<keyof ScoreBreakdown, string> = {
  structureFormatting: "Structure & Formatting",
  experienceQuality: "Experience Quality",
  projectQuality: "Project Quality",
  skillsRelevance: "Skills Relevance",
  keywordMatch: "Keyword Match",
  impactMetrics: "Impact Metrics",
  grammarClarity: "Grammar & Clarity",
};

// ─────────────────────────────────────────────────────────────────────────────
//  Section-by-section review
// ─────────────────────────────────────────────────────────────────────────────

export const REVIEW_SECTIONS = [
  "Summary",
  "Skills",
  "Experience",
  "Projects",
  "Education",
  "Certifications",
  "Achievements",
] as const;

export type ReviewSection = (typeof REVIEW_SECTIONS)[number];

export type IssueSeverity = "critical" | "major" | "minor";

export interface SectionReview {
  section: ReviewSection;
  present: boolean; // false ⇒ section is entirely missing
  score: number; // 0-100
  severity: IssueSeverity; // worst-case severity for this section
  issues: string[];
  missing: string[];
  improvements: string[];
  recruiterView: string;
  atsParsingRisks: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
//  Rejection risk (recruiter mode)
// ─────────────────────────────────────────────────────────────────────────────

export interface RejectionRisk {
  topReasons: string[]; // up to 5
  confidence: "Low" | "Medium" | "High"; // confidence the resume gets rejected
  riskFactors: string[];
  missingTechnologies: string[];
  competitivePositioning: string; // vs. typical candidates for this role
}

// ─────────────────────────────────────────────────────────────────────────────
//  Keyword intelligence
// ─────────────────────────────────────────────────────────────────────────────

export interface KeywordAnalysis {
  matched: string[];
  missing: string[]; // high-value keywords absent
  overusedBuzzwords: string[]; // "passionate", "team player", etc.
  fillerTerms: string[]; // low-signal filler
  densityScore: number; // 0-100
  relevanceScore: number; // 0-100
  roleAlignmentScore: number; // 0-100
}

// ─────────────────────────────────────────────────────────────────────────────
//  Hire probability benchmarks
// ─────────────────────────────────────────────────────────────────────────────

export type MarketTier =
  | "Top 10%"
  | "Top 25%"
  | "Average"
  | "Below Average"
  | "Bottom 25%";

export interface HireProbability {
  productCompany: number; // 0-100
  serviceCompany: number; // 0-100
  startup: number; // 0-100
  interviewProbability: number; // 0-100
  atsPassProbability: number; // 0-100
  marketCompetitiveness: MarketTier;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Top-level analysis result
// ─────────────────────────────────────────────────────────────────────────────

export interface AtsAnalysisResult {
  /** Schema version. v2 = strict scoring engine. v1 results (older analyses) lack the new fields and the renderer falls back gracefully. */
  schemaVersion?: 2;

  /** Computed deterministically server-side from scoreBreakdown × SCORE_WEIGHTS. */
  atsScore: number;

  /** Target role the resume was scored against. */
  targetRole?: string;

  /** Short executive summary in recruiter voice. */
  summary: string;

  /** Top 5-8 concrete, prioritized improvements. */
  topImprovements: string[];

  scoreBreakdown: ScoreBreakdown;
  sectionReviews: SectionReview[];
  rejectionRisk: RejectionRisk;
  keywordAnalysis: KeywordAnalysis;
  hireProbability: HireProbability;

  /** For the radar chart on the dashboard. 5-7 entries. */
  skillsBreakdown: { category: string; score: number }[];

  /** Legacy compatibility (older renderers may still read these). */
  strengths?: string[];
  weaknesses?: string[];
  missingSkills?: string[];
  keywordSuggestions?: string[];
  improvements?: string[];
  roleFit?: { bestRoles: string[]; stretchRoles: string[] };
  sectionFeedback?: Record<string, string>;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Other analysis types (unchanged)
// ─────────────────────────────────────────────────────────────────────────────

export interface CoverLetterResult {
  coverLetter: string;
  openingHook: string;
  highlights: string[];
}

export interface JdMatchResult {
  matchScore: number;
  verdict: "Strong" | "Moderate" | "Weak";
  requiredSkills: { skill: string; present: boolean; evidence: string | null }[];
  niceToHaveSkills: { skill: string; present: boolean }[];
  missingKeywords: string[];
  matchedKeywords: string[];
  redFlags: string[];
  tailoringSuggestions: string[];
}

export interface CompareResult {
  improvedAreas: string[];
  regressedAreas: string[];
  remainingGaps: string[];
  verdict: string;
  recommendation: "ship-new" | "keep-base" | "merge-best-of-both";
}

// ─────────────────────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Deterministic weighted sum. Clamps each component to 0-100 first. */
export function computeWeightedAtsScore(breakdown: ScoreBreakdown): number {
  let sum = 0;
  for (const key of Object.keys(SCORE_WEIGHTS) as (keyof ScoreBreakdown)[]) {
    const raw = breakdown[key]?.score;
    const clamped = Math.max(0, Math.min(100, Number.isFinite(raw) ? Number(raw) : 0));
    sum += clamped * SCORE_WEIGHTS[key];
  }
  return Math.round(sum / 100);
}
