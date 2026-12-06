import { constants, fstatSync, lstatSync, openSync, closeSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import process from "node:process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const projects = Object.freeze({ production: "sosqozwakqvxhxgtombb", staging: "jibbtdicrptsyftobavq" });
const lifetimeMs = 6 * 60 * 60 * 1000;

function checkDirectory(directory) {
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== process.getuid() || (stat.mode & 0o777) !== 0o700) {
    throw new Error("De tijdelijke beheeropslag is niet veilig ingericht.");
  }
}

export async function verifyEmailOtpAccess(environment, value, fetchImpl = globalThis.fetch) {
  const project = projects[environment];
  const token = value.trim();
  if (!project || !/^sbp_[a-zA-Z0-9_-]{20,256}$/.test(token)) {
    throw new Error("Gebruik een persoonlijk Supabase-access-token voor de gekozen omgeving, niet een sb_secret- of service-role key.");
  }
  const response = await fetchImpl(`https://api.supabase.com/v1/projects/${project}/config/auth`, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "error",
    signal: globalThis.AbortSignal.timeout(15_000)
  });
  if (!response.ok) throw new Error("Het beheertoken heeft geen bevestigde toegang tot dit VeyoCast-project. Controleer het account en de rechten.");
  await response.body?.cancel();
  return { environment, project, token };
}

export function writeEmailOtpAccess(directory, credential, now = Date.now()) {
  checkDirectory(directory);
  if (projects[credential.environment] !== credential.project || !/^sbp_[a-zA-Z0-9_-]{20,256}$/.test(credential.token)) {
    throw new Error("De gecontroleerde beheercredential hoort niet bij deze omgeving.");
  }
  const path = join(directory, `${credential.environment}.json`);
  const descriptor = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
  try {
    writeFileSync(descriptor, JSON.stringify({ ...credential, createdAt: now, expiresAt: now + lifetimeMs }));
  } finally { closeSync(descriptor); }
  return { environment: credential.environment, project: credential.project, expiresAt: now + lifetimeMs };
}

export function readEmailOtpAccess(directory, environment, now = Date.now()) {
  checkDirectory(directory);
  if (!projects[environment]) throw new Error("Onbekende omgeving.");
  const path = join(directory, `${environment}.json`);
  const descriptor = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  let credential;
  try {
    const stat = fstatSync(descriptor);
    if (!stat.isFile() || stat.uid !== process.getuid() || stat.nlink !== 1 || (stat.mode & 0o777) !== 0o600 || stat.size > 4096) {
      throw new Error("De tijdelijke beheercredential heeft onveilige rechten.");
    }
    credential = JSON.parse(readFileSync(descriptor, "utf8"));
  } finally { closeSync(descriptor); }
  if (credential.environment !== environment || credential.project !== projects[environment] ||
      !/^sbp_[a-zA-Z0-9_-]{20,256}$/.test(credential.token) || !Number.isFinite(credential.createdAt) ||
      !Number.isFinite(credential.expiresAt) || credential.createdAt > now || credential.expiresAt <= now ||
      credential.expiresAt - credential.createdAt > lifetimeMs) {
    unlinkSync(path);
    throw new Error("De tijdelijke beheercredential is ongeldig of verlopen. Voer deze opnieuw via de verborgen terminalprompt in.");
  }
  return credential;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    if (process.getuid?.() !== 0 || process.argv.length > 3) throw new Error("Deze inrichting vereist root en hooguit één omgevingsnaam.");
    const environment = process.argv[2] ?? "production";
    let input = "";
    for await (const chunk of process.stdin) {
      input += String(chunk);
      if (input.length > 4096) throw new Error("Ongeldige beheercredential.");
    }
    const credential = await verifyEmailOtpAccess(environment, input);
    const result = writeEmailOtpAccess("/run/veyocast-otp", credential);
    process.stdout.write(`${JSON.stringify({ ...result, status: "Beheertoegang gecontroleerd; nog geen Auth-instellingen gewijzigd." })}\n`);
  })().catch(() => {
    process.stderr.write("Beheertoegang niet opgeslagen. Controleer projectrechten, token en de beveiligde tijdelijke opslag. Bestaande credentials worden nooit overschreven.\n");
    process.exitCode = 1;
  });
}
