import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { JobMatchForm } from "@/components/dashboard/job-match-form";
import { EmptyState } from "@/components/dashboard/empty-state";

export const metadata = { title: "Job description match" };

export default async function JobMatchPage() {
  const user = await requireUser();
  const resumes = await db.resume.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  const recent = await db.analysis.findMany({
    where: { userId: user.id, type: "JD_MATCH", status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { resume: { select: { title: true } } },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Job description match</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Paste a job description and we&apos;ll score the match against your resume,
          surface missing keywords, and suggest tailoring edits.
        </p>
      </div>

      {resumes.length === 0 ? (
        <EmptyState
          title="Upload a resume first"
          description="You need at least one resume to run a JD match."
          cta={{ href: "/dashboard/upload", label: "Upload resume" }}
        />
      ) : (
        <JobMatchForm resumes={resumes} recent={recent} />
      )}
    </div>
  );
}
