import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { chmodSync, linkSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { afterEach, test } from "node:test";
import {
  githubSecretMaskCommands,
  productionDeploymentEnvironment,
  readProductionCredentials,
  restrictDeploymentCredentials,
  validSupabaseKey
} from "./deployment-config.mjs";

const projectRef = "abcdefghijklmnopqrst";
const publicKey = `sb_publishable_${"p".repeat(32)}`;
const serverKey = `sb_secret_${"s".repeat(32)}`;
const publicEnvironment = {
  DATABASE_URL: `https://${projectRef}.supabase.co`,
  PUBLISHABLE_KEY: publicKey,
  MODE: "supabase",
  APP_ORIGIN: "https://veyocast.nl"
};
const credentials = {
  DATABASE_URL: publicEnvironment.DATABASE_URL,
  SUPABASE_DB_URL: `postgresql://postgres:private-password@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`,
  SUPABASE_SERVICE_ROLE_KEY: serverKey
};
const temporaryDirectories = [];

test("SQL-only diagnostics retain their DSN but never receive the server API key", () => {
  const original = { ...credentials };
  const restricted = restrictDeploymentCredentials(original, "sql");
  assert.equal(restricted.SUPABASE_DB_URL, credentials.SUPABASE_DB_URL);
  assert.equal(restricted.SUPABASE_SERVICE_ROLE_KEY, undefined);
  assert.equal(original.SUPABASE_SERVICE_ROLE_KEY, serverKey);
  assert.equal(restrictDeploymentCredentials(original, "all"), original);
  assert.throws(() => restrictDeploymentCredentials(original, "unknown"), { message: "DEPLOYMENT_CONFIG_ARGUMENTS_INVALID" });
});

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

test("four public settings resolve the existing deployment contract without public server secrets", () => {
  const resolved = productionDeploymentEnvironment({
    ...publicEnvironment,
    NEXT_PUBLIC_SUPABASE_URL: "https://old-project.supabase.co",
    SUPABASE_DB_URL: "postgresql://old-project",
    NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: "retained-key"
  }, credentials);
  assert.equal(resolved.NEXT_PUBLIC_SUPABASE_URL, publicEnvironment.DATABASE_URL);
  assert.equal(resolved.NEXT_PUBLIC_SUPABASE_ANON_KEY, publicKey);
  assert.equal(resolved.SUPABASE_PROJECT_REF, projectRef);
  assert.equal(resolved.SUPABASE_DB_URL, credentials.SUPABASE_DB_URL);
  assert.equal(resolved.SUPABASE_SERVICE_ROLE_KEY, serverKey);
  assert.equal(resolved.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY, "retained-key");
  assert.equal(resolved.CONTROL_HOST, "control.veyocast.nl");
  assert.equal(resolved.PLAYER_HOST, "player.veyocast.nl");
  assert.equal(resolved.MARKETING_HOST, "veyocast.nl");
  assert.equal(resolved.CONTROL_BIND_PORT, "23000");
  assert.equal(resolved.PLAYER_BIND_PORT, "23001");
  assert.equal(resolved.MARKETING_BIND_PORT, "23002");
  for (const [name, value] of Object.entries(resolved)) {
    if (name.startsWith("NEXT_PUBLIC_")) assert.notEqual(value, serverKey);
  }
});

test("GitHub masks VPS-only credentials and encoded/decoded passwords before child output", () => {
  const databaseUrl = credentials.SUPABASE_DB_URL.replace("private-password", "private%40password");
  const commands = githubSecretMaskCommands({ ...credentials, SUPABASE_DB_URL: databaseUrl });
  assert.ok(commands.includes(`::add-mask::${serverKey}\n`));
  assert.ok(commands.includes("::add-mask::private%2540password\n"));
  assert.ok(commands.includes("::add-mask::private@password\n"));
  assert.ok(commands.includes(databaseUrl.replaceAll("%", "%25")));
  assert.equal(commands.split("\n").filter(Boolean).length, 4);
});

for (const [name, value] of [
  ["DATABASE_URL", credentials.SUPABASE_DB_URL],
  ["DATABASE_URL", `http://${projectRef}.supabase.co`],
  ["DATABASE_URL", `https://${projectRef}.supabase.co/?secret=hidden`],
  ["DATABASE_URL", `https://${projectRef}.supabase.co.evil.example`],
  ["DATABASE_URL", `https://user:password@${projectRef}.supabase.co`],
  ["PUBLISHABLE_KEY", serverKey],
  ["PUBLISHABLE_KEY", "sb_publishable_short"],
  ["MODE", "demo"],
  ["APP_ORIGIN", "https://control.veyocast.nl"],
  ["APP_ORIGIN", "https://staging-control.veyocast.nl"]
]) {
  test(`invalid public ${name} is rejected without echoing its value: ${value.slice(0, 25)}`, () => {
    assert.throws(() => productionDeploymentEnvironment({ ...publicEnvironment, [name]: value }, credentials),
      { message: "PRODUCTION_PUBLIC_CONFIG_INVALID" });
  });
}

for (const [name, value] of [
  ["DATABASE_URL", "https://other-project.supabase.co"],
  ["SUPABASE_SERVICE_ROLE_KEY", publicKey],
  ["SUPABASE_SERVICE_ROLE_KEY", "replace-local-service-key"],
  ["RETENTION_ENFORCEMENT_ENABLED", "yes"]
]) {
  test(`invalid or differently bound private ${name} fails closed`, () => {
    assert.throws(() => productionDeploymentEnvironment(publicEnvironment, { ...credentials, [name]: value }),
      { message: "PRODUCTION_CREDENTIALS_INVALID" });
  });
}

for (const databaseUrl of [
  "https://not-a-database.example",
  `postgresql://postgres:password@db.otherproject.supabase.co/postgres?sslmode=require&project=${projectRef}`,
  `postgresql://postgres.wrong:password@aws-1-eu-central-1.pooler.supabase.com/postgres?sslmode=require&project=${projectRef}`,
  `postgresql://postgres:password@db.${projectRef}.supabase.co/postgres`,
  `postgresql://postgres:password@db.${projectRef}.supabase.co/postgres?sslmode=disable`,
  `postgresql://postgres:password@db.${projectRef}.supabase.co:6543/postgres?sslmode=require`,
  `postgresql://postgres:password@db.${projectRef}.supabase.co/other?sslmode=require`,
  `postgresql://postgres@db.${projectRef}.supabase.co/postgres?sslmode=require`
]) {
  test(`invalid migration connection is rejected: ${databaseUrl.replace(/:[^:@/]+@/, ":redacted@")}`, () => {
    assert.throws(() => productionDeploymentEnvironment(publicEnvironment, { ...credentials, SUPABASE_DB_URL: databaseUrl }),
      { message: "PRODUCTION_DATABASE_CONFIG_INVALID" });
  });
}

test("a project-bound session pooler with TLS is supported", () => {
  const databaseUrl = `postgresql://postgres.${projectRef}:encoded%40password@aws-1-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require`;
  const resolved = productionDeploymentEnvironment(publicEnvironment, { ...credentials, SUPABASE_DB_URL: databaseUrl });
  assert.equal(resolved.SUPABASE_DB_URL, databaseUrl);
});

test("modern and project-bound legacy keys remain compatible without accepting the other role", () => {
  assert.ok(validSupabaseKey(publicKey, "anon", projectRef));
  assert.ok(validSupabaseKey(serverKey, "service_role", projectRef));
  for (const role of ["anon", "service_role"]) {
    const key = legacyKey(role, projectRef);
    assert.ok(validSupabaseKey(key, role, projectRef));
    assert.equal(validSupabaseKey(key, role, "wrongprojectreference"), false);
    assert.equal(validSupabaseKey(key, role === "anon" ? "service_role" : "anon", projectRef), false);
  }
  assert.equal(validSupabaseKey(serverKey, "anon", projectRef), false);
  assert.equal(validSupabaseKey(`${serverKey}\n`, "service_role", projectRef), false);
});

test("private file preserves encoded credentials without evaluating shell expressions", () => {
  const path = credentialFile(Object.entries(credentials).map(([name, value]) => `${name}=${value}`).join("\n"));
  assert.deepEqual(readProductionCredentials(path), credentials);
});

for (const mode of [0o644, 0o640, 0o660, 0o400, 0o700]) {
  test(`unsafe private file permissions ${mode.toString(8)} are rejected`, () => {
    const path = credentialFile("DATABASE_URL=private\n");
    chmodSync(path, mode);
    assert.throws(() => readProductionCredentials(path), { message: "PRODUCTION_CREDENTIALS_INVALID" });
  });
}

for (const content of [
  "DATABASE_URL=one\nDATABASE_URL=two\n", "NODE_OPTIONS=--require=unsafe\n",
  "export DATABASE_URL=value\n", "DATABASE_URL=value\n::add-mask::secret\n",
  "DATABASE_URL=value\x00secret\n", "DATABASE_URL= value\n", "DATABASE_URL=\n", "X".repeat(16385)
]) {
  test("malformed or injected private configuration fails with a redacted error", () => {
    assert.throws(() => readProductionCredentials(credentialFile(content)), { message: "PRODUCTION_CREDENTIALS_INVALID" });
  });
}

test("symlinks, hardlinks, directories and missing private files are rejected", () => {
  const path = credentialFile("DATABASE_URL=private\n");
  symlinkSync(path, `${path}.symlink`);
  assert.throws(() => readProductionCredentials(`${path}.symlink`), { message: "PRODUCTION_CREDENTIALS_INVALID" });
  linkSync(path, `${path}.hardlink`);
  for (const invalid of [path, `${path}.missing`, temporaryDirectories.at(-1)]) {
    assert.throws(() => readProductionCredentials(invalid), { message: "PRODUCTION_CREDENTIALS_INVALID" });
  }
});

test("staging wrapper preserves legacy settings, child arguments and exit status without production credentials", () => {
  const result = spawnSync(process.execPath, ["scripts/with-deployment-config.mjs", "staging", "--", process.execPath,
    "-e", 'process.stdout.write(process.env.NEXT_PUBLIC_SUPABASE_URL + ":" + process.argv[1]); process.exitCode = 37;', "argument with spaces"],
  { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "staging-original" }, encoding: "utf8" });
  assert.equal(result.status, 37);
  assert.equal(result.stdout, "staging-original:argument with spaces");
  assert.equal(result.stderr, "");
});

test("the workflow wrapper passes literal stdin to the child shell with the original environment and failure status", () => {
  const result = spawnSync(process.execPath, ["scripts/with-deployment-config.mjs", "staging", "--", "bash", "-Eeuo", "pipefail"], {
    input: 'printf "%s" "$NEXT_PUBLIC_SUPABASE_URL"; exit 31\n',
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "staging-stdin-original" }, encoding: "utf8"
  });
  assert.equal(result.status, 31);
  assert.equal(result.stdout, "staging-stdin-original");
  assert.equal(result.stderr, "");
});

test("invalid wrapper arguments do not execute a child or reveal environment values", () => {
  const result = spawnSync(process.execPath, ["scripts/with-deployment-config.mjs", "unknown", "--", "echo", serverKey],
    { encoding: "utf8", env: { ...process.env, SUPABASE_SERVICE_ROLE_KEY: serverKey } });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "DEPLOYMENT_CONFIG_ARGUMENTS_INVALID\n");
});

for (const [signal, status] of [["SIGTERM", 143], ["SIGTERM", 1], ["SIGINT", 130]]) {
  test(`wrapper forwards ${signal}, waits for child restoration and preserves exit ${status}`, { timeout: 5000 }, async () => {
    const childScript = `process.on("${signal}", () => { setTimeout(() => { process.stdout.write("RESTORED\\n"); process.exit(${status}); }, 75); }); setInterval(() => {}, 1000); process.stdout.write("READY\\n");`;
    const wrapper = spawn(process.execPath, ["scripts/with-deployment-config.mjs", "staging", "--", process.execPath, "-e", childScript],
      { stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    wrapper.stdout.on("data", (chunk) => { output += chunk; });
    const completion = once(wrapper, "close");
    try {
      const [ready] = await once(wrapper.stdout, "data");
      assert.match(ready.toString(), /READY/);
      wrapper.kill(signal);
      const [code] = await completion;
      assert.equal(code, status);
      assert.match(output, /RESTORED/);
    } finally {
      if (wrapper.exitCode === null) wrapper.kill("SIGTERM");
    }
  });
}

for (const modern of [false, true]) {
  test(`real production preflight accepts ${modern ? "modern" : "legacy"} keys and rejects swapped roles`, () => {
    const resolved = productionDeploymentEnvironment(publicEnvironment, credentials);
    const environment = {
      ...process.env, ...resolved,
      RELEASE_SHA: "a".repeat(40), NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
      DEVICE_LAB_ACCESS_TOKEN: "token".repeat(8), DEVICE_LAB_SESSION_SECRET: "session".repeat(8),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: modern ? publicKey : legacyKey("anon", projectRef),
      SUPABASE_SERVICE_ROLE_KEY: modern ? serverKey : legacyKey("service_role", projectRef)
    };
    const accepted = spawnSync(process.execPath, ["scripts/preflight-deployment.mjs", "production"], { env: environment, encoding: "utf8" });
    assert.equal(accepted.status, 0, accepted.stderr);
    const rejected = spawnSync(process.execPath, ["scripts/preflight-deployment.mjs", "production"], {
      env: { ...environment, NEXT_PUBLIC_SUPABASE_ANON_KEY: environment.SUPABASE_SERVICE_ROLE_KEY }, encoding: "utf8"
    });
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, "");
    assert.doesNotMatch(rejected.stderr, new RegExp(serverKey));
  });
}

function legacyKey(role, ref) {
  return `header.${Buffer.from(JSON.stringify({ role, ref })).toString("base64url")}.signature`;
}

function credentialFile(content) {
  const directory = mkdtempSync(join(tmpdir(), "veyocast-s319-test-"));
  temporaryDirectories.push(directory);
  const path = join(directory, "credentials");
  writeFileSync(path, content, { mode: 0o600 });
  return path;
}
