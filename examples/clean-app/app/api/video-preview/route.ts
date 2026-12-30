import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { videoLinkSchema } from "@/lib/validation";

// Only these two hosts, compared exactly: the server never opens any other address.
const ALLOWED_HOSTS = new Set(["www.youtube.com", "vimeo.com"]);

// Title of a video, for the admin who adds a lesson.
export async function POST(request: Request) {
  const context = await requireAdmin();
  if (!context) return NextResponse.json({ error: "Admins only" }, { status: 403 });

  const parsed = videoLinkSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid link" }, { status: 400 });

  const link = new URL(parsed.data.url);
  if (link.protocol !== "https:" || link.port || !ALLOWED_HOSTS.has(link.hostname)) {
    return NextResponse.json({ error: "Only YouTube and Vimeo links" }, { status: 400 });
  }

  try {
    const response = await fetch(link, { redirect: "error", signal: AbortSignal.timeout(5000) });
    const title = (await response.text()).match(/<title>(.*?)<\/title>/i)?.[1] ?? "Video";
    return NextResponse.json({ title: title.slice(0, 200) });
  } catch (error) {
    // The details go to the log; the answer has a fixed text.
    console.error("video-preview", error);
    return NextResponse.json({ error: "Could not open the link" }, { status: 502 });
  }
}
