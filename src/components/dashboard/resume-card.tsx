"use client";

import Link from "next/link";
import { FileText, ExternalLink } from "lucide-react";
import type { Resume } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface ResumeCardProps {
  resume: Resume & { _count?: { analyses: number } };
}

export function ResumeCard({ resume }: ResumeCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 shrink-0 rounded-md bg-primary/10 text-primary inline-flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <Link
                href={`/dashboard/resumes/${resume.id}`}
                className="font-medium hover:underline line-clamp-1"
              >
                {resume.title}
              </Link>
              <p className="text-xs text-muted-foreground mt-0.5">
                {formatBytes(resume.fileSize)} ·{" "}
                {formatDistanceToNow(resume.createdAt, { addSuffix: true })}
              </p>
            </div>
          </div>
          {resume._count?.analyses ? (
            <Badge variant="secondary">{resume._count.analyses} analyses</Badge>
          ) : (
            <Badge variant="outline">New</Badge>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <Button asChild size="sm" className="flex-1">
            <Link href={`/dashboard/resumes/${resume.id}`}>Open</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
