import "server-only";

import { randomUUID } from "node:crypto";
import { emailOtpResendSeconds, normalizeLoginEmail } from "@veyocast/auth";
import { cookies } from "next/headers";

import type { EmailCodeState } from "./email-code-state";

const challengeCookie = "veyocast-email-code";
const challengeLifetime = 10 * 60;

type EmailCodeChallenge = {
  email: string;
  attemptId: string;
  expiresAt: number;
  resendAt: number;
};

export async function readEmailCodeChallenge(): Promise<EmailCodeChallenge | null> {
  try {
    const raw = (await cookies()).get(challengeCookie)?.value;
    if (!raw) return null;
    const value = JSON.parse(raw) as EmailCodeChallenge;
    if (typeof value.email !== "string" || !normalizeLoginEmail(value.email) ||
        typeof value.attemptId !== "string" || !/^[a-f0-9-]{36}$/.test(value.attemptId) ||
        !Number.isFinite(value.expiresAt) || value.expiresAt <= Date.now() ||
        !Number.isFinite(value.resendAt)) return null;
    return value;
  } catch {
    return null;
  }
}

export async function writeEmailCodeChallenge(email: string): Promise<EmailCodeState> {
  const challenge: EmailCodeChallenge = {
    email,
    attemptId: randomUUID(),
    expiresAt: Date.now() + challengeLifetime * 1000,
    resendAt: Date.now() + emailOtpResendSeconds * 1000
  };
  (await cookies()).set(challengeCookie, JSON.stringify(challenge), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: challengeLifetime,
    path: "/"
  });
  return emailCodeState(challenge);
}

export function emailCodeState(challenge: EmailCodeChallenge | null): EmailCodeState {
  return challenge ? {
    step: "code",
    email: challenge.email,
    attemptId: challenge.attemptId,
    resendAt: challenge.resendAt
  } : { step: "email" };
}

export async function clearEmailCodeChallenge() {
  (await cookies()).delete(challengeCookie);
}
