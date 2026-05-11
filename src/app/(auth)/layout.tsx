import Link from "next/link";
import { Sparkles } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-primary/15 via-background to-background border-r relative overflow-hidden">
        <div className="absolute inset-0 grid-bg pointer-events-none" />
        <Link href="/" className="relative z-10 flex items-center gap-2 font-semibold">
          <Sparkles className="h-5 w-5 text-primary" />
          {APP_NAME}
        </Link>
        <div className="relative z-10 space-y-3 max-w-md">
          <h2 className="text-3xl font-bold leading-tight">
            Land more interviews with AI that reads your resume like a recruiter.
          </h2>
          <p className="text-muted-foreground">
            ATS scoring, keyword optimization, and a tailored cover letter for
            every application — in seconds.
          </p>
        </div>
        <p className="relative z-10 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>
      <div className="flex items-center justify-center p-6">
        {children}
      </div>
    </div>
  );
}
