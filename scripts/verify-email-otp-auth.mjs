import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import process from "node:process";
import { URL, pathToFileURL } from "node:url";

import { issueLocalEmailOtp } from "../tests/helpers/local-email-otp.mjs";

function authenticatorCode(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.replace(/=+$/, "").toUpperCase()].map(character => {
    const index = alphabet.indexOf(character);
    assert(index >= 0, "The isolated authenticator secret is malformed.");
    return index.toString(2).padStart(5, "0");
  }).join("");
  const key = Buffer.from(Array.from({ length: Math.floor(bits.length / 8) }, (_, index) => Number.parseInt(bits.slice(index * 8, index * 8 + 8), 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export async function verifyEmailOtpAuth({ apiUrl, publicKey, secret }) {
  const origin = new URL(apiUrl);
  assert(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
  const email = `otp-policy-${randomUUID()}@veyocast.test`;
  const password = randomBytes(32).toString("base64url");
  let userId;
  let session;
  async function request(path, body, bearer = secret, method = body === undefined ? "DELETE" : "POST") {
    return globalThis.fetch(new URL(`/auth/v1/${path}`, origin), {
      method,
      headers: { apikey: bearer === secret ? secret : publicKey, Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      signal: globalThis.AbortSignal.timeout(10_000)
    });
  }
  try {
    const created = await request("admin/users", { email, password, email_confirm: false });
    assert(created.ok, "Isolated OTP policy fixture creation failed.");
    userId = (await created.json()).id;
    assert.match(userId, /^[a-f0-9-]{36}$/);
    let token = await issueLocalEmailOtp(email, origin.origin, secret);
    const invalid = await request("verify", { email, token: token === "000000" ? "111111" : "000000", type: "email" }, publicKey);
    assert(!invalid.ok, "An incorrect OTP must fail.");
    const verified = await request("verify", { email, token, type: "email" }, publicKey);
    assert(verified.ok, "A real six-digit OTP must authenticate.");
    session = await verified.json();
    assert.equal(session.user.id, userId);
    assert(session.user.email_confirmed_at, "An unconfirmed account must be confirmed by its OTP.");
    const claims = JSON.parse(Buffer.from(session.access_token.split(".")[1], "base64url").toString("utf8"));
    assert(claims.amr.some(method => method.method === "otp"));
    assert(!claims.amr.some(method => method.method === "password"));
    const prepared = await request(`admin/users/${userId}`, { password }, secret, "PUT");
    assert(prepared.ok, "A known valid disposable password is required for the negative grant test.");
    session = null;
    token = await issueLocalEmailOtp(email, origin.origin, secret);
    const signedIn = await request("verify", { email, token, type: "email" }, publicKey);
    assert(signedIn.ok, "A fresh OTP session is required after changing the disposable password.");
    session = await signedIn.json();
    const rejected = await request("token?grant_type=password", { email, password }, publicKey);
    if (rejected.ok) session = await rejected.json();
    assert(!rejected.ok, "Password grants must be rejected by the configured Auth hook.");
    assert.match((await rejected.json()).msg ?? "", /e-mailcode van 6 cijfers/);
    const replay = await request("verify", { email, token, type: "email" }, publicKey);
    assert(!replay.ok, "A consumed OTP must not authenticate twice.");
    const enrolled = await request("factors", { factor_type: "totp", friendly_name: "Isolated OTP policy" }, session.access_token);
    assert(enrolled.ok, "OTP must still permit authenticator enrollment.");
    const factor = await enrolled.json();
    const challenged = await request(`factors/${factor.id}/challenge`, {}, session.access_token);
    assert(challenged.ok, "OTP must still permit an authenticator challenge.");
    const challenge = await challenged.json();
    const upgraded = await request(`factors/${factor.id}/verify`, { challenge_id: challenge.id, code: authenticatorCode(factor.totp.secret) }, session.access_token);
    assert(upgraded.ok, "The Auth hook must permit OTP plus verified TOTP.");
    session = await upgraded.json();
    const upgradedClaims = JSON.parse(Buffer.from(session.access_token.split(".")[1], "base64url").toString("utf8"));
    assert.equal(upgradedClaims.aal, "aal2");
    const refreshed = await request("token?grant_type=refresh_token", { refresh_token: session.refresh_token }, publicKey);
    assert(refreshed.ok, "A valid OTP session must keep working on refresh.");
    session = await refreshed.json();
    assert.equal(session.user.id, userId);
    return { unconfirmedAccountVerified: true, passwordDenied: true, incorrectCodeDenied: true, sixDigitCodeVerified: true, replayDenied: true, mfaVerified: true, refreshVerified: true };
  } finally {
    let revoked = true;
    if (session?.access_token) {
      const signedOut = await request("logout?scope=global", {}, session.access_token);
      revoked = signedOut.ok || (!signedOut.ok && (await signedOut.json()).code === "session_not_found");
    }
    if (userId) {
      const removed = await request(`admin/users/${userId}`);
      assert(removed.ok, "Disposable OTP identity cleanup failed.");
    }
    assert(revoked, "Disposable OTP sessions must be revoked before deletion.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyEmailOtpAuth({ apiUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, publicKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, secret: process.env.SUPABASE_SERVICE_ROLE_KEY })
    .then(result => process.stdout.write(`${JSON.stringify(result)}\n`))
    .catch(() => { process.stderr.write("Isolated email OTP policy verification failed; credentials and provider bodies are not logged.\n"); process.exitCode = 1; });
}
