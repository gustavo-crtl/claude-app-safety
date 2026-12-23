import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// The avatars bucket has the same limits, and its policies only accept the user's own folder.
export async function POST(request: Request) {
  const context = await requireUser();
  if (!context) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photo too large" }, { status: 413 });
  if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ error: "Use JPEG, PNG or WebP" }, { status: 415 });

  // Fixed name: the original one is ignored, and a new photo replaces the old.
  const path = `${context.user.id}/avatar`;
  const { error } = await context.supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 400 });

  // The bucket is private: the page gets a link that lasts five minutes.
  const { data } = await context.supabase.storage.from("avatars").createSignedUrl(path, 300);
  return NextResponse.json({ url: data?.signedUrl });
}
