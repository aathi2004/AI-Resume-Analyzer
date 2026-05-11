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
}

/** Throws if there is no signed-in user. Use in server actions / route handlers. */
export async function requireUser() {
  const user = await getOrCreateUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}
