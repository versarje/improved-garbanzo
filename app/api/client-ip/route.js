import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function extractIp(request) {
  const candidates = [
    request.headers.get("x-forwarded-for"),
    request.headers.get("x-real-ip"),
    request.headers.get("cf-connecting-ip"),
    request.headers.get("true-client-ip"),
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const first = raw.split(",")[0].trim();
    if (first && first !== "::1" && first !== "127.0.0.1") {
      return first;
    }
  }

  return "-";
}

export async function GET(request) {
  const ip = extractIp(request);
  return NextResponse.json({ ip }, { status: 200 });
}
