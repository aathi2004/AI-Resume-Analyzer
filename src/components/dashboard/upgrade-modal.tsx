"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Crown, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PRICING } from "@/lib/constants";

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason?: string;
}

export function UpgradeModal({ open, onOpenChange, reason }: UpgradeModalProps) {
  const [loading, setLoading] = useState(false);

  async function startCheckout() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId: PRICING.monthly.priceId }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Failed to start checkout");
      window.location.href = data.url;
    } catch (err) {
      toast.error("Couldn't start checkout", {
        description: err instanceof Error ? err.message : String(err),
      });
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Crown className="h-5 w-5" />
          </div>
          <DialogTitle className="mt-3">Upgrade to Pro</DialogTitle>
          <DialogDescription>
            {reason ?? "You've hit your free plan limit. Upgrade to keep analyzing."}
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2"><Sparkles className="h-4 w-4 text-primary mt-0.5" /> 200 analyses per month</li>
          <li className="flex gap-2"><Sparkles className="h-4 w-4 text-primary mt-0.5" /> JD matching, cover letters & version compare</li>
          <li className="flex gap-2"><Sparkles className="h-4 w-4 text-primary mt-0.5" /> PDF export of every analysis</li>
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Maybe later</Button>
          <Button onClick={startCheckout} disabled={loading} className="gap-1.5">
            <Crown className="h-4 w-4" /> {loading ? "Redirecting…" : `Upgrade — $${PRICING.monthly.amount}/mo`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
