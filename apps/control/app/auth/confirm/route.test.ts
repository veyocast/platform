import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://control.example.invalid"));
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("invitation intents never exchange login hashes", () => {
  it.each(["recovery", "signup", "magiclink", "invite"])("does not authenticate through a legacy %s link", async type => {
    const fetch = vi.spyOn(globalThis, "fetch");
    const response = await GET(new NextRequest(`https://untrusted.example.invalid/auth/confirm?token_hash=old-private-token&type=${type}&registration=account&recovery=password`));
    expect(response.headers.get("location")).toBe("https://control.example.invalid/login?reden=sessie");
    expect(response.cookies.getAll()).toEqual([]);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("preserves only the existing tenant invitation intent for a subsequent OTP login", async () => {
    const invitation = "10000000-0000-4000-8000-000000000001";
    const tenant = "20000000-0000-4000-8000-000000000001";
    const token = "a".repeat(64);
    const response = await GET(new NextRequest(`https://control.example.invalid/auth/confirm?invitation=${invitation}&tenant=${tenant}&invite_token=${token}&token_hash=unused`));
    expect(response.headers.get("location")).toBe("https://control.example.invalid/login?reden=uitgenodigd");
    expect(response.cookies.getAll()).toHaveLength(1);
    expect(response.cookies.get("veyocast-invitation-context")).toMatchObject({ value: `${invitation}.${tenant}.${token}`, httpOnly: true, sameSite: "lax" });
  });

  it("retains platform setup intent without issuing Auth cookies or roles", async () => {
    const response = await GET(new NextRequest("https://control.example.invalid/auth/confirm?account=platform&token_hash=unused&type=invite"));
    expect(response.cookies.getAll()).toHaveLength(1);
    expect(response.cookies.get("veyocast-account-invitation")).toMatchObject({ value: "platform", httpOnly: true });
  });

  it("ignores arbitrary return URLs and authentication fragments", async () => {
    const response = await GET(new NextRequest("https://untrusted.example.invalid/auth/confirm?next=https://attacker.invalid#access_token=unused"));
    expect(response.headers.get("location")).toBe("https://control.example.invalid/login?reden=sessie");
    expect(response.cookies.getAll()).toEqual([]);
  });

  it("fails closed when the configured Control origin is not HTTPS", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://unsafe.example.invalid");
    expect((await GET(new NextRequest("https://control.example.invalid/auth/confirm"))).status).toBe(503);
  });
});
