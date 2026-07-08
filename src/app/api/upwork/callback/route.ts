import { NextRequest, NextResponse } from "next/server";
import { getSettings, upsertSettings } from "@/db/queries";
import { exchangeCodeForToken } from "@/lib/upwork/client";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.cookies.get("uw_state")?.value;

  const back = (params: string) =>
    NextResponse.redirect(new URL(`/settings?${params}`, req.url));

  if (!code || !state || state !== cookieState) return back("error=state");

  const s = getSettings();
  if (!s?.clientKey || !s.clientSecret) return back("error=missing_credentials");

  try {
    const token = await exchangeCodeForToken({
      clientId: s.clientKey,
      clientSecret: s.clientSecret,
      code,
      redirectUri: `${url.origin}/api/upwork/callback`,
    });
    upsertSettings({
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
      tokenExpiresAt: token.expiresAt,
    });
    const res = back("connected=1");
    res.cookies.delete("uw_state");
    return res;
  } catch {
    return back("error=token");
  }
}
