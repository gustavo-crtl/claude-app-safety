import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Called by the scheduler once a day. Without CRON_SECRET configured, nobody gets in.
function fromScheduler(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  if (!fromScheduler(request)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await supabaseAdmin.from("orders").update({ status: "expired" }).eq("status", "pending").lt("created_at", yesterday);
  return NextResponse.json({ ok: true });
}
