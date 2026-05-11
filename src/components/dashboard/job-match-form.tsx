"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Target } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { matchJobDescription } from "@/actions/job-match";
import { UpgradeModal } from "@/components/dashboard/upgrade-modal";
import { JdMatchResultView } from "@/components/dashboard/jd-match-result";
import type { JdMatchResult } from "@/types/analysis";
import type { Analysis, Resume } from "@prisma/client";

interface JobMatchFormProps {
  resumes: Pick<Resume, "id" | "title">[];
  recent: (Pick<Analysis, "id" | "matchScore" | "createdAt"> & { resume: { title: string } })[];
}

export function JobMatchForm({ resumes, recent }: JobMatchFormProps) {
  const router = useRouter();
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [targetRole, setTargetRole] = useState("");
  const [jd, setJd] = useState("");
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<JdMatchResult | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!resumeId || jd.trim().length < 40) {
      toast.error("Please pick a resume and paste a longer job description.");
      return;
    }
    setResult(null);
    startTransition(async () => {
      const res = await matchJobDescription({
        resumeId,
        jobDescription: jd,
        targetRole: targetRole || undefined,
      });
      if (res.ok && res.data) {
        setResult(res.data.result);
        toast.success(`Match score: ${res.data.matchScore} / 100`);
        router.refresh();
      } else if (res.upgradeRequired) {
        setUpgradeReason(res.error);
        setShowUpgrade(true);
      } else {
        toast.error(res.error ?? "Match failed");
      }
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Score this resume against a JD
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Resume</Label>
                <Select value={resumeId} onValueChange={setResumeId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role">Target role (optional)</Label>
                <Input
                  id="role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd">Job description</Label>
              <Textarea
                id="jd"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description here…"
                className="min-h-[220px]"
              />
              <p className="text-xs text-muted-foreground">{jd.length} characters</p>
            </div>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
              {pending ? "Matching…" : "Run match"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && <JdMatchResultView result={result} />}

      {recent.length > 0 && !result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent matches</CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y">
            {recent.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-4 text-sm">
                <span className="truncate">{r.resume.title}</span>
                <Badge
                  variant={
                    r.matchScore && r.matchScore >= 75
                      ? "success"
                      : r.matchScore && r.matchScore >= 50
                        ? "default"
                        : "warning"
                  }
                >
                  Match {r.matchScore ?? "—"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} reason={upgradeReason} />
    </>
  );
}
