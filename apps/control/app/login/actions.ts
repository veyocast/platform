"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { normalizeEmailOtp, normalizeLoginEmail } from "@veyocast/auth";
import { cookies } from "next/headers";
import { accountInvitationCookieName, invitationContextCookieName } from "../../lib/invitations";

import { getControlRuntimeMode } from "../../lib/supabase/config";
import { createControlSupabaseClient } from "../../lib/supabase/server";
import { createRequestDeadline } from "../../lib/supabase/request-deadline";
import { runControlLogin, sendControlLoginCode } from "./login-flow";
import { clearEmailCodeChallenge, emailCodeState, readEmailCodeChallenge, writeEmailCodeChallenge } from "./email-code-challenge";
import type { EmailCodeState } from "./email-code-state";

export async function authenticateEmailCode(_previous: EmailCodeState, formData: FormData): Promise<EmailCodeState> {
  if (getControlRuntimeMode() !== "live") return { step: "email", error: "Inloggen is tijdelijk niet beschikbaar. Probeer later opnieuw." };
  const challenge = await readEmailCodeChallenge();
  const state = emailCodeState(challenge);
  const intent = String(formData.get("intent") ?? "request");
  if (intent === "change") {
    await clearEmailCodeChallenge();
    return { step: "email" };
  }
  if (["verify", "resend"].includes(intent) && (!challenge || formData.get("attemptId") !== challenge.attemptId)) {
    return { step: "email", error: "Deze inlogpoging is verlopen of vervangen. Vraag opnieuw een code aan." };
  }
  const deadline = createRequestDeadline();
  try {
    const supabase = await createControlSupabaseClient({ deadline });
    if (!supabase) return { ...state, error: "De aanmelddienst is niet beschikbaar. Je invoer blijft behouden; probeer opnieuw." };
    if (intent === "verify" && challenge) {
      const token = normalizeEmailOtp(String(formData.get("token") ?? ""));
      if (!token) return { ...state, error: "Vul precies 6 cijfers uit je e-mail in." };
      const outcome = await runControlLogin(supabase, { email: challenge.email, token }, deadline);
      if (outcome.kind !== "success") return { ...state, error: outcome.kind === "invalid_credentials"
        ? "De code is ongeldig, verlopen of al gebruikt. Controleer de code of vraag een nieuwe aan."
        : "Je toegang kon niet veilig worden gecontroleerd. Probeer opnieuw; blijft dit gebeuren, neem contact op met een beheerder." };
      await clearEmailCodeChallenge();
      const cookieStore = await cookies();
      redirect(cookieStore.has(accountInvitationCookieName) ? "/accept-invite?type=account" : cookieStore.has(invitationContextCookieName) ? "/accept-invite" : outcome.path);
    }
    const email = intent === "resend" ? challenge?.email : normalizeLoginEmail(String(formData.get("email") ?? ""));
    if (!email || !["request", "resend"].includes(intent)) return { ...state, error: "Vul een geldig e-mailadres in." };
    if (challenge && challenge.resendAt > Date.now()) return { ...state, error: "Wacht even voordat je een nieuwe code aanvraagt." };
    if (!await sendControlLoginCode(supabase, email, deadline)) return { ...state, email, error: "De code kon niet worden aangevraagd. Wacht even en probeer opnieuw." };
    return await writeEmailCodeChallenge(email);
  } catch (error) {
    unstable_rethrow(error);
    return { ...state, email: state.email ?? normalizeLoginEmail(String(formData.get("email") ?? "")) ?? undefined, error: "De aanmelddienst antwoordt niet. Je invoer blijft behouden; probeer opnieuw." };
  } finally {
    deadline.dispose();
  }
}

export async function signIn() {
  redirect("/login");
}

export async function signOut() {
  const supabase = await createControlSupabaseClient();
  await supabase?.auth.signOut();
  redirect("/login");
}
