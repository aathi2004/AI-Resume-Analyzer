"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkles, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { UpgradeModal } from "@/components/dashboard/upgrade-modal";
import { analyzeResume } from "@/actions/analyze";
import { TARGET_ROLES, type TargetRole } from "@/lib/constants";

interface AnalyzeButtonProps {
  resumeId: string;
  defaultRole?: TargetRole;
}

export function AnalyzeButton({ resumeId, defaultRole = "General" }: AnalyzeButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>();
  const [role, setRole] = useState<TargetRole>(defaultRole);
  const [open, setOpen] = useState(false);

  function run() {
    startTransition(async () => {
      const res = await analyzeResume({
        resumeId,
        targetRole: role === "General" ? undefined : role,
      });
      if (res.ok) {
        toast.success("Analysis complete");
        setOpen(false);
        router.refresh();
      } else if (res.upgradeRequired) {
        setUpgradeReason(res.error);
        setShowUpgrade(true);
      } else {
        toast.error(res.error ?? "Analysis failed");
      }
    });
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button className="gap-2" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {pending ? "Analyzing…" : "Run new analysis"}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 space-y-4">
          <div>
            <p className="text-sm font-medium">Target role</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Scoring weights and keyword expectations adjust to the role.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role-select" className="text-xs">
              Score this resume for
            </Label>
            <Select value={role} onValueChange={(v) => setRole(v as TargetRole)}>
              <SelectTrigger id="role-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TARGET_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={run} disabled={pending} className="w-full gap-2">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {pending ? "Analyzing…" : "Analyze"}
          </Button>
        </PopoverContent>
      </Popover>
      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} reason={upgradeReason} />
    </>
  );
}
