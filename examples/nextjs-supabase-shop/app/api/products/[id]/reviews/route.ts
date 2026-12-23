import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Public list of reviews, with the author's name and photo.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: reviews } = await supabaseAdmin
    .from("reviews")
    .select("id, body_html, author:profiles(*)")
    .eq("product_id", id);
  return NextResponse.json(reviews ?? []);
}
