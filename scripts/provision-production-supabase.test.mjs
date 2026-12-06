import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { afterEach, test } from "node:test";
import { verifyProductionCredentials, writeProductionCredentials } from "./provision-production-supabase.mjs";

const config = {
  DATABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  PUBLISHABLE_KEY: `sb_publishable_${"p".repeat(32)}`,
  MODE: "supabase",
  APP_ORIGIN: "https://veyocast.nl"
};
const key = `sb_secret_${"s".repeat(32)}`;
const databaseUrl = "postgresql://postgres:private-password@db.abcdefghijklmnopqrst.supabase.co:5432/postgres";
const directories = [];

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

test("server key is checked against the exact configured project without redirects or customer writes", async () => {
  const credentials = await verifyProductionCredentials(config, `${key}\n${databaseUrl}\n`, async (url, options) => {
    assert.equal(url, `${config.DATABASE_URL}/auth/v1/admin/users?page=1&per_page=1`);
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.apikey, key);
    assert.equal(options.headers.authorization, `Bearer ${key}`);
    assert.equal(options.body, undefined);
    assert.ok(options.signal);
    return { ok: true, json: async () => ({ users: [] }) };
  });
  assert.equal(credentials.SUPABASE_DB_URL, `${databaseUrl}?sslmode=require`);
  assert.equal(credentials.DATABASE_URL, config.DATABASE_URL);
});

for (const response of [
  { ok: false, json: async () => ({ users: [] }) },
  { ok: true, json: async () => ({ unrelated: true }) }
]) {
  test("unverified server credentials cannot be installed", async () => {
    await assert.rejects(verifyProductionCredentials(config, `${key}\n${databaseUrl}\n`, async () => response),
      { message: "PRODUCTION_SERVER_KEY_VERIFICATION_FAILED" });
  });
}

for (const input of [`${key}\n${databaseUrl}\nEXTRA=value\n`, `${key}\n`, `${key}\n${databaseUrl}`]) {
  test("extra or missing terminal input is rejected before any external request", async () => {
    await assert.rejects(verifyProductionCredentials(config, input, async () => {
      assert.fail("Invalid input must not reach Supabase");
    }), { message: "PRODUCTION_CREDENTIALS_INVALID" });
  });
}

test("atomic private installation is owner-only and never overwrites an existing credential file", () => {
  const directory = mkdtempSync(join(tmpdir(), "veyocast-s319-provision-"));
  directories.push(directory);
  const path = join(directory, ".env.supabase");
  const credentials = { DATABASE_URL: config.DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY: key, SUPABASE_DB_URL: databaseUrl };
  writeProductionCredentials(path, credentials, process.getuid(), process.getgid());
  const original = readFileSync(path, "utf8");
  const metadata = statSync(path);
  assert.equal(metadata.mode & 0o777, 0o600);
  assert.equal(metadata.uid, process.getuid());
  assert.equal(metadata.nlink, 1);
  assert.throws(() => writeProductionCredentials(path, { ...credentials, SUPABASE_SERVICE_ROLE_KEY: "replacement" }, process.getuid(), process.getgid()));
  assert.equal(readFileSync(path, "utf8"), original);
  assert.deepEqual(readdirSync(directory), [".env.supabase"]);
});

test("writable-by-others credential directories fail before writing anything", () => {
  const directory = mkdtempSync(join(tmpdir(), "veyocast-s319-provision-"));
  directories.push(directory);
  chmodSync(directory, 0o777);
  assert.throws(() => writeProductionCredentials(join(directory, "credentials"), {}, process.getuid(), process.getgid()),
    { message: "PRODUCTION_CREDENTIAL_DIRECTORY_INVALID" });
  assert.deepEqual(readdirSync(directory), []);
});
