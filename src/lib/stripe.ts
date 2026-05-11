import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "missing", {
  // Pin a recent API version. Update intentionally with each Stripe release.
  apiVersion: "2026-04-22.dahlia",
  typescript: true,
  appInfo: { name: "Resumly", version: "1.0.0" },
});
