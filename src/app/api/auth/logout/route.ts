import { NextRequest, NextResponse } from "next/server";
import { checkSameOrigin, endSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const bad = checkSameOrigin(req);
  if (bad) return bad;
  const res = NextResponse.json({ ok: true });
  endSession(res);
  return res;
}
