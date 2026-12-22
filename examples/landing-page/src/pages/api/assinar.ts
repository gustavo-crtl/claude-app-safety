import type { APIRoute } from "astro";
import { limiter, stripe } from "../../lib/server";

export const POST: APIRoute = async ({ clientAddress }) => {
  const { success } = await limiter.limit(`subscribe:${clientAddress}`);
  if (!success) return Response.json({ error: "Muitas tentativas" }, { status: 429 });

  // The price is fixed on the server; the browser sends nothing.
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: import.meta.env.STRIPE_PRICE_ID, quantity: 1 }],
    success_url: new URL("/obrigado", import.meta.env.SITE).href,
    cancel_url: new URL("/", import.meta.env.SITE).href,
  });
  return Response.json({ url: session.url });
};
