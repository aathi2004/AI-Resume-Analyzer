import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CoverLetterForm } from "@/components/dashboard/cover-letter-form";
import { EmptyState } from "@/components/dashboard/empty-state";

export const metadata = { title: "Cover letter" };

export default async function CoverLetterPage() {
  const user = await requireUser();
  const resumes = await db.resume.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">AI cover letter</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tailored to the company, role, and your actual resume — not a template.
        </p>
      </div>
      {resumes.length === 0 ? (
        <EmptyState
          title="Upload a resume first"
          description="Cover letters are grounded in a resume's achievements."
          cta={{ href: "/dashboard/upload", label: "Upload resume" }}
        />
      ) : (
        <CoverLetterForm resumes={resumes} />
      )}
    </div>
  );
}
