import { type NextRequest, NextResponse } from "next/server";

import {
  accountInvitationCookieName,
  invitationContextCookieName,
  parseInvitationContext,
  serializeInvitationContext
} from "../../../lib/invitations";

export async function GET(request: NextRequest) {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const redirectTo = new URL(configuredUrl || request.url);
  if (redirectTo.protocol !== "https:" && !["127.0.0.1", "localhost"].includes(redirectTo.hostname)) {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  redirectTo.pathname = "/login";
  redirectTo.search = "";
  redirectTo.hash = "";
  const invitation = parseInvitationContext([
    request.nextUrl.searchParams.get("invitation"),
    request.nextUrl.searchParams.get("tenant"),
    request.nextUrl.searchParams.get("invite_token")
  ].join("."));
  const platform = request.nextUrl.searchParams.get("account") === "platform";
  redirectTo.searchParams.set("reden", invitation || platform ? "uitgenodigd" : "sessie");
  const response = NextResponse.redirect(redirectTo);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  const options = { httpOnly: true, maxAge: 3600, path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
  if (invitation) response.cookies.set(invitationContextCookieName, serializeInvitationContext(invitation), options);
  if (platform) response.cookies.set(accountInvitationCookieName, "platform", options);
  return response;
}
