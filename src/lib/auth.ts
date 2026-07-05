import { auth, currentUser } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { step, stepError } from "@/lib/logger";
import type { User } from "@prisma/client";

/**
 * Resolve (and lazily create) the local User row for the current Clerk session.
 * Returns null when the request is unauthenticated.
 *
 * Atomic via `upsert` keyed on the unique `clerkId`, so concurrent calls (e.g.
 * webhook + dashboard load) cannot collide.
 */
export async function getOrCreateUser(): Promise<User | null> {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      step("auth.no-session");
      return null;
    }

    const existing = await db.user.findUnique({ where: { clerkId } });
    if (existing) {
      step("auth.fast-path", { userId: existing.id });
      return existing;
    }

    step("auth.slow-path", { clerkId });
    const cu = await currentUser();
    if (!cu) {
      step("auth.no-clerk-user");
      return null;
    }

    const email = cu.emailAddresses[0]?.emailAddress;
    if (!email) {
      step("auth.no-email");
      return null;
    }

    const name =
      [cu.firstName, cu.lastName].filter(Boolean).join(" ") || cu.username || null;

    try {
      const user = await db.user.upsert({
        where: { clerkId },
        update: { email, name, imageUrl: cu.imageUrl },
        create: { clerkId, email, name, imageUrl: cu.imageUrl },
      });
      step("auth.upserted", { userId: user.id });
      return user;
    } catch (err) {
      // Handle unique constraint retry path
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const refetched = await db.user.findUnique({ where: { clerkId } });
        if (refetched) {
          step("auth.recovered-from-p2002", { userId: refetched.id });
          return refetched;
        }
      }
      stepError("auth.upsert.fail", err);
      throw err;
    }
  } catch (err: any) {
    // If this is a DB connectivity/network error, log and return null so pages can render without DB.
    const msg = (err && err.message) || "";
    const lowered = msg.toLowerCase();
    if (
      lowered.includes("could not connect") ||
      lowered.includes("getaddrinfo") ||
      lowered.includes("econnrefused") ||
      lowered.includes("connection refused") ||
      lowered.includes("timeout") ||
      lowered.includes("cannot reach")
    ) {
      stepError("auth.db-unavailable", { message: msg });
      // Returning null treats the user as unauthenticated and avoids global error page.
      return null;
    }

    // Unknown error — rethrow so callers can handle as before.
    throw err;
  }
}

/** Throws if there is no signed-in user. Use in server actions / route handlers. */
export async function requireUser() {
  const user = await getOrCreateUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}
