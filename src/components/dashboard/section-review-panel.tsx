"use client";

import { AlertOctagon, AlertTriangle, Info, XCircle, Eye } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SectionReview } from "@/types/analysis";

interface SectionReviewPanelProps {
  reviews: SectionReview[];
}

const SEVERITY = {
  critical: {
    color: "var(--destructive)",
    label: "Critical",
    icon: AlertOctagon,
    variant: "destructive" as const,
  },
  major: {
    color: "var(--warning)",
    label: "Major",
    icon: AlertTriangle,
    variant: "warning" as const,
  },
  minor: {
    color: "var(--muted-foreground)",
    label: "Minor",
    icon: Info,
    variant: "secondary" as const,
  },
};

function tierBadge(score: number, present: boolean) {
  if (!present) return { label: "Missing", variant: "destructive" as const };
  if (score >= 85) return { label: `${score} · Strong`, variant: "success" as const };
  if (score >= 65) return { label: `${score} · Decent`, variant: "default" as const };
  if (score >= 45) return { label: `${score} · Weak`, variant: "warning" as const };
  return { label: `${score} · Poor`, variant: "destructive" as const };
}

export function SectionReviewPanel({ reviews }: SectionReviewPanelProps) {
  if (!reviews || reviews.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Section-by-section review</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          {reviews.map((r, idx) => {
            const sev = SEVERITY[r.severity] ?? SEVERITY.minor;
            const SeverityIcon = sev.icon;
            const tier = tierBadge(r.score, r.present);
            return (
              <AccordionItem key={idx} value={`${r.section}-${idx}`}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex flex-1 items-center justify-between gap-3 pr-2">
                    <span className="flex items-center gap-2">
                      <SeverityIcon
                        className="h-4 w-4"
                        style={{ color: sev.color }}
                      />
                      <span className="font-medium">{r.section}</span>
                      {!r.present && (
                        <Badge variant="destructive" className="ml-1">
                          Missing
                        </Badge>
                      )}
                    </span>
                    <Badge variant={tier.variant}>{tier.label}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4">
                  <p className="text-sm italic text-muted-foreground flex items-start gap-2">
                    <Eye className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>{r.recruiterView}</span>
                  </p>

                  {r.issues?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1.5 uppercase tracking-wider text-muted-foreground">
                        Issues
                      </p>
                      <ul className="space-y-1.5 text-sm">
                        {r.issues.map((i, j) => (
                          <li key={j} className="flex gap-2">
                            <XCircle
                              className="h-3.5 w-3.5 mt-1 shrink-0"
                              style={{ color: sev.color }}
                            />
                            <span>{i}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {r.missing?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1.5 uppercase tracking-wider text-muted-foreground">
                        Missing
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {r.missing.map((m, j) => (
                          <Badge key={j} variant="warning">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {r.improvements?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1.5 uppercase tracking-wider text-muted-foreground">
                        How to fix
                      </p>
                      <ul className="space-y-1.5 text-sm">
                        {r.improvements.map((m, j) => (
                          <li key={j} className="flex gap-2">
                            <span className="text-primary mt-0.5">→</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {r.atsParsingRisks?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1.5 uppercase tracking-wider text-muted-foreground">
                        ATS parsing risks
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {r.atsParsingRisks.map((m, j) => (
                          <Badge key={j} variant="destructive">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
