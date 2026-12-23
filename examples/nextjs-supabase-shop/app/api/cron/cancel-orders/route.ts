import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Runs every night: cancels the orders that were not paid.
export async function GET() {
  await supabaseAdmin.from("orders").update({ status: "canceled" }).eq("status", "pending");
  return NextResponse.json({ ok: true });
}
