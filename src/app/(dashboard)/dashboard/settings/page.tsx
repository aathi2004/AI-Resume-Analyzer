import { format } from "date-fns";
import { UserProfile } from "@clerk/nextjs";

import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Account preferences, security, and connected accounts.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account overview</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-1">
          <p><span className="text-muted-foreground">Email:</span> {user.email}</p>
          <p><span className="text-muted-foreground">Joined:</span> {format(user.createdAt, "PPP")}</p>
          <p><span className="text-muted-foreground">Plan:</span> {user.plan}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile, security & sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <UserProfile
            routing="hash"
            appearance={{
              elements: { rootBox: "w-full", card: "shadow-none border-none w-full" },
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
