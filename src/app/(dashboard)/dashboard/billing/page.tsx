import Link from "next/link";
import { Crown, ExternalLink } from "lucide-react";
import { format } from "date-fns";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckoutButton } from "@/components/dashboard/checkout-button";
import { PortalButton } from "@/components/dashboard/portal-button";
import { PRICING, PLAN_LIMITS } from "@/lib/constants";

export const metadata = { title: "Billing" };

export default async function BillingPage() {
  const user = await requireUser();
  const sub = await db.subscription.findUnique({ where: { userId: user.id } });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Billing & subscription</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your plan and payment method.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              {user.plan === "PRO" && <Crown className="h-4 w-4 text-primary" />}
              Current plan
            </CardTitle>
          </div>
          <Badge variant={user.plan === "PRO" ? "default" : "outline"}>{user.plan}</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Analyses this period</p>
              <p className="font-medium">
                {user.monthlyUsage} / {PLAN_LIMITS[user.plan].analysesPerMonth}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Resume slots</p>
              <p className="font-medium">{PLAN_LIMITS[user.plan].resumeUploads}</p>
            </div>
            {sub?.currentPeriodEnd && (
              <div>
                <p className="text-muted-foreground">Renews</p>
                <p className="font-medium">{format(sub.currentPeriodEnd, "PPP")}</p>
              </div>
            )}
            {sub?.status && (
              <div>
                <p className="text-muted-foreground">Status</p>
                <p className="font-medium capitalize">{sub.status.toLowerCase().replace("_", " ")}</p>
              </div>
            )}
          </div>

          {user.plan === "FREE" ? (
            <CheckoutButton priceId={PRICING.monthly.priceId}>
              Upgrade to Pro — ${PRICING.monthly.amount}/mo
            </CheckoutButton>
          ) : (
            <PortalButton>Manage subscription</PortalButton>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What you get on Pro</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li>• 200 AI analyses per month</li>
            <li>• Unlimited cover letters</li>
            <li>• JD matching, version compare, recruiter simulation</li>
            <li>• PDF export of every analysis</li>
            <li>• Priority API queue</li>
          </ul>
          <Button asChild variant="link" className="px-0 mt-3">
            <Link href="/#pricing">
              See full pricing <ExternalLink className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
