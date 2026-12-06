# S320 — Alleen zescijferige e-mailcodes

## Gedrag

Control en native Control vragen een e-mailadres en vervolgens een eenmalige
code van precies zes cijfers. Een nul aan het begin blijft behouden. Login
gebruikt `signInWithOtp` met `shouldCreateUser: false` en `verifyOtp` met
`type: "email"`. Alleen expliciete registratie mag een gebruiker aanmaken.

Er bestaat geen wachtwoordformulier, wachtwoordherstel of automatische
hash-/fragmentuitwisseling meer. Een oude herstelroute verwijst naar login.
Een uitnodigingslink bewaart uitsluitend de bestaande uitnodigingscontext:
de ontvanger moet daarna hetzelfde adres via OTP verifiëren. Tenantuitnodigingen
blijven server-side aan token, adres, tenant, vervaldatum en rol gebonden.
Een platformuitnodigingscookie kent op zichzelf geen platformrol toe.

De server controleert eerst de Auth-identiteit, vervolgens de ondertekende
authenticatiemethoden en bestaande rollen/rechten. Wachtwoordsessies worden
ook met AAL2 geweigerd. Beheerders-TOTP, tenantisolatie en Player-deviceauth
blijven intact. Native actorwissels blijven achter de bestaande geserialiseerde
cache-/query-opruiming verborgen totdat de overgang veilig afgerond is.

Een httpOnly/SameSite-challenge bindt de webcode aan het aangevraagde adres,
een poging en maximaal tien minuten. Een oude/vervangen poging werkt niet.
De challenge is geen toegangsbewijs: alleen Supabase kan de code accepteren.
Verzenden en verifiëren behouden het bestaande begrensde requestbudget.
Een code wordt niet opgeslagen door de app of in URL's/logs geplaatst.
Een resend heeft minimaal zestig seconden wachttijd en vervangt de poging;
de Supabase-rate-limits blijven daarnaast van toepassing. Fouten geven geen
rol of gedeeltelijke landing. Onbekende loginadressen maken geen account aan.

## Vereiste Supabase-instelling per omgeving

De forwardmigration `20261206175804_email_otp_only_token_policy.sql` maakt
`auth_hooks.email_otp_only_v1(jsonb)`. Alleen `supabase_auth_admin` krijgt
schema-usage en execute. De security-invoker-functie leest geen tabellen,
wijzigt geen rollen en geeft toegestane claims ongewijzigd terug.

**Een migratie activeert geen hosted Auth-hook.** Na uitrol van de migratie
moet in Authentication → Hooks de Custom Access Token Hook worden ingesteld op
`pg-functions://postgres/auth_hooks/email_otp_only_v1`. Doe dit afzonderlijk
voor staging en de nieuwe productieomgeving. Een server/Secret key is geen
Supabase Management API-token; die wordt niet voor beheertoegang misbruikt.

De hook weigert nieuwe password-, recovery-, invite-, OAuth- en anonieme
tokens. OTP en daaropvolgende TOTP/refresh zijn toegestaan wanneer de
authenticatiemethoden uitsluitend OTP/TOTP/refresh bevatten. Eerder uitgegeven
JWT's kunnen tot hun bestaande vervaltijd door de Data API worden herkend;
Control en de mobiele API weigeren zulke niet-OTP-sessies direct. De nieuwe
lege productie heeft geen te migreren gebruikerssessies.

Controleer in beide omgevingen:

- E-mailprovider aan, OTP-lengte 6, gewenste geldigheid 600 seconden en
  SMTP/afzender en Control-origin van de betreffende omgeving correct.
- Zowel **Magic Link** als **Confirm signup** toont `{{ .Token }}` en bevat
  geen `ConfirmationURL`, `TokenHash` of automatische inloglink. De gedeelde
  bron is `supabase/templates/email-code.html`.
- De uitnodiging gebruikt alleen `{{ .RedirectTo }}` met de bestaande
  uitnodigingscontext, niet een Auth-token. Recovery bevat geen inlogtoken.
- Controleer ook een nieuwe/onbevestigde gebruiker: Supabase kan daarvoor de
  signup-template gebruiken, ook bij een OTP-aanvraag.

Supabase gebruikt voor sommige hash-/linkverificaties dezelfde OTP-AMR.
Alleen AMR inspecteren bewijst daarom niet dat een code met de hand is
ingevoerd. Daarom worden ook de templates en alle app-hash-/fragmentroutes
afgesloten; de hook vervangt die maatregelen niet.

Lokale `config.toml` configureert dit expliciet. Het bestand overschrijft geen
hosted SMTP-credentials, secrets of omgevingconfiguratie tijdens een webdeploy.
Uitrol volgt dezelfde SHA en de bestaande staging-/productiegates van S319.
Activeer de hosted hook niet voordat de bijbehorende migratie aanwezig is.

## Verificatie op 6 december 2026

- Control: 215 unit-testbestanden groen, 2325 assertions/tests; 34 bestaande
  opt-in browsertests overgeslagen. Normale Control-lint en typecheck groen.
- Native Control: 16 testbestanden/62 tests, lint en typecheck groen.
- Shared Auth: 14 tests, lint en typecheck groen.
- SQL: 18 pgTAP-proeven groen, inclusief grants, ongewijzigde claims, OTP/AAL2,
  refresh en geweigerde methoden. Op het bestaande lokale schema uitgevoerd
  binnen een teruggedraaide transactie; geen reset of gegevensverlies.
- Echte geïsoleerde Supabase Auth v2.198.0: geldig wachtwoord geweigerd door
  de hook, echte zescijferige OTP geverifieerd, foute/hergebruikte code geweigerd,
  OTP bevestigt ook een nieuw/onbevestigd account; TOTP-upgrade naar AAL2 en
  daaropvolgende refresh geslaagd. De fixture krijgt uitsluitend lokaal een
  bekend wachtwoord om echte weigering van een geldig wachtwoord te bewijzen;
  een daardoor ingetrokken sessie wordt eerst met een nieuwe OTP vervangen.
  Tijdelijke testidentiteit en sessies opgeruimd. Geen
  productie- of stagingaccount gebruikt en geen gesimuleerde Supabase-response.
- Chromium: 7 bestaande responsive Auth/PWA/media-toegankelijkheidsproeven
  en 2 nieuwe gehydrateerde OTP-formulierproeven groen op 390 en 1440 pixels.
  De nieuwe UI-proef gebruikt alleen voor de action-transportlaag een adapter;
  de aparte SSR-flowproeven gebruiken de echte geïnstalleerde Supabase SDK.
- Volledige geïsoleerde VPS-productiebuild van Control groen, inclusief de
  controle dat beveiligde routes dynamisch blijven. Geen livecontainer vervangen.
- Volledige monorepo-lint en typecheck op de VPS groen: 32/32 taken elk.
- De volledige monorepo-test is met ongewijzigde assertions/deadlines en
  `pnpm test --concurrency=1` groen: 32/32 taken. De extra terminalhelper heeft
  daarnaast zes Node-regressieproeven voor projectscope, credentialtype,
  permissions, symlink/hardlinkafwijzing, niet-overschrijven en vaste vervaldatum.

De gebruiker kiest voor verborgen Supabase-beheertoegang op de VPS. Daarvoor
staat `sudo veyocast-configure-email-otp-access [production|staging]` klaar.
Het gaat om een **persoonlijk Supabase-access-token**, niet de reeds aanwezige
`sb_secret_`-serversleutel. De helper controleert uitsluitend read-only toegang
tot het vaste project en verandert bij invoer nog geen Auth-instellingen.
De credential staat root-only/0600 in de tmpfs onder `/run/veyocast-otp`,
maximaal zes uur met automatische opruiming, en wordt na gebruik verwijderd.
Een bestaande poging wordt nooit overschreven of automatisch vernieuwd.
Er komt geen token in chat, argv, GitHub-variabelen, repository of loguitvoer.
De afzonderlijke stagingcredential kan met het expliciete stagingargument
worden ingevoerd als daarvoor een ander bevoegd Supabase-account nodig is.

De eerste monorepo-testpoging liep door concurrente taken op de begrensde
2-CPU-testcontainer tegen een bestaande 5-seconden-scanlimiet aan; assertions en
deadlines zijn niet verruimd. De Docker-buildcontext sluit `.github` bewust uit;
voor repositorytests zijn de ongewijzigde workflowbronnen aanvullend naar de
testcontainer gekopieerd. De nieuwe Auth-unittests staan conform de bestaande
packagegrenzen onder `test/`, niet als runtime-import onder `src/`.

Nog geen hosted OTP-login, echte externe SMTP-bezorging, fysieke telefoon of
staging-/productiecutover geclaimd. Hosted hookactivatie en de normale volledige
CI-/uitrolcontroles moeten vóór een liveclaim bevestigd worden.

De lokale publisher-gate controleert via `scripts/verify-email-otp-auth.mjs`
ook echte providerafwijzing, accountbevestiging, verificatie, replay, MFA en
refresh. Zijn overige
publicatie-, MFA-, opslag- en Playerasserties zijn niet versoepeld. De bestaande
loginfixtures gebruiken alleen echte OTP voor afgeschermde lokale
`@veyocast.test`-identiteiten en weigeren externe origins. De expliciete
registratie/onboardingproef leest de zes cijfers uit de lokale Mailpit-inbox.

## Herstel

Een verkeerde/verlopen code vraagt om opnieuw invullen of na de wachttijd een
nieuwe code aanvragen. Bij een dienstfout blijven adres/challenge behouden en
verschijnt geen succesmelding. Sluit een verouderd tabblad of kies een ander
adres als een tweede poging de eerste heeft vervangen.

Ontbreekt hosted configuratie, herstel dan de genoemde hook/templates via
bevoegd Supabase-beheer. Schakel niet terug naar een wachtwoordachterdeur of
demorechten. Bij noodzakelijke rollback moeten applicatie en hosted Auth-beleid
als één gecontroleerde wijziging worden behandeld; een webrollback alleen
schakelt de hook niet uit.

Referenties: [Supabase passwordless e-mail](https://supabase.com/docs/guides/auth/auth-email-passwordless),
[Custom Access Token Hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook).
