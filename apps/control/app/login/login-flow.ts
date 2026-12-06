import { unstable_rethrow } from "next/navigation";

import { getControlLandingPath, getControlSession } from "../../lib/control-session";
import type { createControlSupabaseClient } from "../../lib/supabase/server";
import type { RequestDeadline } from "../../lib/supabase/request-deadline";

type LoginClient = NonNullable<Awaited<ReturnType<typeof createControlSupabaseClient>>>;
type LoginOutcome = { kind: "success"; path: string } | { kind: "invalid_credentials" | "unavailable" };

export async function runControlLogin(
  client: LoginClient,
  credentials: { email: string; token: string },
  deadline: RequestDeadline
): Promise<LoginOutcome> {
  try {
    return await deadline.run(async () => {
      const { error } = await client.auth.verifyOtp({ ...credentials, type: "email" });
      deadline.assertActive();
      if (error) {
        return { kind: [400, 403].includes(error.status ?? 0) && (!error.code || ["otp_expired", "token_expired", "invalid_credentials", "email_not_confirmed"].includes(error.code))
          ? "invalid_credentials" : "unavailable" };
      }
      // Keep exactly the SSR client that wrote these session cookie chunks.
      const session = await getControlSession(client, deadline);
      deadline.assertActive();
      if (!session) return { kind: "unavailable" };
      return { kind: "success", path: getControlLandingPath(session) };
    });
  } catch (error) {
    unstable_rethrow(error);
    return { kind: "unavailable" };
  }
}

export async function sendControlLoginCode(client: LoginClient, email: string, deadline: RequestDeadline): Promise<boolean> {
  try {
    return await deadline.run(async () => {
      const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      deadline.assertActive();
      return !error || ["otp_disabled", "user_not_found", "signup_disabled"].includes(error.code ?? "");
    });
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}
