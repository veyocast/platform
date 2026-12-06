"use server";

import { verifySetupIntentToken } from "@veyocast/auth/setup-intent";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  onboardingSetupCookieName,
  validateRegistrationInput
} from "../../lib/onboarding-contract";
import { setupIntentSigningSecret } from "../../lib/setup-intent.server";
import { getControlRuntimeMode } from "../../lib/supabase/config";
import { createControlSupabaseClient } from "../../lib/supabase/server";
import { createRequestDeadline } from "../../lib/supabase/request-deadline";
import { writeEmailCodeChallenge } from "../login/email-code-challenge";

export async function registerAccount(formData: FormData) {
  if (getControlRuntimeMode() !== "live") {
    redirect("/register?fout=configuratie");
  }

  const registration = validateRegistrationInput({
    accepted: formData.get("accepted") === "yes",
    displayName: String(formData.get("displayName") ?? ""),
    email: String(formData.get("email") ?? "")
  });
  if (!registration) redirect("/register?fout=gegevens");

  const cookieStore = await cookies();
  const setupToken = String(formData.get("setup") ?? "").trim();
  const signingSecret = setupIntentSigningSecret();
  if (setupToken) {
    if (!signingSecret || !await verifySetupIntentToken(setupToken, signingSecret)) {
      redirect("/register?fout=opstelling");
    }
    cookieStore.set(onboardingSetupCookieName, setupToken, {
      httpOnly: true,
      maxAge: 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });
  }

  const deadline = createRequestDeadline();
  let sent = false;
  try {
    const supabase = await createControlSupabaseClient({ deadline });
    if (supabase) {
      const { error } = await deadline.run(() => supabase.auth.signInWithOtp({
        email: registration.email,
        options: { shouldCreateUser: true, data: { display_name: registration.displayName } }
      }));
      sent = !error;
    }
  } catch {
    sent = false;
  } finally {
    deadline.dispose();
  }
  if (!sent) redirect("/register?fout=registratie");
  await writeEmailCodeChallenge(registration.email);
  redirect("/login");
}
