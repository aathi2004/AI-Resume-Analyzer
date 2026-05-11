"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Loader2, PenLine } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateCoverLetter } from "@/actions/cover-letter";
import { UpgradeModal } from "@/components/dashboard/upgrade-modal";
import type { Resume } from "@prisma/client";

const TONES = ["professional", "warm", "confident", "concise"] as const;

export function CoverLetterForm({ resumes }: { resumes: Pick<Resume, "id" | "title">[] }) {
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jd, setJd] = useState("");
  const [tone, setTone] = useState<(typeof TONES)[number]>("professional");
  const [letter, setLetter] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [showUpgrade, setShowUpgrade] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!resumeId || !company || !role || jd.length < 40) {
      toast.error("Fill in company, role, and a real job description.");
      return;
    }
    startTransition(async () => {
      const res = await generateCoverLetter({ resumeId, company, role, jobDescription: jd, tone });
      if (res.ok) {
        setLetter(res.data!.coverLetter);
        toast.success("Cover letter ready");
      } else if (res.upgradeRequired) {
        setShowUpgrade(true);
      } else {
        toast.error(res.error ?? "Generation failed");
      }
    });
  }

  function copy() {
    if (!letter) return;
    navigator.clipboard.writeText(letter);
    toast.success("Copied to clipboard");
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PenLine className="h-4 w-4 text-primary" /> Generate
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
                <Label>Tone</Label>
                <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TONES.map((t) => (
                      <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="company">Company</Label>
                <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role">Role</Label>
                <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Senior Backend Engineer" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd">Job description</Label>
              <Textarea
                id="jd"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description…"
                className="min-h-[180px]"
              />
            </div>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
              {pending ? "Writing…" : "Generate cover letter"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {letter && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Your cover letter</CardTitle>
            <Button onClick={copy} size="sm" variant="outline" className="gap-1.5">
              <Copy className="h-3.5 w-3.5" /> Copy
            </Button>
          </CardHeader>
          <CardContent>
            <article className="whitespace-pre-wrap text-sm leading-relaxed">
              {letter}
            </article>
          </CardContent>
        </Card>
      )}

      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} reason="You've used up this month's analyses." />
    </>
  );
}
