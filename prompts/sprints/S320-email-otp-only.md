# S320 — Alleen zescijferige Supabase e-mailcodes

De gebruiker vraagt op 6 december 2026 uitsluitend Supabase OTP-login met zes
cijfers en meldt dat URL- en SMTP-instellingen zijn ingericht. Deze taak bouwt
voort op S319/e2bd094, zonder de nog lopende voorganger-CI of productie om te zetten.

## Ownership

- Control-login, registratie, uitnodigingsacceptatie en voormalige wachtwoord-
  herstelroutes; bestaande server-session- en mobiele API-autorisatie.
- De overeenkomstige native Control-authprovider en inlog-/herstelroutes.
- Gedeelde pure e-mailcodevalidatie onder packages/auth/src.
- Een dependency-vrije email-otp subpathexport in packages/auth/package.json,
  zodat native login geen web-/domeincode hoeft te importeren; geen lockfiledelta.
- Eén forwardmigration voor een niet-publieke Auth-tokenhook, bijbehorende SQL-
  regressies, expliciete lokale Auth-configuratie en OTP-e-mailtemplates.
- Betrokken Auth-unit-, browser-/toegankelijkheids- en mobiele regressieproeven.
- De bestaande lokale publisher-gate en loginfixtures gebruiken echte zescijferige
  OTP-verificatie voor uitsluitend afgeschermde lokale testidentiteiten. Hun
  publicatie-, opslag-, player-, deadline- en veiligheidsasserties blijven intact.
- Dit prompt, eigen deploymentbewijs, PLANS.md en TASK_LEDGER.md.
- Na de expliciete keuze van de gebruiker: een verborgen VPS-terminalprompt
  voor tijdelijk Supabase Management API-toegang. Alleen root, vast project
  per omgeving, geen PAT in chat/argv/logs/repository, opslag in /run met
  maximaal zes uur geldigheid en gecontroleerde verwijdering na gebruik.

Geen Player-, dependencies-/lockfile- of historische migratiedelta. Geen reset
van gedeelde gegevens. Geen code/token, sessie of sleutel in logs of querystrings.
Codeaanvraag maakt bij login geen nieuwe gebruiker. Toegang blijft afhankelijk
van geverifieerde Auth, bestaande rollen, tenantisolatie en vereiste AAL2/TOTP.
Wachtwoord-, recovery- en magiclinkroutes mogen geen alternatieve login vormen.
Een providerhook wordt pas actief na expliciete configuratie en echte positieve
en negatieve verificatie. Staging en productie blijven gescheiden en volgen de
normale volledige gates en same-SHA-uitrol; geen voortijdige liveclaim.
