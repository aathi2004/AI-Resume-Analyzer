"use client";

import Link from "next/link";
import { Crown } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

interface UsageMeterProps {
  used: number;
  limit: number;
  plan: "FREE" | "PRO";
}

export function UsageMeter({ used, limit, plan }: UsageMeterProps) {
  const pct = Math.min(100, Math.round((used / Math.max(limit, 1)) * 100));
  const near = pct >= 80;

  return (
    <div className="hidden md:flex items-center gap-3">
      <div className="text-right text-xs">
        <p className="text-muted-foreground">{plan === "PRO" ? "Pro plan" : "Free plan"}</p>
        <p className="font-medium">
          {used} / {limit} analyses
        </p>
      </div>
      <div className="w-32">
        <Progress
          value={pct}
          indicatorClassName={near ? "bg-[color:var(--warning)]" : undefined}
        />
      </div>
      {plan === "FREE" && (
        <Button asChild size="sm" variant="default" className="gap-1.5">
          <Link href="/dashboard/billing">
            <Crown className="h-3.5 w-3.5" /> Upgrade
          </Link>
        </Button>
      )}
    </div>
  );
}
