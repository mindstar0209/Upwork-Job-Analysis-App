import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSettings } from "@/db/queries";
import { getAuthorizationUrl } from "@/lib/upwork/client";

export async function GET(req: NextRequest) {
  const s = getSettings();
  if (!s?.clientKey) {
    return NextResponse.redirect(
      new URL("/settings?error=missing_credentials", req.url),
    );
  }
  const origin = new URL(req.url).origin;
  const redirectUri = `${origin}/api/upwork/callback`;
  const state = randomUUID();
  const authUrl = getAuthorizationUrl(s.clientKey, redirectUri, state);

  const res = NextResponse.redirect(authUrl);
  res.cookies.set("uw_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return res;
}
