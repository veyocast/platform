import { createServerClient } from "@supabase/ssr";
import type { Page } from "@playwright/test";

import { issueLocalEmailOtp } from "./local-email-otp.mjs";

export async function loginWithLocalEmailOtp(page: Page, email = "pilot-admin@veyocast.test", destination?: string) {
  const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!api || !anonKey) throw new Error("Isolated local Supabase configuration is required.");
  const token = await issueLocalEmailOtp(email);
  let cookies: { name: string; value: string }[] = [];
  const client = createServerClient(api, anonKey, {
    cookies: { getAll: () => cookies, setAll: values => { cookies = values.map(({ name, value }) => ({ name, value })); } }
  });
  const result = await client.auth.verifyOtp({ email, token, type: "email" });
  if (result.error || result.data.user?.email?.toLowerCase() !== email.toLowerCase()) throw new Error("Isolated local OTP authentication failed.");
  await page.context().addCookies(cookies.map(cookie => ({ ...cookie, domain: "127.0.0.1", path: "/", sameSite: "Lax" as const })));
  await page.goto(destination ?? "/auth/callback");
  if (!destination) await page.getByRole("link", { name: "Naar dashboard", exact: true }).click();
}
