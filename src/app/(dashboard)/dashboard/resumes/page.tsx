import Link from "next/link";
import { Sparkles } from "lucide-react";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ResumeCard } from "@/components/dashboard/resume-card";
import { EmptyState } from "@/components/dashboard/empty-state";

export const metadata = { title: "My resumes" };

export default async function ResumesPage() {
  const user = await requireUser();
  const resumes = await db.resume.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { analyses: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My resumes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            All resumes you have uploaded. Open one to run new analyses.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/dashboard/upload">
            <Sparkles className="h-4 w-4" /> Upload new
          </Link>
        </Button>
      </div>

      {resumes.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          description="Upload your first PDF resume to get started."
          cta={{ href: "/dashboard/upload", label: "Upload resume" }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((r) => (
            <ResumeCard key={r.id} resume={r} />
          ))}
        </div>
      )}
    </div>
  );
}
