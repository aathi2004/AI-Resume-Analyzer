"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GitCompare, Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { compareResumes } from "@/actions/compare";
import { UpgradeModal } from "@/components/dashboard/upgrade-modal";
import { CompareResultView } from "@/components/dashboard/compare-result";
import type { CompareResult } from "@/types/analysis";
import type { Resume } from "@prisma/client";

export function CompareForm({
  resumes,
}: {
  resumes: Pick<Resume, "id" | "title" | "createdAt">[];
}) {
  const router = useRouter();
  const [base, setBase] = useState(resumes[1]?.id ?? "");
  const [next, setNext] = useState(resumes[0]?.id ?? "");
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<CompareResult | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!base || !next || base === next) {
      toast.error("Pick two different resumes.");
      return;
    }
    setResult(null);
    startTransition(async () => {
      const res = await compareResumes({ baseResumeId: base, newResumeId: next });
      if (res.ok && res.data) {
        setResult(res.data.result);
        toast.success("Comparison ready");
        router.refresh();
      } else if (res.upgradeRequired) {
        setUpgradeReason(res.error);
        setShowUpgrade(true);
      } else {
        toast.error(res.error ?? "Comparison failed");
      }
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-primary" /> Pick two versions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Base (older)</Label>
                <Select value={base} onValueChange={setBase}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>New (revised)</Label>
                <Select value={next} onValueChange={setNext}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompare className="h-4 w-4" />}
              {pending ? "Comparing…" : "Run comparison"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && <CompareResultView result={result} />}

      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} reason={upgradeReason} />
    </>
  );
}
