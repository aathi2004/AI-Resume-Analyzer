import Link from "next/link";
import { Sparkles } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t py-10 mt-10">
      <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="font-medium">{APP_NAME}</span>
          <span className="text-muted-foreground">
            · © {new Date().getFullYear()}. All rights reserved.
          </span>
        </div>
        <nav className="flex gap-6 text-sm text-muted-foreground">
          <Link href="#features" className="hover:text-foreground">Features</Link>
          <Link href="#pricing" className="hover:text-foreground">Pricing</Link>
          <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
