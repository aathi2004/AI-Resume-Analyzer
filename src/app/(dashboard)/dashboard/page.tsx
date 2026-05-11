import Link from "next/link";
import { ArrowUpRight, FileText, TrendingUp, Sparkles } from "lucide-react";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ResumeCard } from "@/components/dashboard/resume-card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

export const metadata = { title: "Dashboard" };

export default async function DashboardHome() {
  const user = await requireUser();

  const [resumes, latestAnalyses, totals] = await Promise.all([
    db.resume.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { _count: { select: { analyses: true } } },
    }),
    db.analysis.findMany({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { resume: { select: { title: true } } },
    }),
    db.analysis.aggregate({
      where: { userId: user.id, status: "COMPLETED", atsScore: { not: null } },
      _avg: { atsScore: true },
      _count: true,
    }),
  ]);

  const avgAts = Math.round(totals._avg.atsScore ?? 0);
  const stats = [
    { label: "Average ATS score", value: avgAts ? `${avgAts}/100` : "—", icon: TrendingUp },
    { label: "Resumes uploaded", value: resumes.length, icon: FileText },
    { label: "Total analyses", value: totals._count, icon: Sparkles },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">
            Welcome back{user.name ? `, ${user.name.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your resume intelligence at a glance.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/dashboard/upload">
            <Sparkles className="h-4 w-4" /> Upload a new resume
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <s.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-3 text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent resumes</h2>
          <Button asChild size="sm" variant="ghost" className="gap-1.5">
            <Link href="/dashboard/resumes">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        {resumes.length === 0 ? (
          <EmptyState
            title="No resumes yet"
            description="Upload your first PDF to get an AI-powered ATS analysis in under a minute."
            cta={{ href: "/dashboard/upload", label: "Upload your first resume" }}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {resumes.map((r) => (
              <ResumeCard key={r.id} resume={r} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold mb-4">Recent analyses</h2>
        {latestAnalyses.length === 0 ? (
          <EmptyState
            title="No analyses yet"
            description="Run your first analysis to see ATS scores, keyword gaps, and section feedback."
          />
        ) : (
          <Card>
            <CardContent className="p-0 divide-y">
              {latestAnalyses.map((a) => (
                <Link
                  key={a.id}
                  href={`/dashboard/resumes/${a.resumeId}`}
                  className="flex items-center justify-between gap-3 p-4 hover:bg-accent/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{a.resume.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {a.type.replace("_", " ").toLowerCase()} ·{" "}
                      {formatDistanceToNow(a.createdAt, { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.atsScore != null && <Badge variant="default">ATS {a.atsScore}</Badge>}
                    {a.matchScore != null && <Badge variant="success">Match {a.matchScore}</Badge>}
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
