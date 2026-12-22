import { createClient } from "@supabase/supabase-js";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import Stripe from "stripe";

// Imported only by the endpoints in src/pages/api.
export const db = createClient(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_SERVICE_ROLE_KEY);
export const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);

const redis = new Redis({ url: import.meta.env.UPSTASH_REDIS_REST_URL, token: import.meta.env.UPSTASH_REDIS_REST_TOKEN });

// 10 requests per IP per hour on each public endpoint.
export const limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, "1 h") });
