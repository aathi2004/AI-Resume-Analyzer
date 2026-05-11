import { redirect } from "next/navigation";

import { getOrCreateUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLAN_LIMITS } from "@/lib/constants";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");

  // Reset usage if window expired (rolling 30-day window).
  // Lint rule "no impure call" doesn't apply in async server components;
  // we still need wall-clock time to decide whether to reset.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  let used = user.monthlyUsage;
  if (now - user.usageResetAt.getTime() > 30 * 24 * 60 * 60 * 1000) {
    await db.user.update({
      where: { id: user.id },
      data: { monthlyUsage: 0, usageResetAt: new Date(now) },
    });
    used = 0;
  }

  const limit = PLAN_LIMITS[user.plan].analysesPerMonth;
  const usage = { used, limit, resetAt: user.usageResetAt };

  return (
    <div className="grid min-h-svh md:grid-cols-[240px_1fr]">
      <Sidebar className="hidden md:flex" />
      <div className="flex flex-col min-w-0">
        <Topbar usage={usage} plan={user.plan} />
        <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
