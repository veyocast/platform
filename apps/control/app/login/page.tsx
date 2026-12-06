import { VEYOCAST_APPS } from "@veyocast/config";
import Link from "next/link";

import { AuthBrand } from "../_components/auth-brand";
import {
  getControlRuntimeMode
} from "../../lib/supabase/config";
import { EmailCodeForm } from "./email-code-form";
import { emailCodeState, readEmailCodeChallenge } from "./email-code-challenge";

type LoginPageProps = {
  searchParams: Promise<{ fout?: string; reden?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const runtimeMode = getControlRuntimeMode();
  const live = runtimeMode === "live";
  const demo = runtimeMode === "demo";
  const { fout, reden } = await searchParams;
  const initialState = live ? emailCodeState(await readEmailCodeChallenge()) : undefined;

  return (
    <main className="sync-control sync-auth auth-shell">
      <section className="auth-panel" aria-labelledby="login-title">
        <AuthBrand />
        <div>
          <p className="auth-kicker">
            {demo ? "Lokale demoomgeving" : "Beveiligde beheeromgeving"}
          </p>
          <h1 className="auth-title" id="login-title">
            Inloggen bij {VEYOCAST_APPS.control.name}
          </h1>
        </div>
        <p className="auth-copy">
          {live
            ? "Ontvang een eenmalige e-mailcode van 6 cijfers. Je hebt geen wachtwoord nodig."
            : demo
              ? "De lokale demo draait zonder Supabase-account. Configureer Supabase om de live pilotflow te gebruiken."
              : "Inloggen is tijdelijk niet beschikbaar. De beheerconfiguratie kon niet veilig worden geladen."}
        </p>
        {fout && loginErrors[fout] ? (
          <div className="notice notice--warning" role="alert">{loginErrors[fout]}</div>
        ) : null}
        {reden ? (
          <div className="notice" role="status">
            {loginReasons[reden] ?? loginReasons.sessie}
          </div>
        ) : null}
        {live ? <EmailCodeForm initialState={initialState} /> : demo ? <form
          className="auth-form"
          action="/auth/callback"
          method="get"
        >
          <div className="field">
            <label htmlFor="email">E-mailadres</label>
            <input
              autoComplete="email"
              id="email"
              name="email"
              placeholder="naam@organisatie.nl"
              required
              type="email"
            />
          </div>
          <div className="field">
            <label htmlFor="tenant">Tenant</label>
            <input
              autoComplete="organization"
              id="tenant"
              name="tenant"
              placeholder="bijvoorbeeld centrum-noord"
              type="text"
            />
            <p>Laat leeg voor platformrollen.</p>
          </div>
          <button className="auth-button" type="submit">
            Doorgaan
          </button>
        </form> : (
          <div className="notice notice--critical" role="alert">
            De dienst weigert toegang totdat de serverconfiguratie is hersteld. Probeer later opnieuw.
          </div>
        )}
        {live ? (
          <div className="auth-footnote">
            <p>
              Nog geen account?{" "}
              <Link className="button-link button-link--primary" href="/register">
                Start 14 dagen gratis
              </Link>
            </p>
            <p>
              Uitgenodigd?{" "}
              <Link className="button-link button-link--secondary" href="/accept-invite">
                Invite accepteren
              </Link>
            </p>
          </div>
        ) : null}
      </section>
    </main>
  );
}

const loginErrors: Record<string, string> = {
  dienst: "De aanmelddienst antwoordt niet op tijd of je toegang kon niet worden gecontroleerd. Je bent niet doorgestuurd. Probeer opnieuw; blijft dit gebeuren, neem dan contact op met een beheerder.",
  gegevens: "Vul je e-mailadres en de code van 6 cijfers in.",
  herstel: "Log in met een nieuwe e-mailcode. Wachtwoord- en inloglinks worden niet meer gebruikt.",
  inloggen: "Inloggen is mislukt. Controleer je gegevens en probeer opnieuw."
};

const loginReasons: Record<string, string> = {
  "geen-toegang": "Dit account heeft nog geen werkcontext. Hervat de onboarding of vraag een beheerder om toegang.",
  "wachtwoord-gewijzigd": "Log opnieuw in met een e-mailcode.",
  sessie: "Je sessie ontbreekt of is verlopen. Log opnieuw in.",
  uitgenodigd: "Log in met de e-mailcode voor het uitgenodigde adres om je uitnodiging af te ronden."
};
