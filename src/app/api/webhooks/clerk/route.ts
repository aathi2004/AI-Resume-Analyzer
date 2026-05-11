// Mirror Clerk users into the local Postgres User table.
// Configure this endpoint in Clerk dashboard → Webhooks with the same
// CLERK_WEBHOOK_SIGNING_SECRET set in env. Subscribe to:
//   user.created, user.updated, user.deleted

import { headers } from "next/headers";
import { Webhook } from "svix";
import type { WebhookEvent } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!secret) {
    return new Response("Missing CLERK_WEBHOOK_SIGNING_SECRET", { status: 500 });
  }

  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Missing svix headers", { status: 400 });
  }

  const body = await req.text();

  let evt: WebhookEvent;
  try {
    evt = new Webhook(secret).verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("[clerk-webhook] verification failed", err);
    return new Response("Invalid signature", { status: 401 });
  }

  switch (evt.type) {
    case "user.created":
    case "user.updated": {
      const u = evt.data;
      const email = u.email_addresses?.[0]?.email_address;
      if (!email) break;
      await db.user.upsert({
        where: { clerkId: u.id },
        create: {
          clerkId: u.id,
          email,
          name: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || null,
          imageUrl: u.image_url,
        },
        update: {
          email,
          name: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || null,
          imageUrl: u.image_url,
        },
      });
      break;
    }
    case "user.deleted": {
      const id = evt.data.id;
      if (id) await db.user.deleteMany({ where: { clerkId: id } });
      break;
    }
    default:
      // Ignore other event types
      break;
  }

  return new Response("ok", { status: 200 });
}
