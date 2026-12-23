import { NextResponse } from "next/server";
import { decodeJwt } from "jose";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Opens the order from the "track my order" link sent by e-mail.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const { orderId } = decodeJwt(token);

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("status, shipping_address")
    .eq("id", orderId)
    .single();
  return NextResponse.json(order);
}
