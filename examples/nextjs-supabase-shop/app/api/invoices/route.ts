import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { invoicePdf } from "@/lib/invoice";

// Creates the invoice PDF of the signed-in customer's latest order.
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, total_cents, shipping_address, customer_email")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const path = `${order.id}.pdf`;
  await supabaseAdmin.storage.from("invoices").upload(path, invoicePdf(order), { contentType: "application/pdf" });
  const { data } = supabaseAdmin.storage.from("invoices").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
