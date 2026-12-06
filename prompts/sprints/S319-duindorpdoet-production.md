# S319 — Lege productie onder Duindorpdoet

## Opdracht en grenzen

De gebruiker heeft een nieuw, leeg betaald Supabase-project onder Duindorpdoet
goedgekeurd. `DATABASE_URL` betekent uitdrukkelijk de publieke HTTPS-API-URL,
niet een PostgreSQL-verbindingsstring. De vier gewenste publieke productie-
instellingen zijn `DATABASE_URL`, `PUBLISHABLE_KEY`, `MODE=supabase` en
`APP_ORIGIN=https://veyocast.nl`. Serversleutels blijven uitsluitend server-side.

Project: `sosqozwakqvxhxgtombb`, regio `eu-central-1`. Bron: main
`7cfbc5a538480532712a85befc52da5bbc914286`, 227 canonieke migraties.
Geen import van klantgegevens, Auth-gebruikers, Storage-objecten of seeds.
Geen mutaties aan oude projecten, andere VPS-applicaties of de gedeelde lokale
testdatabase. Geen omschakeling voordat migraties, rechten, runtimecredentials,
Auth-configuratie en de normale releasecontroles bevestigd zijn.

## Ownership

- Deze sprintprompt, `PLANS.md`, `TASK_LEDGER.md` en een S319-deploymentrunbook.
- Productieconfiguratie-adapter en gerichte tests onder `scripts/`.
- Bestaande workflowlezers van productievariabelen, uitsluitend voor compatibele
  normalisatie; gates, stagingisolatie en same-SHA-promotie blijven verplicht.
- Private kandidaatconfiguratie en migratiebewijs op de VeyoCast-VPS.
- Expliciet aanvullend geautoriseerd: de bestaande Player-watchdogherstelrace
  reproduceren en gericht in runtime of fixture herstellen. Alleen betrokken
  Playerbestanden en regressieproeven; geen versoepeling van deadlines, asserts,
  releaseverificatie of offlinegedrag.

Historische migraties en dependencybestanden blijven bytegelijk. Eventuele
bootstrapping via de geautoriseerde Supabase-koppeling moet de oorspronkelijke
bronbestanden aantoonbaar en in volgorde uitvoeren. Toolgegenereerde
migratie-identiteiten mogen alleen na inhoudscontrole op dit nieuwe project met
de canonieke CLI-historie worden verzoend. Geen blinde migration repair.

## Bewijs en uitrol

Leg werkelijk uitgevoerde migraties, lege klant-/Auth-/Storage-status, RLS en
configuratietests vast. Ontbrekende credentials zijn een expliciete cutovergate,
geen aanleiding om publieke sleutels als beheerder te gebruiken of sleutels te
fabriceren. Tests met teruggerolde fixtures zijn geen live klantacceptatie.
Een lege database herstelt oude accounts of gekoppelde players niet vanzelf.
