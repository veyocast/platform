import { Buffer } from "node:buffer";
import process from "node:process";
import { URL } from "node:url";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { chmodSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { issueLocalEmailOtp } from "./local-email-otp.mjs";

// This helper can only authenticate the dedicated, disposable QA identity.
// It never reads production configuration and prints no keys, tokens or TOTP secret.
const { fetch, AbortSignal } = globalThis;
const statusPath = "/tmp/veyocast-s191-local-status.json";
const outputPath = "/tmp/veyocast-s191-qa-auth-state.json";
const qaUser = "19170000-0000-4000-8000-000000000001";
const qaTenant = "19170000-0000-4000-8000-000000000010";
function assert(value, code) { if (!value) throw new Error(code); }
function base32Bytes(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = "";
  for (const character of secret.toUpperCase().replace(/=+$/u, "")) { const value = alphabet.indexOf(character); assert(value >= 0, "LOCAL_QA_TOTP_INVALID"); bits += value.toString(2).padStart(5, "0"); }
  return Buffer.from(Array.from({ length: Math.floor(bits.length / 8) }, (_, index) => Number.parseInt(bits.slice(index * 8, index * 8 + 8), 2)));
}
function totp(secret) {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", base32Bytes(secret)).update(counter).digest(); const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
async function run() {
  assert(process.cwd().startsWith("/tmp/veyocast-s191-sites-exact-transfer"), "LOCAL_QA_WORKTREE_REQUIRED");
  assert((statSync(statusPath).mode & 0o777) === 0o600, "LOCAL_QA_STATUS_MODE_REQUIRED");
  const status = JSON.parse(readFileSync(statusPath, "utf8"));
  const api = new URL(status.API_URL); const database = new URL(status.DB_URL);
  assert(api.protocol === "http:" && api.hostname === "127.0.0.1" && api.port === "56521" && api.pathname === "/", "LOCAL_QA_API_REQUIRED");
  assert(database.hostname === "127.0.0.1" && database.port === "56522", "LOCAL_QA_DATABASE_REQUIRED");
  const container = execFileSync("docker", ["inspect", "--format", '{{.Name}} {{ index .Config.Labels "com.supabase.cli.project" }}', "supabase_db_veyocast-s190"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 10_000 }).trim();
  assert(container === "/supabase_db_veyocast-s190 veyocast-s190", "LOCAL_QA_CONTAINER_REQUIRED");
  assert(typeof status.ANON_KEY === "string" && status.ANON_KEY.length > 20, "LOCAL_QA_PUBLIC_KEY_REQUIRED");
  const require = createRequire(resolve("apps/control/package.json")); const { createServerClient } = require("@supabase/ssr");
  const cookies = new Map();
  const client = createServerClient(api.origin, status.ANON_KEY, {
    global: { fetch(input, init) { const target = new URL(typeof input === "string" ? input : input.url ?? String(input)); assert(target.origin === api.origin, "LOCAL_QA_FETCH_ORIGIN_REQUIRED"); return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000) }); } },
    cookies: { getAll: () => [...cookies.values()], setAll: values => { for (const cookie of values) cookies.set(cookie.name, cookie); } }
  });
  const token = await issueLocalEmailOtp("sites-qa@veyocast.test", api.origin, status.SERVICE_ROLE_KEY);
  const signIn = await client.auth.verifyOtp({ email: "sites-qa@veyocast.test", token, type: "email" });
  assert(!signIn.error && signIn.data.user?.id === qaUser, "LOCAL_QA_SIGN_IN_FAILED");
  const enrollment = await client.auth.mfa.enroll({ factorType: "totp", friendlyName: `Sites disposable local QA ${Date.now()}` });
  assert(!enrollment.error && enrollment.data?.id && enrollment.data.totp?.secret, "LOCAL_QA_MFA_ENROLL_FAILED");
  const challenge = await client.auth.mfa.challenge({ factorId: enrollment.data.id });
  assert(!challenge.error && challenge.data?.id, "LOCAL_QA_MFA_CHALLENGE_FAILED");
  const verified = await client.auth.mfa.verify({ factorId: enrollment.data.id, challengeId: challenge.data.id, code: totp(enrollment.data.totp.secret) });
  assert(!verified.error && verified.data?.access_token && verified.data.refresh_token, "LOCAL_QA_MFA_VERIFY_FAILED");
  const setSession = await client.auth.setSession({ access_token: verified.data.access_token, refresh_token: verified.data.refresh_token });
  assert(!setSession.error && setSession.data.user?.id === qaUser, "LOCAL_QA_SESSION_FAILED");
  const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel(); const user = await client.auth.getUser();
  assert(!assurance.error && assurance.data.currentLevel === "aal2" && !user.error && user.data.user?.id === qaUser, "LOCAL_QA_AAL2_REQUIRED");
  const membership = await client.from("tenant_memberships").select("tenant_id").eq("tenant_id", qaTenant).eq("user_id", qaUser).maybeSingle();
  assert(!membership.error && membership.data?.tenant_id === qaTenant, "LOCAL_QA_TENANT_REQUIRED");
  const state = { cookies: [...cookies.values()].filter(cookie => cookie.value).map(cookie => ({ name: cookie.name, value: cookie.value, domain: "127.0.0.1", path: "/", expires: -1, httpOnly: cookie.options?.httpOnly ?? false, secure: false, sameSite: "Lax" })), origins: [] };
  assert(state.cookies.length > 0, "LOCAL_QA_SSR_COOKIES_REQUIRED");
  writeFileSync(outputPath, JSON.stringify(state), { mode: 0o600 }); chmodSync(outputPath, 0o600);
  process.stdout.write(JSON.stringify({ outcome: "ready", assuranceLevel: "aal2", identity: "dedicated-local-qa", cookieCount: state.cookies.length, storageState: outputPath, mode: "0600" }) + "\n");
}
run().catch(error => { const code = error instanceof Error && /^LOCAL_QA_[A-Z_]+$/u.test(error.message) ? error.message : "LOCAL_QA_PREPARATION_FAILED"; process.stderr.write(code + "\n"); process.exitCode = 1; });
