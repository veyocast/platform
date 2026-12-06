import assert from "node:assert/strict";
import { chmodSync, linkSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";

import { readEmailOtpAccess, verifyEmailOtpAccess, writeEmailOtpAccess } from "./capture-email-otp-access.mjs";

const token = `sbp_${"t".repeat(40)}`;
const credential = { environment: "production", project: "sosqozwakqvxhxgtombb", token };
const directories = [];
function directory() {
  const root = mkdtempSync(join(tmpdir(), "veyocast-otp-access-"));
  chmodSync(root, 0o700);
  directories.push(root);
  return root;
}
afterEach(() => { for (const root of directories.splice(0)) rmSync(root, { force: true, recursive: true }); });

test("verifies only the fixed chosen project through HTTPS without redirects or writes", async () => {
  for (const [environment, project] of [["production", "sosqozwakqvxhxgtombb"], ["staging", "jibbtdicrptsyftobavq"]]) {
    const result = await verifyEmailOtpAccess(environment, token, async (url, options) => {
      assert.equal(url, `https://api.supabase.com/v1/projects/${project}/config/auth`);
      assert.equal(options.method, undefined);
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, `Bearer ${token}`);
      return new globalThis.Response("{}", { status: 200 });
    });
    assert.deepEqual(result, { environment, project, token });
  }
});

test("rejects server/publishable keys and unknown environments before any network request", async () => {
  const blocked = () => { throw new Error("must not send credentials"); };
  for (const value of ["", "eyJ.fixture.jwt", "sb_secret_fixture", "sb_publishable_fixture", `sbp_${"x".repeat(257)}`]) {
    await assert.rejects(verifyEmailOtpAccess("production", value, blocked), /persoonlijk Supabase-access-token/);
  }
  await assert.rejects(verifyEmailOtpAccess("wrong", token, blocked), /persoonlijk Supabase-access-token/);
  await assert.rejects(verifyEmailOtpAccess("production", token, async () => new globalThis.Response("private provider body", { status: 403 })), error => !String(error).includes("private provider body"));
});

test("writes a non-overwritable private credential with fixed expiry and no secret in its result", () => {
  const root = directory();
  const result = writeEmailOtpAccess(root, credential, 1000);
  assert.equal(result.expiresAt, 1000 + 6 * 60 * 60 * 1000);
  assert(!JSON.stringify(result).includes(token));
  assert.equal(statSync(join(root, "production.json")).mode & 0o777, 0o600);
  assert.equal(readEmailOtpAccess(root, "production", 2000).token, token);
  assert.throws(() => writeEmailOtpAccess(root, credential, 2000), /EEXIST/);
  assert.equal(JSON.parse(readFileSync(join(root, "production.json"), "utf8")).createdAt, 1000);
});

test("expired credentials are deleted, not renewed", () => {
  const root = directory();
  writeEmailOtpAccess(root, credential, 1000);
  assert.throws(() => readEmailOtpAccess(root, "production", 1000 + 6 * 60 * 60 * 1000), /verlopen/);
  assert.throws(() => statSync(join(root, "production.json")), /ENOENT/);
});

test("refuses unsafe directories, symlink files, hardlinks and broadly readable files", () => {
  const root = directory();
  const unsafe = join(root, "unsafe");
  mkdirSync(unsafe, { mode: 0o755 });
  assert.throws(() => writeEmailOtpAccess(unsafe, credential), /niet veilig/);
  const linked = join(root, "linked");
  symlinkSync(root, linked);
  assert.throws(() => writeEmailOtpAccess(linked, credential), /niet veilig/);
  writeEmailOtpAccess(root, credential);
  symlinkSync(join(root, "production.json"), join(root, "staging.json"));
  assert.throws(() => readEmailOtpAccess(root, "staging"), /ELOOP/);
  chmodSync(join(root, "production.json"), 0o644);
  assert.throws(() => readEmailOtpAccess(root, "production"), /onveilige rechten/);
  chmodSync(join(root, "production.json"), 0o600);
  linkSync(join(root, "production.json"), join(root, "copy.json"));
  assert.throws(() => readEmailOtpAccess(root, "production"), /onveilige rechten/);
});

test("rejects a project/environment mismatch without writing a credential", () => {
  assert.throws(() => writeEmailOtpAccess(directory(), { ...credential, project: "jibbtdicrptsyftobavq" }), /hoort niet/);
});
