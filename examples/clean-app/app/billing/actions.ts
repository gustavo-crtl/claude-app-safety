"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

// Cancels the signed-in user's own subscription; the id comes from the database.
export async function cancelSubscription() {
  const context = await requireUser();
  if (!context) return;

  const { data: subscription } = await context.supabase
    .from("subscriptions")
    .select("stripe_subscription_id")
    .eq("user_id", context.user.id)
    .single();
  if (!subscription) return;

  await stripe.subscriptions.update(subscription.stripe_subscription_id, { cancel_at_period_end: true });
  revalidatePath("/billing");
}
