import { spawn } from "node:child_process";
import { constants } from "node:os";
import process from "node:process";
import {
  githubSecretMaskCommands,
  productionDeploymentEnvironment,
  readProductionCredentials,
  restrictDeploymentCredentials
} from "./deployment-config.mjs";

try {
  const [target, separator, command, ...arguments_] = process.argv.slice(2);
  if (!["staging", "production"].includes(target) || separator !== "--" || !command) {
    throw new Error("DEPLOYMENT_CONFIG_ARGUMENTS_INVALID");
  }
  const resolvedEnvironment = target === "production"
    ? productionDeploymentEnvironment(process.env, readProductionCredentials())
    : process.env;
  const environment = restrictDeploymentCredentials(resolvedEnvironment, process.env.VEYOCAST_CREDENTIAL_SCOPE ?? "all");
  if (target === "production" && process.env.GITHUB_ACTIONS === "true") {
    process.stdout.write(githubSecretMaskCommands(resolvedEnvironment));
  }
  const child = spawn(command, arguments_, { env: environment, stdio: "inherit" });
  const interrupt = () => child.kill("SIGINT");
  const terminate = () => child.kill("SIGTERM");
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", terminate);
  try {
    const result = await new Promise((resolve, reject) => {
      child.once("error", () => reject(new Error("DEPLOYMENT_CHILD_START_FAILED")));
      child.once("close", (code, signal) => resolve({ code, signal }));
    });
    process.exitCode = result.code ?? (128 + (constants.signals[result.signal] ?? 0));
  } finally {
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", terminate);
  }
} catch (error) {
  const code = error instanceof Error && /^(?:PRODUCTION_[A-Z_]+|DEPLOYMENT_CONFIG_ARGUMENTS_INVALID)$/.test(error.message)
    ? error.message : "DEPLOYMENT_CONFIG_INVALID";
  process.stderr.write(`${code}\n`);
  process.exitCode = 1;
}
