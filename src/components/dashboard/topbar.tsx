"use client";

import { UserButton } from "@clerk/nextjs";
import * as Icons from "@/components/dashboard/_icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "@/components/dashboard/sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { UsageMeter } from "@/components/dashboard/usage-meter";
import type { UsageInfo } from "@/types";

interface TopbarProps {
  usage: UsageInfo;
  plan: "FREE" | "PRO";
}

export function Topbar({ usage, plan }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 backdrop-blur px-4 md:px-6">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
            <Icons.Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-60">
          <Sidebar className="w-full border-r-0" />
        </SheetContent>
      </Sheet>
      <div className="ml-auto flex items-center gap-3">
        <UsageMeter used={usage.used} limit={usage.limit} plan={plan} />
        <ModeToggle />
        <UserButton appearance={{ elements: { avatarBox: "h-8 w-8" } }} />
      </div>
    </header>
  );
}
