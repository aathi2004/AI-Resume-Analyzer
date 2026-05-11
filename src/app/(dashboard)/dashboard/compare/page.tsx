import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CompareForm } from "@/components/dashboard/compare-form";
import { EmptyState } from "@/components/dashboard/empty-state";

export const metadata = { title: "Compare versions" };

export default async function ComparePage() {
  const user = await requireUser();
  const resumes = await db.resume.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, createdAt: true },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Compare resume versions</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Diff two of your resumes — see what got better, what regressed, and what is still missing.
        </p>
      </div>
      {resumes.length < 2 ? (
        <EmptyState
          title="Upload at least two resumes"
          description="You need two versions to compare. Upload a revised resume to start the diff."
          cta={{ href: "/dashboard/upload", label: "Upload another resume" }}
        />
      ) : (
        <CompareForm resumes={resumes} />
      )}
    </div>
  );
}
