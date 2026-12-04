import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync, fchownSync, fsyncSync, linkSync, lstatSync, openSync,
  readFileSync, rmSync, writeFileSync
} from "node:fs";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
import {
  productionCredentialsPath,
  productionDeploymentEnvironment
} from "./deployment-config.mjs";

export async function verifyProductionCredentials(publicConfig, input, request = globalThis.fetch) {
  const lines = input.split("\n");
  if (lines.length !== 3 || lines[2] !== "") throw new Error("PRODUCTION_CREDENTIALS_INVALID");
  const database = new URL(lines[1]);
  if (!database.searchParams.has("sslmode")) database.searchParams.set("sslmode", "require");
  const credentials = {
    DATABASE_URL: publicConfig.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: lines[0],
    SUPABASE_DB_URL: database.href
  };
  productionDeploymentEnvironment(publicConfig, credentials);
  const response = await request(`${publicConfig.DATABASE_URL}/auth/v1/admin/users?page=1&per_page=1`, {
    headers: {
      apikey: credentials.SUPABASE_SERVICE_ROLE_KEY,
      authorization: `Bearer ${credentials.SUPABASE_SERVICE_ROLE_KEY}`
    },
    redirect: "error",
    signal: globalThis.AbortSignal.timeout(15000)
  });
  if (!response.ok || !Array.isArray((await response.json()).users)) {
    throw new Error("PRODUCTION_SERVER_KEY_VERIFICATION_FAILED");
  }
  return credentials;
}

export function writeProductionCredentials(path, credentials, uid, gid) {
  const directory = lstatSync(dirname(path));
  if (!directory.isDirectory() || directory.isSymbolicLink() || (directory.mode & 0o022) !== 0 || directory.uid !== uid) {
    throw new Error("PRODUCTION_CREDENTIAL_DIRECTORY_INVALID");
  }
  const temporary = `${path}.pending.${randomUUID()}`;
  let descriptor;
  try {
    descriptor = openSync(temporary, "wx", 0o600);
    fchownSync(descriptor, uid, gid);
    writeFileSync(descriptor, Object.entries(credentials).map(([name, value]) => `${name}=${value}\n`).join(""));
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    linkSync(temporary, path);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
    rmSync(temporary, { force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error("PRODUCTION_PROVISIONING_ARGUMENTS_INVALID");
    const uid = Number(execFileSync("id", ["-u", "deploy"], { encoding: "utf8" }).trim());
    const gid = Number(execFileSync("id", ["-g", "deploy"], { encoding: "utf8" }).trim());
    if (process.getuid() !== uid) throw new Error("PRODUCTION_PROVISIONING_DEPLOY_ACCOUNT_REQUIRED");
    const publicConfig = JSON.parse(readFileSync(process.argv[2], "utf8"));
    const credentials = await verifyProductionCredentials(publicConfig, readFileSync(0, "utf8"));
    writeProductionCredentials(productionCredentialsPath, credentials, uid, gid);
    process.stdout.write("Serversleutel geverifieerd; gegevens privé opgeslagen. Databaseverbinding en productieomschakeling volgen nog.\n");
  } catch {
    process.stderr.write("Veilige inrichting niet afgerond. Controleer project, serversleutel en PostgreSQL-URL. Een bestaand bestand wordt nooit overschreven.\n");
    process.exitCode = 1;
  }
}
