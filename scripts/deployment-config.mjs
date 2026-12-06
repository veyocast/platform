import { Buffer } from "node:buffer";
import { constants, closeSync, fstatSync, openSync, readFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";

export const productionCredentialsPath = "/srv/apps/veyocast/production/.env.supabase";

export function restrictDeploymentCredentials(environment, scope = "all") {
  if (scope === "all") return environment;
  if (scope !== "sql") throw new Error("DEPLOYMENT_CONFIG_ARGUMENTS_INVALID");
  const restricted = { ...environment };
  delete restricted.SUPABASE_SERVICE_ROLE_KEY;
  return restricted;
}

const privateNames = new Set([
  "DATABASE_URL", "SUPABASE_DB_URL", "SUPABASE_SERVICE_ROLE_KEY",
  "SENDGRID_FROM_EMAIL", "VEYOCAST_INQUIRY_EMAIL", "RETENTION_ENFORCEMENT_ENABLED"
]);

export function githubSecretMaskCommands(environment) {
  const password = new URL(environment.SUPABASE_DB_URL).password;
  let decodedPassword = password;
  try { decodedPassword = decodeURIComponent(password); } catch { decodedPassword = password; }
  return [...new Set([
    environment.SUPABASE_SERVICE_ROLE_KEY, environment.SUPABASE_DB_URL, password, decodedPassword
  ])].filter(Boolean).map((value) => `::add-mask::${value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}\n`).join("");
}

export function validSupabaseKey(value, role, projectRef) {
  if (typeof value !== "string") return false;
  const prefix = role === "anon" ? "sb_publishable_" : "sb_secret_";
  if (value.startsWith(prefix)) {
    return /^[A-Za-z0-9_-]+$/.test(value) && value.length >= 32;
  }
  const parts = value.split(".");
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return payload.role === role && payload.ref === projectRef;
  } catch {
    return false;
  }
}

export function readProductionCredentials(path = productionCredentialsPath) {
  let descriptor;
  try {
    descriptor = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const metadata = fstatSync(descriptor);
    if (!metadata.isFile() || metadata.nlink !== 1 || (metadata.mode & 0o777) !== 0o600 ||
        metadata.uid !== process.getuid() || metadata.size > 16384) {
      throw new Error("PRODUCTION_CREDENTIALS_INVALID");
    }
    const values = {};
    for (const line of readFileSync(descriptor, "utf8").split(/\r?\n/)) {
      if (!line.trim() || line.startsWith("#")) continue;
      const match = /^([A-Z_]+)=(.*)$/.exec(line);
      if (!match || !privateNames.has(match[1]) || Object.hasOwn(values, match[1]) ||
          match[2] !== match[2].trim() || !match[2] ||
          [...match[2]].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) {
        throw new Error("PRODUCTION_CREDENTIALS_INVALID");
      }
      values[match[1]] = match[2];
    }
    return values;
  } catch {
    throw new Error("PRODUCTION_CREDENTIALS_INVALID");
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

export function productionDeploymentEnvironment(environment, credentials) {
  const apiUrl = environment.DATABASE_URL;
  let parsed;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error("PRODUCTION_PUBLIC_CONFIG_INVALID");
  }
  const projectRef = /^([a-z0-9]{20})\.supabase\.co$/.exec(parsed.hostname)?.[1];
  if (!projectRef || apiUrl !== `https://${projectRef}.supabase.co` ||
      environment.MODE !== "supabase" || environment.APP_ORIGIN !== "https://veyocast.nl" ||
      !validSupabaseKey(environment.PUBLISHABLE_KEY, "anon", projectRef)) {
    throw new Error("PRODUCTION_PUBLIC_CONFIG_INVALID");
  }
  if (credentials.DATABASE_URL !== apiUrl ||
      !validSupabaseKey(credentials.SUPABASE_SERVICE_ROLE_KEY, "service_role", projectRef)) {
    throw new Error("PRODUCTION_CREDENTIALS_INVALID");
  }
  let database;
  try {
    database = new URL(credentials.SUPABASE_DB_URL);
  } catch {
    throw new Error("PRODUCTION_DATABASE_CONFIG_INVALID");
  }
  const direct = database.hostname === `db.${projectRef}.supabase.co` && database.username === "postgres";
  const pooler = database.hostname.endsWith(".pooler.supabase.com") && database.username === `postgres.${projectRef}`;
  if (!["postgres:", "postgresql:"].includes(database.protocol) || (!direct && !pooler) ||
      !database.password || database.pathname !== "/postgres" || database.hash ||
      (database.port && database.port !== "5432") ||
      !["require", "verify-ca", "verify-full"].includes(database.searchParams.get("sslmode"))) {
    throw new Error("PRODUCTION_DATABASE_CONFIG_INVALID");
  }
  if (credentials.RETENTION_ENFORCEMENT_ENABLED &&
      !["true", "false"].includes(credentials.RETENTION_ENFORCEMENT_ENABLED)) {
    throw new Error("PRODUCTION_CREDENTIALS_INVALID");
  }
  return {
    ...environment,
    ...credentials,
    VEYOCAST_ENVIRONMENT: "production",
    CONTROL_HOST: "control.veyocast.nl",
    CONTROL_BIND_PORT: "23000",
    PLAYER_HOST: "player.veyocast.nl",
    PLAYER_BIND_PORT: "23001",
    MARKETING_HOST: "veyocast.nl",
    MARKETING_BIND_PORT: "23002",
    SUPABASE_PROJECT_REF: projectRef,
    NEXT_PUBLIC_SUPABASE_URL: apiUrl,
    SUPABASE_URL: apiUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: environment.PUBLISHABLE_KEY
  };
}
