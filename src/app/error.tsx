"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className="min-h-svh flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          {(() => {
            const msg = error.message || "An unexpected error occurred. Please try again.";
            const lowered = msg.toLowerCase();

            // Detect common DB/network problems and show a friendly, non-sensitive message.
            if (
              lowered.includes("can't reach database server") ||
              lowered.includes("could not connect") ||
              lowered.includes("getaddrinfo") ||
              lowered.includes("ecountrefused") ||
              lowered.includes("econnrefused") ||
              lowered.includes("connection refused")
            ) {
              return (
                "Cannot connect to the database. Check your DATABASE_URL, network, and that your Postgres instance is running."
              );
            }

            return msg;
          })()}
        </p>
        <Button onClick={reset} className="gap-2">
          <RefreshCw className="h-4 w-4" /> Try again
        </Button>
      </div>
    </div>
  );
}
