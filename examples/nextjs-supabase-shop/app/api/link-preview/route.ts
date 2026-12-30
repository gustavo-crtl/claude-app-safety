import { NextResponse } from "next/server";

// Title of a page, for the links that customers paste in their reviews.
export async function POST(request: Request) {
  const { url } = await request.json();
  try {
    const response = await fetch(url);
    const html = await response.text();
    const title = html.match(/<title>(.*?)<\/title>/i)?.[1] ?? url;
    return NextResponse.json({ title, preview: html.slice(0, 2000) });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
