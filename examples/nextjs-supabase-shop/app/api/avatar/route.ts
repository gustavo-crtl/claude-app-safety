import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Saves the customer's profile photo.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file") as File;
  const path = `${user.id}/${file.name}`;
  await supabaseAdmin.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
  return NextResponse.json({ path });
}
