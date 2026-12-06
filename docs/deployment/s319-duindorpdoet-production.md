# S319 — Nieuwe lege productie

## Vastgesteld op 4 december 2026

- Het nieuwe project `veyocast-production` is aangemaakt onder Duindorpdoet,
  projectreferentie `sosqozwakqvxhxgtombb`, regio `eu-central-1`, PostgreSQL 17.12.
- Publieke API: `https://sosqozwakqvxhxgtombb.supabase.co`.
- Voor bootstrap: nul applicatietabellen, Auth-gebruikers en Storage-objecten.
- De oude VeyoCast-projecten zijn inactief onder NXTTRACK/Primary. Deze worden
  niet gewijzigd en hun inhoud wordt niet geïmporteerd.
- Productie is nog niet omgeschakeld. Een nieuw project alleen is geen herstel
  van Control, bestaande accounts of eerder gekoppelde players.

## Configuratiecontract

De gewenste publieke productievariabelen zijn:

| Naam | Betekenis |
| --- | --- |
| `DATABASE_URL` | Publieke Supabase-HTTPS-API-URL, nooit een PostgreSQL-DSN |
| `PUBLISHABLE_KEY` | Publieke Supabase publishable key |
| `MODE` | `supabase` |
| `APP_ORIGIN` | `https://veyocast.nl` |

Control blijft op `https://control.veyocast.nl`, Player op
`https://player.veyocast.nl`. De marketing-origin vervangt geen Auth-redirect.
Staging blijft een afzonderlijke omgeving en project. Bestaande variabelen
worden pas verwijderd nadat alle deployment- en onderhoudslezers zijn aangepast
en geverifieerd. Privéserversleutels en migratiecredentials blijven noodzakelijk;
de vier publieke instellingen vervangen die niet.

## Cutovergates

1. De 227 ongewijzigde migraties van de vastgelegde main-SHA zijn uitgevoerd,
   met aantoonbare en CLI-compatibele migratiehistorie.
2. RLS, tenantisolatie en API-autorisatie zijn gecontroleerd zonder blijvende
   testklanten, testgebruikers of testmedia.
3. Geldige servercredentials staan in een privéconfiguratie met mode 0600 op
   de VPS. Geen credential in chat, broncode, publieke variabelen of loguitvoer.
4. Auth-origins, redirects, e-mailvoorziening en de eerste echte platformbeheerder
   zijn ingericht. Er wordt geen eigenaar afgeleid uit een Git-auteursadres.
5. Normale lint-, type-, test-, build- en releasegates zijn groen; staging en
   productie gebruiken de bestaande same-SHA-promotie met healthcontroles.
6. Een privébackup van de oude configuratie en een expliciet rollbackpad zijn
   aanwezig vóór de omschakeling. Oude projecten en lokale playercaches blijven
   behouden. Oude devicecredentials werken niet automatisch op een lege database.

## Actuele bewijsstatus

### Schema en gegevens

Alle 227 ongewijzigde migraties zijn achtereenvolgens op het nieuwe project
uitgevoerd via de geautoriseerde Duindorpdoet-koppeling. Iedere toolgegenereerde
historierij is alleen na controle op precies één volledige bronstatement en een
inhoudsmatch naar de oorspronkelijke CLI-versie en -naam overgezet. De volledige
historie is daarna opnieuw gecontroleerd: versie, naam, aantal statements en de
PostgreSQL-berekende SHA-256 komen voor alle 227 bestanden overeen met de bron.
Er is geen samengevoegde fictieve baselinemigratie of schema-only import gebruikt.

De database bevat 209 publieke tabellen; alle 209 hebben RLS ingeschakeld.
Een echte teruggerolde transactie controleert eigen tenant-/playlistlezing,
toegestane eigen update, geweigerde cross-tenantlezing/-update/-insert en
anonieme afscherming. Na afloop: nul tenants, Auth-gebruikers, playlists en
platformmemberships. Storage bevat nul objecten. De test staat in
`scripts/migrations/s319-empty-project-rls-check.sql`; niet uitvoeren nadat echte
gegevens of een beheeraccount zijn aangemaakt.

Een echte HTTPS-controle vanaf de VPS accepteert de nieuwe publishable key en
geeft op de tenantlijst HTTP 200 met een lege array terug. Dit is geen bewijs
van een voltooide Control-login of van de geheime PostgreSQL-verbinding.

### Beveiligingsadviezen

Supabase heeft security, performance en health daadwerkelijk gecontroleerd.
Er zijn geen critical-bevindingen, maar wel bestaande waarschuwingen uit main:
23 anoniem aanroepbare definers, 307 definers voor ingelogde gebruikers,
vier RLS-initplanmeldingen en tien overlappende permissive policies. De 23
anonieme functies zijn de bestaande Player-/pairing-/Engage-ingangen; alle
hebben een expliciete `search_path`, evenals de overige publieke/private
definers. Hun toegangsrechten worden niet blind ingetrokken: daarmee zou de
device-authenticatie stukgaan. Dit is geen volledige nieuwe audit van alle
functiebody's en geen claim van nul beveiligingsadviezen.

Bij de branchpush rapporteert GitHub daarnaast 360 bestaande dependency-
waarschuwingen op main, waaronder 26 critical. Deze telling is niet hetzelfde
als de databaseadviseurs en is geen bewijs dat alle meldingen productiecode
raken. S319 wijzigt geen dependencies; beoordeling daarvan blijft afzonderlijk
nodig en er wordt geen algehele beveiligingsvrijgave geclaimd.

### VPS en publieke instellingen

- De vier nieuwe publieke productievariabelen zijn toegevoegd aan GitHub.
  De acht oude variabelen zijn bewust nog niet verwijderd: main en de actieve
  runtime gebruiken tot de gecontroleerde cutover het oude contract.
- De bestaande runtime en publieke GitHub-variabelen zijn vóór deze wijziging
  privé geback-upt in
  `/srv/apps/veyocast/production/operations/s319-bootstrap/` (mode 0600).
- `migration-proof.json` bevat de bronmanifesten en teruggerolde RLS-uitkomst.
- De root-owned helper is geplaatst als
  `/usr/local/sbin/veyocast-configure-production-supabase`; modules staan onder
  `/usr/local/lib/veyocast/s319/`. De publieke kandidaatconfiguratie staat in
  `/etc/veyocast/s319-production-public.json` en bevat geen serversleutel.

Voer op de VPS uit:

```bash
sudo /usr/local/sbin/veyocast-configure-production-supabase
```

Deze terminalprompt leest de serversleutel en PostgreSQL-URL verborgen, buiten
commandoregel en shellhistorie. Gebruik uitsluitend het nieuwe project. De
serversleutel wordt met een read-only Auth Admin-aanroep tegen de juiste origin
geverifieerd. De PostgreSQL-URL wordt gevalideerd en krijgt zo nodig
`sslmode=require`; de echte SQL-login moet daarna afzonderlijk slagen.
De helper draait de verwerking als `deploy`, schrijft atomair een bestand
`/srv/apps/veyocast/production/.env.supabase` met eigenaar deploy en mode 0600,
en overschrijft nooit een bestaand bestand. Geen credentials in GitHub-outputs
of logs. De runtime-wrapper registreert VPS-only geheimen eerst bij GitHubs
logmaskering, inclusief de gecodeerde en gedecodeerde databasepasswordvorm.
De wrapper leest de waarden rechtstreeks voor het childproces;
`GITHUB_ENV` wordt niet gebruikt voor geheimen.

Een directe PostgreSQL-verbinding of projectgebonden session-pooler op poort
5432 is toegestaan. Vervang een wachtwoordplaceholder uit Connect door het
werkelijke projectwachtwoord; zo nodig reset de beheerder uitsluitend het
wachtwoord van dit nieuwe lege project in Supabase. Geen geheim in de chat.

### Controles en resterende gates

De nieuwe configuratie-/provisioningproeven zijn nu 58/58 groen, inclusief moderne
en legacy sleutels, verwisselde rechten, verkeerde origins/projecten, TLS,
bestandsrechten, symlinks/hardlinks, dubbele writes, stagingcompatibiliteit en
echte SIGINT/SIGTERM-doorgifte met herstel vóór afsluiten.
De eerste gecombineerde infrastructuurrun was 333/333 groen. De volgende run,
inclusief drie nieuwe signaleringsproeven, had 335 geslaagde proeven en één
annulering: een bestaande runtime-deadlinefixture overschreed haar ongewijzigde
8000ms-testgrens. Dit rode bewijs is behouden, niet als geslaagd hernoemd.
De complete finale run met één testbestand tegelijk is 336/336 groen in
38,216 seconden, zonder skips, retries, gewijzigde deadlines of testasserties.
Na de aanvullende GitHub-logmaskering slaagt de volledige finale combinatie
opnieuw: 337/337 in 39,255 seconden, met nul annuleringen/skips/retries.
Gerichte ESLint, shellsyntax, ShellCheck, workflow-YAML en actionlint zijn groen.
Alle historische migraties en dependencybestanden zijn ongewijzigd.

Een volledige lokale workspacebuild en de volledige lokale lint-/type-/test-
gates zijn niet uitgevoerd: de gedeelde schijf heeft onvoldoende bouwreserve.
Er is geen gedeelde database gereset. De normale GitHub-CI blijft verplicht;
gerichte controles zijn geen vervanging van die gates.

Broncommit `0b7ada377a93c00c8505fc02a87faa9e2bd08b25` staat in draft-PR
[#347](https://github.com/veyocast/platform/pull/347). De normale PR Gates en
Sites reference gates zijn daadwerkelijk gestart. Een aanvullende gerichte
logmaskeringscommit volgt dezelfde CI; dit is geen groen finale-CI-bewijs.

### Vervolg op 6 december

De ingevoerde private configuratie is daadwerkelijk gecontroleerd: eigenaar
deploy, mode 0600, moderne secret key met werkende Auth Admin-aanroep en echte
TLS-PostgreSQL-login. De gepinde Supabase CLI 2.109.1 bevestigt alle 227
overeenkomende lokale/remote migraties; `db push --dry-run` meldt geen nieuwe
migraties. Staging is inmiddels ACTIVE_HEALTHY en heeft eveneens 227 migraties
en 209/209 publieke tabellen met RLS. De Control-healthroutes van beide bestaande
omgevingen geven 200; dit bewijst nog geen werkende nieuwe-productielogin.

Via de officiële Auth Admin-API is uitsluitend het opgegeven beheeraccount
voorbereid. Het e-mailadres is nog niet bevestigd; er is geen uitnodiging
verstuurd en geen sessie aangemaakt. De gerichte operatortransactie
`scripts/migrations/s319-bootstrap-owner.sql` kent exact deze identiteit de
eerste platform_owner toe. Herhaling geeft hetzelfde resultaat, geen tweede
eigenaar; een verkeerde identiteit wordt vóór mutatie geweigerd. Actueel:
één Auth-gebruiker, één platform_owner, nul tenants. Anonieme echte REST-aanroepen
zien geen profielen, platformmemberships of tenants.

Een PostgreSQL 17 custom-formatbackup van public, private, auth, storage en de
migratiehistorie staat privé op de VPS als `database-before-owner-role.dump`.
De archiefstructuur is met `pg_restore --list` gecontroleerd; een volledige
terugzetproef is nog niet uitgevoerd. Dit is geen backup van Supabase-platform-
of Auth-providerinstellingen. Tokens en de tijdelijke voorbereide uitnodiging
blijven uitsluitend in mode-0600-bestanden op de VPS.

De echte uitnodigingscontrole toont nog `http://localhost:3000` als toegestane
redirect. Daarom blijft cutover geblokkeerd totdat Site URL, productie-
redirectallowlist en SMTP zijn ingericht en opnieuw gecontroleerd. De gebruiker
is gevraagd dit in de nieuwe Supabase Auth-instellingen te bevestigen.
Geen uitnodigings-URL wordt in chat of logs gedeeld. Na gereedmelding wordt een
nieuwe uitnodiging voorbereid voor de correcte Control-origin; de oude wordt
niet gebruikt. Productie is niet omgeschakeld.

### Gerichte CI- en Player-reparatie

De normale PR-CI op `5c195d3` faalde daadwerkelijk op twee oorzaken. ShellCheck
herkende de geneste gequote Bash-body na de configuratiewrapper niet; bovendien
verwachtte de bestaande diagnosevalidator nog het oude directe SQL-secretpad.
De vaste dispatch gebruikt nu een letterlijke heredoc. De validator controleert
exact die wrapper, de oorspronkelijke vaste branches, publieke variabelen en
alle bestaande arming-/annulerings-/quiescencegrenzen. De publicatiediagnose
krijgt uitsluitend de SQL-credential, niet de server-API-key.

De ongewijzigde Player-watchdogtest reproduceerde daarnaast een echte race.
Een gewone metadata-/toegangsrefresh vervangt het hydrated release-object, ook
als publicatie en geverifieerde bytes gelijk blijven. Een eerder ingeplande
itemovergang vergeleek alleen objectidentiteit en werd dan weggegooid. De trace
toont een verwachte overgang 0→1 met `same: false`, zonder nieuw doel. De nieuwe
vergelijking accepteert dezelfde geverifieerde resources en playbackidentiteit,
maar weigert een gewijzigde positie, publicatiehash, tenant, device, scherm,
doelrevisie, compositie, brongegevens of tijdelijk venster. Downloadverificatie,
releaseactivering, deadlines en de oorspronkelijke watchdogasserties blijven
ongewijzigd. De oorspronkelijke watchdogtest is bytegelijk aan main.

Werkelijk uitgevoerde kandidaatcontroles:

- Nieuwe positie-regressie eerst rood met de oorspronkelijke objectvergelijking;
  daarna 12/12 groen. Volledige Player-lint en typecheck groen; 91 unitbestanden,
  767 proeven groen. Productiebuild inclusief secret- en webOS6-bundelguards groen.
- De twee oorspronkelijke decodeherstelgevallen samen 40/40 groen bij twintig
  herhalingen, zonder retries of gewijzigde assertiongrenzen.
- Alle 18 oorspronkelijke watchdog-, periodieke-refresh- en offlineproeven groen
  met de bestaande productie-serverconfiguratie; aanvullend zes browser/static-LG-
  proeven voor vernieuwde toegang, reconnect en vertraagde oude responses groen.
  Geen fysieke LG- of Android-hardwaretest.
- 58 configuratie-/provisioningproeven; 322 gecombineerde infrastructuurproeven;
  32 Data-API-proeven groen. De volledige VPS-validatiescriptketen slaagt
  (304 plus acht proeven). De dunne lokale checkout hergebruikt geïnstalleerde
  dependencies zonder automatische pnpm-herinstallatie; finale CI installeert
  normaal met de lockfile.
- Het volledige ongewijzigde workflowvalidatiescript, inclusief gepinde
  actionlint-bronbuild, ShellCheck, alle workflows en beveiligingsvalidators,
  slaagt op de VPS in een eigen bronkopie. Geen workflowgate overgeslagen.

Eerdere rode traces blijven bewaard. Een eerste extra lokale browserrun gebruikte
ten onrechte development-fixturetijden tegen een productiebuild en had daarnaast
één Chromium-startcrash; de volledige juiste productierun is 18/18 groen.
De normale finale exacte-head-PR-CI blijft verplicht vóór merge en uitrol.

De bestaande dagelijkse retentionjob faalde op 4 december aantoonbaar met
`ENOTFOUND` voor de oude productie-API. De hostrunner werkt dus wel; een
gezonde frontend of geslaagde checkout bewijst geen bereikbare database.
