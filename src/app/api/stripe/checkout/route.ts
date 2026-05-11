import { NextResponse } from "next/server";
import { z } from "zod";

import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth";

const bodySchema = z.object({ priceId: z.string().min(1) });

export async function POST(req: Request) {
  const user = await getOrCreateUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  // Reuse an existing Stripe customer if we already provisioned one,
  // otherwise let Checkout create one and we'll persist it via webhook.
  const sub = await db.subscription.findUnique({ where: { userId: user.id } });

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: sub?.stripeCustomerId,
    customer_email: sub?.stripeCustomerId ? undefined : user.email,
    line_items: [{ price: parsed.data.priceId, quantity: 1 }],
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    success_url: `${baseUrl}/dashboard/billing?status=success`,
    cancel_url: `${baseUrl}/dashboard/billing?status=cancelled`,
    metadata: { userId: user.id },
    subscription_data: { metadata: { userId: user.id } },
  });

  return NextResponse.json({ url: session.url });
}
