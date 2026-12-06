"use client";

import { useActionState, useEffect, useState } from "react";

import { authenticateEmailCode } from "./actions";
import { initialEmailCodeState, type EmailCodeState } from "./email-code-state";

export function EmailCodeForm({ initialState = initialEmailCodeState }: { initialState?: EmailCodeState }) {
  const [state, action, pending] = useActionState(authenticateEmailCode, initialState);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.ceil(((state.resendAt ?? 0) - now) / 1000));

  return (
    <form action={action} className="auth-form" aria-busy={pending}>
      {state.error ? <div className="notice notice--warning" role="alert">{state.error}</div> : null}
      {state.step === "code" ? <>
        <p className="auth-copy" role="status">Als dit adres toegang heeft, is een code naar {state.email} verstuurd. Controleer ook je spammap.</p>
        <input name="attemptId" type="hidden" value={state.attemptId} />
        <div className="field">
          <label htmlFor="email-code">E-mailcode van 6 cijfers</label>
          <input autoComplete="one-time-code" id="email-code" inputMode="numeric" maxLength={6} minLength={6} name="token" pattern="[0-9]{6}" required type="text" disabled={pending} aria-describedby="email-code-help" />
          <p id="email-code-help">Vul de zes cijfers uit je e-mail in, inclusief een eventuele nul aan het begin.</p>
        </div>
        <button className="auth-button" disabled={pending} name="intent" type="submit" value="verify">{pending ? "Even wachten…" : "Inloggen met code"}</button>
        <button className="auth-button auth-button--secondary" disabled={pending || remaining > 0} formNoValidate name="intent" type="submit" value="resend">{remaining > 0 ? `Nieuwe code aanvragen (${Math.min(60, remaining)} s)` : "Nieuwe code aanvragen"}</button>
        <button className="auth-button auth-button--secondary" disabled={pending} formNoValidate name="intent" type="submit" value="change">Ander e-mailadres gebruiken</button>
      </> : <>
        <div className="field">
          <label htmlFor="email">E-mailadres</label>
          <input autoComplete="email" defaultValue={state.email} disabled={pending} id="email" maxLength={320} name="email" placeholder="naam@organisatie.nl" required type="email" />
        </div>
        <button className="auth-button" disabled={pending} name="intent" type="submit" value="request">{pending ? "Code aanvragen…" : "Inlogcode ontvangen"}</button>
      </>}
    </form>
  );
}
