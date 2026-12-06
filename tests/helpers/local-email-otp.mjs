import process from "node:process";
import { URL } from "node:url";

export async function issueLocalEmailOtp(email, apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY) {
  const origin = new URL(apiUrl);
  if (origin.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(origin.hostname) ||
      origin.pathname !== "/" || origin.username || origin.password || origin.search || origin.hash ||
      !/^[a-z0-9+_.-]+@veyocast\.test$/i.test(email) || !secret) {
    throw new Error("Email OTP fixtures require an explicit isolated local Supabase and test identity.");
  }
  const response = await globalThis.fetch(new URL("/auth/v1/admin/generate_link", origin), {
    method: "POST",
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "magiclink", email }),
    redirect: "error",
    signal: globalThis.AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new Error("The isolated OTP fixture could not be provisioned.");
  const payload = await response.json();
  if (!/^[0-9]{6}$/.test(payload.email_otp) || payload.email?.toLowerCase() !== email.toLowerCase()) {
    throw new Error("The isolated OTP fixture has an unexpected identity or code format.");
  }
  return payload.email_otp;
}
