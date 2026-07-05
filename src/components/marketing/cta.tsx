import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CTA() {
  return (
    <section className="py-20 border-t">
      <div className="mx-auto max-w-4xl px-6">
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 grid-bg pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Ready to stop getting auto-rejected?
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Three free analyses. No card required. Be job-ready in under five minutes.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/dashboard">Get started for free</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
