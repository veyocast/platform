# VeyoCast MVP Plan

S320 vervangt menselijke wachtwoordlogin door zescijferige Supabase e-mailcodes.
Registratie, uitnodigingen, native Control en serverautorisatie volgen dezelfde
regel; tenantrechten en beheerders-MFA blijven intact. Ownership en gates staan
in prompts/sprints/S320-email-otp-only.md. Productiecutover blijft gecontroleerd.

S319 bouwt de expliciet goedgekeurde lege productie onder Duindorpdoet op.
De vier publieke productie-instellingen vervangen geen private servercredentials.
Oude projecten, staging en gedeelde lokale gegevens blijven intact; cutover volgt
pas na schema-/RLS-/Auth-/runtimebewijs en normale same-SHA-releasegates.
Zie `docs/deployment/s319-duindorpdoet-production.md`.

S317 bouwt de standaard-uit Control-agent met echte domeinservices, onveranderlijk
backendakkoord, gedeeltelijke receipts, privébijlagen/TUS, officiële server-side
beeldgeneratie, AAL2-platformconfiguratie en verzoekniveau-verbruiksregistratie.
Zie docs/s317-control-agent.md voor de exacte gekoppelde acties en grenzen.
Geen sleutel/tenantactivatie of live-providerclaim; normale volledige gates en
same-SHA staging/productie blijven verplicht. Gedeelde lokale gegevens blijven
intact; schone migratiereconstructie en SQL-proeven gebruiken een eigen testdatabase.

S316 volledige CI-vervolg: de onnodige Next Link-afhankelijkheid in de gedeelde
picker is verwijderd en twee bestaande chooser-locators zijn naar de bewuste
Media-dialoog bijgewerkt. De twaalf originele rode LED/Sportlink/Menu-gevallen
zijn 12/12 groen zonder versoepelde asserties; nieuwe exacte-head-CI blijft nodig.

S316 scheidt de expliciete schermthema’s van tenant Media en verwijdert de
automatische eerste-fotoselectie. Eén gedeelde, toegankelijke picker behoudt
historische referenties en werkt ook met AI uit. Geen datamigratie of Playerdelta;
zie `docs/s316-explicit-media-background.md`. De Control-agent uit dezelfde
bijlage wordt afzonderlijk ontwikkeld onder S317; geen voortijdige activatie.

S315 analyseert en verbetert de werkelijke verversings- en databaseketen op basis
van productielogs en queryprofielen. Geen blinde pollversnelling, mutable release
of gedeelde authenticatiecache. Ownership en meetgrenzen staan in
`prompts/sprints/S315-performance-refresh.md`.
Een aanvullende mobiele blogmeting leidt tot een gerichte preload van de
bestaande CSS-hero, zonder visuele of publicatiecachewijziging.

S312 herstelt de daadwerkelijk op productie aangetoonde Menu-completionfout:
een exact bevroren immutable providerlogo werd ten onrechte uitsluitend tegen
tenant Media gevalideerd. Eén forwardmigration en gerichte SQL-regressies
bewaren checksum-/tenant-/leasegrenzen en bewijzen echte versieactivering.
Zie `docs/s312-menu-provider-logo-publication.md`; normale gates/uitrol blijven
verplicht, concepten worden niet blind opnieuw gepubliceerd.

De aanvullende echte-hash-tegenproef toont dat de gedeelde retry dezelfde
terminale failed snapshot hergebruikt. Dezelfde forwardmigration bewaart die
historie en volgt nu deterministische pogingidentiteiten onder dezelfde versie,
geserialiseerd per slide. De versie-regressie gebruikt voortaan de werkelijke
inhoudshash en bewaakt herhaalde en opeenvolgende retries.

De gebruiker bevestigt expliciet de specifieke klant-retry en een gedeelde,
GPG-geverifieerde HTTPS-mirrorfallback in alleen de drie CI-gateworkflows.
Alle fonts/dependencies/tests en deploymentguards blijven verplicht; geen
sleutelimport of wijziging van secrets, omgevingen, DNS of VPS-runners.

S311 volgt de expliciet goedgekeurde gerichte Worker-imageoptimalisatie na
twee echte staging-ENOSPC's. Alleen de bevroren geïnstalleerde runtimegraph en
renderassets gaan naar de Workerimage; volledige native containercontroles
blijven verplicht. Geen deployworkflow/secrets/SQL/dependency-delta. Zie
`docs/s311-worker-runtime-image.md`.

De aanvullende brede releaseautorisatie omvat nu ook eenmaal voorbereide en
byte-/poginggebonden volledige Player-fixtures, betrouwbare CI-reruns en een
fail-closed bouwruimtereserve met uitsluitend veilige ongebruikte-cacheopruiming.
205 gerichte infrastructuurproeven zijn groen; alle finale hostedgates en normale
staging-/productiepromotie blijven vereist. Andere VPS-projecten/data blijven intact.

S310 vermindert de seriële Player-CI-wachttijd met vier originele-case-shards
en een verplichte volledige closurecontrole, met behoud van procesisolatie en
alle tests. De gebruiker autoriseert de Player-jobgrens 105→135 minuten én
vraagt daadwerkelijke versnelling. De lopende S309-release en deployworkflows
blijven intact; zie `docs/s310-ci-player-shards.md`.

S309 voegt de drie expliciet gekozen OnzeTrots RSS-indelingen toe aan de bestaande
Sync-keten, met behoud van historische slides en echte artikel-/uitgeversidentiteit.
De gebruiker autoriseert commit/push/main/staging/productie voor deze wijziging en
de voorafgaande menu-/playlist-hotfix. Zie `docs/s309-rss-layouts-release.md`.

S303 herstelt de vastgelopen Actions-deploywachtrij na afgewezen annulering,
native heraanvraag en gesloten Supportticket4979898. Eén vaste nieuwe
concurrencygroep blijft gedeeld door alle vijf bestaande muterende workflows.
De enige achterblijvende oude push wordt vóór build/deploy door de bestaande
actuele-maincontrole afgewezen. Oude handmatige workflowversies worden niet
herstart. Normale CI, staging, immutable images en productiechecks blijven
leidend; zie `docs/deployment/s303-deploy-concurrency-cutover.md`.

S296–S301 voeren de overdracht van 9 november 2026 uit: gedeelde schermstatus,
één Content-ingang, uitlegbare effectieve planning, volledige sponsortotalen,
een optionele Wedstrijddagwerkplek en gecontroleerde seizoenswissel. De gebruiker
heeft daarna staging én productie gevraagd. Ownership, afhankelijkheden,
acceptatie en herstel staan in `docs/s296-s301-overdracht-2026-11-09.md`.

De afzonderlijke S300-opvolgfix herstelt vroeg beëindigde menuvensters en de
causale afleverstatus van **Weer beschikbaar**. Twee echte gebouwde Playerproeven
en de database-tegenproef zijn rood op27238. Alleen een passend geverifieerd en
zichtbaar herstelbeeld mag de nieuwe actie bevestigen. PR330 blijft als bestaande
integratie bevroren; productie wacht ook op deze fix en haar eigen normale gates.
Zie `docs/s300-available-restoration.md`.

S295 herstelt Sportlink-uitslagwaarnemingen, de afzonderlijke pouleuitslagen
binnen Onze wedstrijddag en conditionele manifestcontrole bij iedere echte
dynamische afspeelbeurt. Bronleases, immutable publicaties, geverifieerde LKG en
natuurlijke grenzen blijven leidend. Uitvoering en bewijsgrenzen staan in
`docs/s295-sportlink-playback-refresh.md`.

S294 herstelt de bij een echte RSS-datarefresh gevonden ontbrekende asset-
overdracht. Initiële en actuele Source-payloads delen de bestaande begrensde
collector; onvolledige metadata activeert geen uitgeklede kandidaat.
De lokale voorbereidingsidentiteit omvat de assetchecksums ook bij dezelfde
datahash; de bestaande één-item Source-klok herstart elke afspeeliteratie. Zie
`docs/s294-rss-refresh-assets.md`. Productie volgt pas na deze aanvullende
gates en stagingverificatie, met behoud van de afzonderlijke S293-correcties.

S293 sluit tijdens de echte S292-stagingcanary gevonden Menu-metadatachurn,
de bevestigde Sportlink-observatiechurn en de onterechte Source-postereis op
begrensde legacy-Menu-PNG-upload. Protocol 2 houdt bekende observatiemetadata
buiten data- en snapshotidentiteit;
echte feiten en historische v1-hashes behouden hun betekenis. Zie
`docs/s293-menu-observation-stability.md`; productiepromotie volgt pas na de
nieuwe gates en canary.

S292 herstelt de live bevestigde RSS-completiongrens, verjaardagsbinding en
matchday-teamselectie. Het onafhankelijke Source DOM-protocol 2 gebruikt de
bestaande Source- én MenuDocument/widgetrenderer, eigen lichte queue, gecontroleerde originele assets en
zichtbare-framebevestiging; legacy en expliciete exports blijven begrensd.
Verificatie en normale staging-/productiepromotie worden per exacte SHA
vastgelegd in `docs/s292-dom-ready-recovery.md`.

S291 voert de expliciete font-/RSS-/Sportlink-opdracht van 24 oktober uit.
Actuele OnzeTrots-ontwerpen gebruiken Barlow Condensed Black 900, een veilige
RSS-compositie met artikelbeeld, QR en leverancierfooter, opgeslagen thuis-/uitkeuze
en instelbare welkomperiode met lege-slide-skip. De nieuwe bewerkbare revisie
`onzetrots-20261024` / Menu `v10-barlow-*` gaat via normale revisies en dezelfde
preview/export/Player-keten. Oude immutable output blijft behouden. Zie
`docs/s291-onzetrots-consistency.md` voor onderzoek, integratiekaart en bewijs.
De onderstaande Rubik-/Marker-afspraken beschrijven historische revisies.

S290 brengt de actuele OnzeTrots-layout naar Twelve/Menu Studio, herstelt het
oorspronkelijke Permanent Marker-headerfont en laat de playlist de actuele
eigen bron opnieuw lezen en een opgeslagen gewijzigd menu bewust voorbereiden.
Historische output blijft behouden; prijzen gaan eerst naar het concept.
Zie `docs/s290-studio-templates-refresh.md` en het eigen sprintprompt voor
bewijs, grenzen en de geautoriseerde staging-/productiepromotie.

S287 herstelt de opslagcontrole achter geslaagde Sportlink-previews: alle
clubteams vereisen in getypeerde Sync geen kunstmatig hoofdteam, en bestaande
contextgebonden Sync-families kunnen hun gecontroleerde selectie bewaren.
Zie `docs/s287-connected-create-recovery.md`; normale staging/productie is
geautoriseerd, bestaande data en publicaties blijven behouden.

S286 brengt de goedgekeurde OnzeTrots-v9-eindlayout, behouden v7-entree en contextregel +30% in dezelfde
actieve Sync-preview/export/Player-keten als S285. Nieuwe documenten krijgen
een expliciete nieuwe rendereridentiteit, bewerkbare subtitel/titel met Rubik Distressed en
opgeslagen bezoekersschaal. Historische presentaties blijven renderbaar.
Zie `prompts/sprints/S286-onzetrots-v9.md` voor ownership, gates en de door
de gebruiker geautoriseerde normale staging-/productiepromotie.

S285 integreert de goedgekeurde OnzeTrots-collectie met 36 families en een
expliciete nieuwe rendereridentiteit in de actieve Sync-preview/export/Player.
Bron, ownership, rijke contracten, deterministische motion en bewijsstatus staan
in `docs/s285-onzetrots-approved-slides.md` en het eigen sprintprompt.
PR #310 bevat de implementatie, native referentiebeelden en echte motionframes.
De normale checks bij de exacte PR-commit bepalen de integratieacceptatie;
staging volgt vervolgens de bestaande immutable main-pipeline.

S231 maakt rawmedia via de gekozen Source-editor bewerkbaar als eigen
immutable media-ontwerp, met logische kopieën, expliciet vastgezette
playlistversies en geverifieerde offline achtergrondmedia. Zie
`docs/s231-media-content-frames.md` en het eigen sprintprompt voor ownership,
databehoud, herstel en concrete acceptatiegrenzen.

S227 sluit de native Sync-documentkoppeling, actor/tenant/projectherstel en echte
MFA af via een afzonderlijke V3 API. De lokale diensten-/bundelbewijzen staan in
`docs/sync-v1-rebuild/NATIVE-CONTROL.md`; integratie volgt de S226-webrelease.

S226 volgt de actuele opdracht voor de volledige Sync V1-rebuild. Zie
`execution/PLAN.md` en `prompts/sprints/S226-sync-v1-rebuild.md`. Deze opdracht
behoudt bestaande data, identiteiten, publicaties en migratiehistorie. De
hieronder beschreven historische S211-reset is geen toestemming voor een
nieuwe database-cutover. Fysieke acceptatie en SendGrid-configuratie zijn door
de gebruiker uitgesteld; functionele en visuele pariteit blijven expliciete
uitvoeringsgates.

S222 herstelt MP4-verwerking na een geslaagde upload met een eindig
duurafhankelijk transcodebudget en een bijpassende mediajoblease. Bestaande
bronnen kunnen opnieuw worden verwerkt zonder upload; media-, tenant- en
publicatievalidatie blijven behouden. Zie `docs/s222-video-processing-budget.md`.

S219 verwijdert de twee vaste hulpteksten uit Menu Studio-menukaarten en zet
de clubslogan vast in de uiterste linkeronderhoek van het slidecanvas. Zie
`docs/s219-menu-copy-footer-hotfix.md`.

S218 maakt opgeslagen Studio-documenten zonder export zichtbaar in één
slidebibliotheek, brengt menu’s onder Menu Studio en gebruikt dezelfde HTML/CSS-
renderer in preview, Player en compatibiliteitscapture. Nieuwe wizards bewaren
een ontwerp; playlists worden op één plek opgebouwd en gepubliceerd. Zie
`docs/s218-library-player-live-recovery.md`.

S217 herstelt de Clubverhaal-slidebibliotheek, uploadbevestigingen en de
productie-Player-serverrenderer. De echte Next-build wordt als regressiegrens
getest; uploads in verwerking en mislukte uploads blijven zichtbaar. Zie
`docs/s217-clubverhaal-media-release-recovery.md`.

S216 herstelt de visuele pariteit van Menu Studio-widgets met het oorspronkelijke
OnzeTrots v17 Studio-template. Clubkop, bronfonts/achtergrond, informatievlak en
categoriebanen komen uit dezelfde renderer; widgetauthoring blijft behouden.
Zie `docs/s216-menu-studio-visual-parity.md`.

S214 herstelt het opslaan van OnzeTrots v17-templates door de exacte v17-
renderer/source-identiteit door alle databasegrenzen te voeren. Studio gebruikt
één shellkop en een compacte templatekeuzelijst met één contain-geschaalde
preview voor mobiel en desktop. De database-eerst providerdatastroom, immutable
publicaties, RLS en v11-compatibiliteit blijven behouden. Zie
`prompts/sprints/S214-studio-template-picker-fix.md` en
`docs/s214-studio-template-picker-fix.md`.

S213 integreert de actuele Sites-v17-presentatie rechtstreeks uit broncommit
`6800bc858436ba0843eaea89b682cd5b43c3521d`. Nieuwe Studio- en providerdrafts
gebruiken één gedeeld contract en één renderer in Control, playlistpreview,
moderne Player en Static LG. Alle slides worden breedte- én hoogtegebonden in de
viewport geschaald; de bestaande database-eerst bronrefresh, immutable
publicatie, retentie en last-known-good blijven ongewijzigd. Zie
`prompts/sprints/S213-sites-v17-source-integration.md` en
`docs/sites-v17-source-integration.md`.

S212 herstelt de laatste Sportlink-live-datasets na de schone productiecutover.
Sportlink geeft voor een deel van de artikelen geldige JSON terug met een
ontbrekende of onjuiste media-typeheader. De serverclient leest de al begrensde
response daarom eerst en accepteert haar uitsluitend wanneer JSON-parsing
slaagt; werkelijke HTML en corrupte JSON blijven gesloten. Zie
`prompts/sprints/S212-sportlink-provider-media-type.md`.

S211 voerde de goedgekeurde schone Supabase-productiecutover uit. Alleen de
minimale tenant-, beheer-, scherm- en integratieconfiguratie wordt opnieuw
opgebouwd; playlists, releases, dynamische slides, Studio-ontwerpen, media en
Storage-objecten gaan niet mee. Players worden opnieuw gekoppeld. De bestaande
referentieveilige versiepruner en de live-datagrens voorkomen dat nieuwe
publicaties of slideversies zich door Sportlink/RSS-refreshes opstapelen. Zie
`prompts/sprints/S211-clean-database-cutover.md` en
`docs/deployment/s210-clean-database-cutover.md`.

S191 voert de volledige exacte Sites-v11-overdracht uit op de actuele
productieruntime. De scope, gerichte canon-delta en alle oorspronkelijke
matrixrecords staan in `docs/sites-v11-overname/`; de uitvoeringsopdracht staat
in `prompts/sprints/S191-sites-exact-transfer.md`.
De actuele lokale gates en oorspronkelijke acceptance zijn met concrete readbacks
afgesloten; fysieke apparaatproeven en ontbrekende browser-IDB-input blijven
expliciet afzonderlijk geregistreerd. De PR bewaart daarna de echte CI- en
staging/productionpromotie van dezelfde immutable SHA.

S288 verbindt bestaande RSS-feeds met de gekoppelde nieuwswizard en het
playlistfilter Nieuws & RSS. Een expliciete keuze van nieuwste artikelen,
behouden opdrachtjournals en bewezen pixelgelijke stilstaand-framehergebruik
maken de echte bron/export/playlistketen bruikbaar. Zie
`prompts/sprints/S288-rss-playlist-flow.md` en `docs/s288-rss-playlist-flow.md`.

## Werkmodus

VeyoCast wordt lokaal gebouwd met Codex in geïsoleerde Git-worktrees. GitHub blijft de bron van waarheid. Elke taak krijgt:

- één branch;
- één primaire writer-agent;
- duidelijke path ownership;
- lokale gates;
- review;
- PR.

S289 herstelt verborgen product-, prijs-, team- en sponsortabellen door de
botsende gedeelde `ad-table`-klasse te vervangen. De bestaande filterregel blijft
actief in de regressieproef. Zie `prompts/sprints/S289-visible-product-catalog.md`
en `docs/s289-visible-product-catalog.md`.

## MVP-doel

De MVP is pilot-ready wanneer:

- multi-tenant auth en RLS bewezen zijn;
- platformadmin en tenantadmin de kernflows kunnen uitvoeren;
- media upload en processing werken voor afbeeldingen en MP4/H.264-video;
- playlists als concept bewerkbaar zijn;
- publiceren één actuele configuratie aanwijst, met immutable revisies voor echte wijzigingen;
- schermen en player-devices via pairing worden gekoppeld;
- player online en offline fullscreen speelt;
- alleen de nieuwste opdracht atomisch wordt voorbereid en bij een natuurlijke slidegrens geactiveerd;
- live brondata onafhankelijk van gepubliceerde configuraties verversen;
- player na netwerkverlies, herstart en corrupt pending asset blijft functioneren;
- designcanon zichtbaar is toegepast;
- launchgates groen zijn.

## Sprintoverzicht

| Sprint | Naam | Resultaat |
|---|---|---|
| S00 | Canon, repo en lokale runtime | Monorepo, docs, gates, lokale scripts |
| S01 | Design system foundation | Tokens, UI-package, Storybook, placeholder assets |
| S02 | Auth, tenancy, roles en RLS | Supabase schema, RLS, memberships, tests |
| S03 | Platform en tenant shell | Control app shell, rollen, dashboards |
| S04 | Media upload en processing | Storage, media assets, uploadqueue, worker shell |
| S05 | Playlists en release model | Drafts, playlist items, immutable releases |
| S06 | Screens, devices en pairing | Schermen, player devices, pairingflow |
| S07 | Online player playback | Manifest fetch, image/video loop |
| S08 | Offline cache en atomic updates | Cache, IndexedDB, verification, fallback |
| S09 | Control dashboard polish | Media/playlist/screen UX volgens canon |
| S10 | Marketing shell en landingpage | VeyoCast homepage en SEO-basics |
| S11 | Security, accessibility en reliability gates | RLS, axe, Playwright, player reliability |
| S11-B | Enterprise Control UX | Operational app shell, resource workflows and responsive Control QA |
| S12 | Pilot-ready local MVP | End-to-end local pilot, docs, release checklist |
| S13 | LG webOS capability hardening | Device Lab, watchdog en fysiek testprotocol |
| S14 | Playback- en mediareadiness | Periodieke sync, veilige cache-GC en uitvoerbare MP4-workerqueue |
| S15 | LG-koppelklaar hosted product | Echte schermvloot/pairing en reproduceerbare Docker/Caddy-deployment |
| S16 | Control authoring MVP | Live media, playlists, instellingen en mixed-media publicatie |
| S17 | VPS staging en production | Gescheiden Compose-stacks, self-hosted runners en Supabase-migratiedeployment |
| S18 | VeyoCast-rebrand | Productnaam, namespaces, assets, bestaande data en canon veilig overzetten |
| S19 | VPS deployment finalization | Immutable main → staging → approval → production met host-Caddy, rootless Docker en veilige rollback |

## Uitgebreid programma na S19

De volledige uitvoeringsscope, werkpakketten, securityvoorwaarden, UX-journeys,
tests en exitcriteria staan in
[`docs/canon-alignment-product-roadmap.md`](docs/canon-alignment-product-roadmap.md).

| Sprint | Naam | Resultaat |
|---|---|---|
| S20 | Canon en application boundaries | Eén VeyoCast-canon, contracts/domain/auth-packages en toetsbare dependencyrichting |
| S21 | Identity, tenantcontext, capabilities en MFA | Expliciete tenantselectie, centrale capabilities, AAL2 en statusafdwinging |
| S22 | Platform lifecycle en teambeheer | Complete tenantprovisioning, lifecycle, limieten, invitations en rollen |
| S23 | Control UX-fundering | Nieuwe informatiearchitectuur, shared UI, responsive shell en resourcepatronen |
| S24 | Media workspace | Gepagineerde lijst/raster en inspector, veilige TUS-resume, processingherstel en asset→draft→release→scherm-gebruik |
| S25 | Playlist Studio | Gescheiden editor, optimistic concurrency en centrale publicatiegereedheid |
| S26 | Release Center | Releasehistorie, vergelijking, impactanalyse, schermpreflight en guided publish |
| S27 | Schermvloot en onboarding | Transactionele screen lifecycle inclusief veilige deactivatie/verwijdering, pairingjourney, detail en devicebeheer |
| S28 | Operationeel dashboard | Actie-inbox, echte globale search, onboardingchecklist en contextuele help |
| S29 | Production operations | Worker deployment, observability, SLO's, alerts, restore en veilige supportbundle |
| S30 | Pilot RC gate | Live critical journey, 24-uurs soak, fysieke LG-, security-, a11y- en DR-gates |
| S30-K | Control calmness en workspacejourneys | Actie-eerst Control, consistente overlays, thema/dichtheid, veilige playlistduplicatie en rustige mobiele flows |
| S31 | Publisher-backoffice canon | Rustige responsive Publisher-shell, visuele resourceworkspaces, guarded authoring, autosave, persoonlijke views, bulkacties en tenanttemplates |
| S31-B | Configureerbare authoring en toegang | Bewerkbare playlisttemplates, tenant-beheerde custom werkrollen en compacte enterprise-density |
| S32 | Groepen en planning | Schermgroepen, immutable target snapshots, timezone/DST-veilige schedules, conflictanalyse en offline-safe dayparting |
| S33 | Integration framework | Server-only adapters, syncjobs en immutable offline widgetsnapshots |
| S34 | Provider discovery | Official-only Sportlink/Twelve go/no-go en uitsluitend goedgekeurde POC's |
| S35 | Billing | Mollie, reconciliation en scherm-entitlements zonder offline blackout |
| S36 | Advertentienetwerk | Optionele deterministische ads, proof en revenue share na legal/product GO |
| S37 | Researchhorizon | Begrensde go/no-go discovery voor AI, wrappers, LAN relay en latere opties |
| S38 | Pixelperfect marketing en SEO | Volledige Nederlandse routematrix, premium responsive homepage, veilige claims, crawlbare SEO-templates en visuele bewijsvoering |
| S40 | VeyoCast Studio | Tenantveilige visuele authoring, versioned ontwerpen, deterministische PNG/MP4-rendering en integratie met de bestaande mediabibliotheek |
| S41 | Launch platform operations | Android TV-form-factorartifact binnen één Play-app, Excel-productcatalogus, Slack-alerting, retention/deletion-governance, storageback-up en supportdesk |
| S42 | LG webOS Signage IPK | Dunne installeerbare LG-shell rond de bestaande hosted Player, met begrensd herstel, reproduceerbare IPK, CI-inspectie en expliciete fysieke hardwaregates |
| S44 | LG webOS launch recovery | Officiële genormaliseerde 1.0.1-IPK's, zelfstandige smoketest, zichtbare opstartdiagnostiek en exact 43UL3J-EP-testprotocol |
| S45 | LG IPK-installatieforensics | Bevries geweigerde productie 1.0.1, bewijs download- en packageprovenance, herstel de ongewijzigde Signage-envelope en publiceer uitsluitend immutable smoketest 1.0.2 |
| S46 | Device compatibility en playback-hardening | Algemene Android-compatibiliteit binair bewaken, mobiele Play-track herstellen en native video-startoverlays onderdrukken zonder kiosk- of overlaypermissies |
| S47 | Schermautomatisering | Per-scherm bedrijfstijden, capability-aware Control, inexacte lokale Androidstart, schedule-aware keep-awake en eerlijke HDMI-CEC-diagnostiek |
| S50 | Atelier Ivory Control en Studio | Definitieve semantische light/dark-interface, responsive shell, kernworkspaces, beide editors en visuele bewijsvoering |
| S51 | Vaste dynamische slides | Platformtemplates, tenant product/RSS-bronnen, veilige immutable PNG-snapshots en bestaande offline Playerreleaseketen |
| S52 | Control floating overlays | Portaled overflowmenu’s, viewport collision handling en clippingvrije focus/menuweergave |
| S53 | Android- en LG herstelbetrouwbaarheid | Officiële Android-app herkent dezelfde installation na herinstallatie, verifieert boot-/updatestarts en opent Play-updatebeheer; standalone LG-recovery maakt vóór redirect aantoonbaar een nieuwe code |
| S54 | Sportlink Club.Dataservice | Tenantveilige server-only Sportlink-data, lease-based synchronisatie, vaste sportslides en immutable offline Playeroutput |
| S55 | VeyoCast Control Mobile | Native Android-first beheerapp met veilige mobiele API, offlinekern en afzonderlijke Play-publicatieketen |
| S61 | LG herstelcode-handoff | Canonieke timestamps en claim-bevestigde standalone recovery voorkomen dat oude webOS-clients een voorbereide code verliezen en opnieuw rate-limiten |
| S62 | LG release-playback | webOS-veilige playback uit geverifieerde cachebytes, niet-destructieve clientfallback en staande Control-mediapreview |
| S63 | Media-upload en LG native videostreaming | Begrensde individuele afbeeldinguploads en native HTTP-rangevideo op LG met geverifieerde offlinefallback |
| S64 | Uploadtransport en media-accessvernieuwing | Afbeeldingen omzeilen Server Actions via een begrensde same-origin API en actieve Players vernieuwen verlopen signed media-toegang zonder release- of koppelverlies |
| S65 | Portrait-afbeeldingsoriëntatie | Afbeeldingsuploads registreren betrouwbare PNG/JPEG/WebP-afmetingen inclusief EXIF-rotatie en Control/Player behouden portraitgeometrie zonder bestaande uploads te breken |
| S66 | Productie-workerreadiness | De deployment bevestigt media-workerreadiness via de directe probe of een exact aan image, omgeving en revisie gebonden Docker-healthcheck |
| S67 | Releasegebonden workerheartbeat | Een recente echte queuepoll bewijst workerreadiness ook wanneer uitsluitend de lokale TCP-route in de productiecontainer faalt |
| S79 | Veilige mediaverwijdering | Video en afbeelding vanuit Media transactioneel archiveren met expliciete conceptimpact |
| S81 | Begeleide slide- en mediabeheerflow | Dynamische slides in afzonderlijke gevalideerde stappen maken en mediaverwijdering direct vindbaar en herstelbaar maken |
| S82 | Sportlink-lease en Europese tenanttijd | Langdurige Sportlink-syncs met lease-heartbeat en direct herstel uitvoeren; Control en sportslides expliciet in Amsterdam-, Brussel- of Parijstijd tonen |
| S83 | Veilige RSS-compatibiliteit | Gewone nieuwspagina’s begrensd naar hun gedeclareerde feed laten doorverwijzen en legacy RSS-doctypes inert negeren zonder entityresolutie of SSRF-versoepeling |
| S84 | HTML/CSS dynamische slides | Menu, nieuws en Sportlink als locked responsive Player-templates met paging, varianten en een immutable PNG-fallback tonen |
| S85 | Portrait RSS-nieuwsslider | Eén configureerbare staande HTML/CSS-nieuwsslider met lokale leverancier- en artikelmedia |
| S86 | Landscape RSS en Sportlink-herstel | Beide nieuwsoriëntaties animeren met tenantkleur, als dynamische playlistcontent publiceren en Sportlink volledig herstellen |
| S87 | LG Legacy lokale releaseketen | Afbeeldingen en video vooraf downloaden, verifiëren en lokaal afspelen; ongewijzigde releases uitsluitend conditioneel controleren en zonder zwart frame wisselen |
| S89 | Sportlink team- en competitiecontext | Teamsync dedupliceren en wedstrijdslides tenantveilig op team, competitie, beker of fase filteren |
| S90 | Sportlink standseizoenen en clubeditie | Standen op team, competitie en seizoen selecteren, historie behouden, vijfminutensync aanbieden en portrait/landscape als locked HTML/CSS tonen |
| S91 | Editorial Arena | Eén capability-gated HTML/CSS-thema voor alle volledig ondersteunde dynamische databronnen, met vier vaste canvasvarianten, tenantkleur, motion en veilige immutable fallback |
| S92 | LG HTML/CSS-renderdiagnose | Zelfstandige TV-diagnose met de echte legacy stylesheet en compatibele fullscreenpositionering, zonder playerdata te wijzigen |
| S93 | LG pairing bij klokafwijking | Pending pairing server-authoritatief behouden zodat een voorlopende TV-klok geen codecarrousel en rate-limit veroorzaakt |
| S94 | LG dynamische slide-viewportfit | Alle Editorial Arena-slides op hun vaste portrait- of landscapecanvas proportioneel binnen iedere LG-viewport tonen, met 16:9-nieuwsbeeld en passende titels |
| S95 | RSS-nieuws leesbaarheid en beeldfit | Lange nieuwstitels harmoniseren, intro/metadata leesbaar positioneren en RSS-beelden zonder vergroting of dubbele crop binnen het 16:9-vlak tonen |
| S96 | Automatische dynamische livevernieuwing | RSS iedere vijf minuten controleren, ongewijzigde feeds dedupliceren, gewijzigde latest-slides atomisch als nieuwe immutable release uitrollen en Playercode op een veilige grens verversen |
| S119 | Unified Studio en Sportlink bulkslides | Eén Studio-startpunt, transactionele team × blueprint-wizard, volledige pouleprogramma/-uitslagen en configureerbare bezoeker-/scheidsrechteraankomstslides met immutable snapshots |
| S98 | Data-aware Sportlink-slidewizard | Echte Player-preview uit de canonieke snapshotbuilder, alleen renderbare team-/competitie-/seizoenopties, preflight en datakwaliteit zonder providercalls of mutable previews |
| S99 | Inhoudsgestuurde dynamische publicatie | Eén Sportlink-revisie per sync, stabiele inhoudshashes, hergebruikte fallbackassets en alleen een nieuwe immutable release wanneer zichtbare Playerinhoud wijzigt |
| S100 | Leesbare Editorial slides en clientgebonden Sportlink-keuze | Nieuws/standen op afstand leesbaar en schermvullend tonen, RSS-artikelen canoniek dedupliceren, uitsluitend teams van de Sportlink-client aanbieden en het officiële clublogo lokaal in releases opnemen |
| S101 | Editorial logo- en headerafwerking | Sportlink-teamlogo's server-side als offline release-assets tonen, het eigen clublogo als tenantfallback gebruiken en Editorial headers/nieuws-QR vereenvoudigen |
| S104 | Editorial Arena authoring completion | Volledige light/dark-tokenauthoring, focal points, handmatige prijskolommen, gedeelde React-DOM-thumbnails en een vaste 48-cellen-regressiematrix |
| S115 | Sponsor Hub | Tenantveilige sponsoroperatie met vier-ogen-campagnes, semantische posities, immutable offline sponsorplannen en devicegebonden Proof of Play |
| S116 | Menu Studio portrait save hotfix | De gekozen staande of liggende schermstand bepaalt atomisch het opgeslagen template, concept en de volgende immutable snapshot |
| S117 | Menu Studio authoring-UX hotfix | Productgroepbewerking duidelijk afsluitbaar maken, korte portraitmenu's bovenaan verankeren en de menunaam zichtbaar én resourcebreed bewerkbaar maken |
| S118 | LG Menu Studio portrait hotfix | Menu Studio v2 op LG Legacy met dezelfde éénkoloms portraitzones, bovenuitlijning en leesbare maatvoering als de gedeelde renderer tonen |
| S120 | Menu Studio bibliotheek- en portrait-UX | Preview bovenaan verankeren, categorieën en media via modale pickers toevoegen, producten alfabetisch filterbaar maken, vrije groepsinvoer optioneel houden en één of twee portraitkolommen expliciet kiezen |
| S121 | Dynamische slides schermvullend | Gelijk georiënteerde dynamische slides zonder letterboxing over de volledige viewport tonen en de Menu Studio-preview exact in het gekozen canvasformaat weergeven |
| S122 | Dynamic slide versioning, thema en Sportlink-wizard | Eén logische menu-/Sportlink-slide met immutable ontwerpversies, creation-default thema per tenant, gedeelde visuele themakiezer en een overzichtelijke vijfstaps bulkflow |
| S123 | Vector v2 — Living Venue OS | Productfamiliebrede premium upgrade met compatibele design-systemlaag, echte nieuwe feature-domeinen achter flags, billing/entitlements en volledige release-evidence |
| S128 | Dynamische Sportlink-verjaardagen | Dagelijkse 21-dagensnapshot, exacte team-/rolverrijking, private geboortejaarimport, premium wizard/renderer, LKG/offline skipgedrag en tenantveilige uitrol |
| S129 | Thuiswedstrijdgebonden bezoekerswelkomstscherm | Alleen bezoekers van expliciete thuiswedstrijden tonen, een responsief 1–4-raster gebruiken en het gevalideerde uitteamlogo offline-safe in kaart en achtergrond verwerken |
| S132 | LED Scores realtime Goal Alert | Default-off read-only scoreconnector, immutable Studio-alerts, many-to-many targeting en device-geauthenticeerde realtime Playeroverlay zonder de offline releaseketen te wijzigen |
| S133 | Sportlink providerasset-sync hotfix | De foutieve v4-padvalidatie forward-only herstellen, service-role-only completion end-to-end bewijzen en via de bestaande VPS-releaseflow veilig uitrollen |
| S134 | Sportlink verjaardag-teamfilter hotfix | De officiële dubbele teamreferentie inclusief `-1`-sentinel valideren en versturen, zodat de dagelijkse publieke-personensync niet meer op providerfout 4002 stopt |
| S135 | LED Scores service-role-boundary hotfix | Het nieuwe server-only workerbackend expliciet in de fail-closed secretgrens registreren en daarna dezelfde volledige VPS-release opnieuw bewijzen |
| S136 | Sportlink pouleslides en aankomstvenster | Eigen uitslagen via teamcode aan de juiste poule koppelen, poulestand-/uitslagtekst 50% vergroten en de aankomstperiode als minuten, uren of dagen tot 42 dagen invoerbaar maken |
| S137 | Sportlink verjaardagsnormalisatie hotfix | Drieletterige Nederlandse providermaanden veilig verwerken en een niet-lege providerrespons die tot nul verjaardagen normaliseert vóór databasecompletion fail-closed stoppen |
| S139 | LED Scores feature-rollout recovery | De verborgen Vector-only allowlist herstellen en tenantvrijgave via revision-, idempotency-, audit- en kill-switchveilige v2-command voor uitsluitend het gekozen cohort laten verlopen |
| S140 | LED Scores Playerbetrouwbaarheid en afleverbewijs | Moderne Players na een tijdelijk uitgeschakelde feature opnieuw laten verbinden, LG Legacy dezelfde device-geauthenticeerde Goal Alert laten tonen en Control per doelscherm de echte ontvangst-/renderuitkomst laten verklaren |
| S141 | LED Scores live wedstrijdervaring | Een echte live tussenstandslide combineren met goal-, opstellings-, start-, rust- en eindoverlays, stabiele speleridentiteit, veilige fotoverrijking en één premium responsive Studioflow |
| S144 | FieldFlow productplatform en slide-output | De complete marketing-, Control-, Publisher-, Studio-, mobile-, platform- en beheerervaring herontwerpen en tegelijk alle dynamische slides via één compatibele FieldFlow-outputketen naar moderne en statische LG-Players brengen |
| S145 | FieldFlow v1.6 releasecorrectie | De visueel afgekeurde S144-uitvoering vervangen door de vijf laatst aangeleverde leidende referenties voor Overzicht, Planning, Schermen, Studio en Marketing, zonder security-, RLS-, locked-asset-, toegankelijkheids-, immutable-release- of Player/offlinegrenzen te verlagen |
| S146 | Studio- en Publisherrecovery | Sportlink-welkomstcontent als één gekoppeld meerteamscomponent beheren, scherm- en releasekeuzes bounded én gepagineerd laden, automatische dynamische releases coalescen met Player-backpressure en monotone provenance, publicatiedoelen bij gedegradeerde telemetry behouden en overige Control-routes naar FieldFlow herstellen |
| S148 | Instelbare slidekleuren en leesgradient | Alle semantische light/dark-kleuren in de nieuwsslidewizard instelbaar maken, opgeslagen tokenkaarten in moderne en Static LG-playback respecteren en de fullscreen-gradient neutraal donker achter tekst renderen |
| S149 | Centrale tenantstijl en volledige poulevensters | De FieldFlow-kleuren uit afzonderlijke slides naar één tenantbrede Settings-editor verplaatsen en pouleprogramma/-uitslagen voor thuis, uit en overige pouleteams samenstellen |
| S150 | Rustige bezoekerswelkomstkaart | Bezoekerswelkomstslides vastzetten op twee halve slots, drie relevante regels, een 30%-logoachtergrond en een groot logo op wit in moderne en Static LG-playback |
| S151 | Gedeelde dropdown-multiselect | Eén zoekbare tokengebaseerde meerkeuzecontrol delen voor compacte team-, scherm-, groep- en rolselecties, zonder operationele preflight-, permission-, volgorde- of tabelbulkcontext te verbergen |
| S152 | Theme-editor en opslagherstel | De centrale tenantstijl professioneel en responsive maken en opslaan herstellen wanneer historische Menu Studio-content opnieuw wordt gerenderd |
| S154 | Eigen clubwedstrijden en thuis-/uitfilter | Clubprogramma en clubuitslagen strikt tot tenant-eigen teams beperken, per slide thuis/uit/both configureerbaar maken en legacy latest-slides via nieuwe immutable snapshots herstellen |
| S156 | Wedstrijdregels, welkomsthiërarchie en clubvarianten | Vaste tweeregelige programma-/uitslagkaarten, volledige thuisteam- en wedstrijddetails, ruimere portrait splitnieuwsslides en zes atomische clubvarianten voor vandaag |
| S157 | Volledige theme-tokenwerkplaats | Alle 26 FieldFlow-kleurrollen per licht/donkerpalet vindbaar en afzonderlijk herstelbaar maken en de live preview alle rollen plus steunkleur en logoplaatkleuren laten tonen |
| S158 | Kolomvaste wedstrijdregels en eenvoudige paletten | Club- en pouleprogramma/-uitslagen exact uitlijnen met afzonderlijke veldkeuzes, poulevarianten voor vandaag toevoegen en vanuit één hoofdkleur een volledig aanpasbaar licht/donkerpalet maken |
| S159 | Royal-blue tenanttheme en grotere kijkafstandtypografie | Eén stabiel royal/navy-blue FieldFlow-preset tenantgericht resetten, alle bevroren kleurtokens in moderne en Static-LG-output projecteren en wedstrijdtypografie vergroten zonder immutable releases of LKG te muteren |

S144 blijft technisch historisch bewijs, maar is visueel afgekeurd en door S145
vervangen. S145 staat lokaal op
`veyocast/s145-fieldflow-release-completion`, baseline
`19e665cdcf6a2613f70332cb616e87514938d655`. De brede Chromium-run is groen met
192 tests en 22 conditionele skips in 21,3 minuten; de finale evidence-run
levert 71 primaire plus twee opstellingsdetailcaptures. Alle negen reviewbladen
zijn op 4 september 2026 expliciet door de gebruiker goedgekeurd. Het huidige
officiële VeyoCast-icon blijft behouden en FF-PHOTO-01/06/05/04 zijn de
geaccepteerde vervangers voor ontbrekende targetfotobronnen. De fysieke LG
blijft `EXTERNAL_UNTESTED`, maar uitsluitend de S145-releasegate is op
4 september 2026 expliciet geaccepteerd als `WAIVED_BY_USER_2026-09-04`. De
vijf historische gewijzigde PNG's zijn door de gebruiker geaccepteerd voor
opname (`ACCEPTED_FOR_INCLUSION_BY_USER_2026-09-04`) en blijven buiten de
90 S145-evidencebeelden. De zes eerder bestaande Supabase-linterrors zijn na
expliciete scope-uitbreiding opgelost met één forward-only migratie en 38
regressieasserties; verse reset, volledige RLS en error-level db-lint zijn
groen. De release is geautoriseerd; PR/CI, merge en de beschermde exact-SHA
staging-/productionreadbacks staan nog open. Zie
`docs/redesign/FINAL_REPORT.md`.

S146 start vanaf de gemergede S145-baseline
`6e6cb7221abd4a1c0bbd95baafc76c4b26991e16` op
`veyocast/s146-studio-publisher-recovery`. Het herstel bewaart bestaande
immutable releases en snapshots. Schermdata gebruikt één bounded RPC voor de
nieuwste release per niet-gearchiveerde playlist plus oudere releases die nog
door een scherm, schermgroep of actieve planning worden gerefereerd; de
operationele keuze toont daarvan alleen de nieuwste versie en verwijdert geen
historie. `Welkom bezoekers` en `Welkom scheidsrechters` worden ieder maximaal
één gekoppeld component met 1–100 unieke teamcontexten; per team geldt standaard
`auto_current`, met een expliciete vastgezette competitie als uitzondering.

De sinds S96 bestaande generieke `dynamic_slide_auto_publishes_latest`-route is
een bevestigd mechanisme waarmee iedere gewijzigde gereedstaande
`latest`-snapshot synchronisch gebruikte default-releasevertakkingen kon klonen.
S146 vervangt die uitvoering forward-only door één duurzame pending aanvraag per
tenant en playlist: 30 seconden settletijd, maximaal vijf minuten
coalescingvenster en maximaal één in aanmerking komende batch per vijf minuten.
Een batch wacht op render-readiness en op bevestiging van de vorige release door
de relevante paired default-Players; uitsluitend hun releasevertakkingen worden
gekloond. Fouten rollen de gedeeltelijke batch terug en blijven met begrensde
backoff pending. Default en desired schuiven pas na een complete immutable
release; Player `active_release_id` en last-known-good blijven onaangeraakt. De
exacte actor-/jobprovenance van bestaande `Testportrait`-productieversies blijft
een hosted readback, zonder speculatie of historische verwijdering.

Publicatiepreflight laadt doelschermen als harde kern en degradeert ontbrekende
Player- of cachetelemetry naar een zichtbare waarschuwing. De overige tenant-
Controlroutes krijgen een routespecifieke FieldFlow-presentatie zonder de vijf
goedgekeurde S145-referentieroutes of de immersieve editors te wijzigen.
Schermen, devices, release-items, fleet-RPC en playlistlabels gebruiken stabiele
PostgREST-paginering; regressies bewijzen de 1.001e rij. Een database-owned
`snapshot_sequence` op uitsluitend nieuwe snapshots voorkomt dat omgekeerd
voltooide renderjobs de live pointer terugzetten en bewaart de volledige
dynamische provenance-tuple. Historische snapshots blijven onaangeroerd met
`NULL`; de effectieve sortering gebruikt sequence `NULLS LAST` en daarna
`created_at`/`id`. Een private insert-trigger kent de sequence toe en blokkeert
expliciete insert of update.

De lokale status is op 5 september 2026 `READY_FOR_RELEASE`. Groen zijn: verse
database-reset; dynamische pgTAP 124/124 en volledige RLS 70 bestanden/1.720;
db lint zonder resultaten; workspace lint/typecheck/test elk 30/30 en build 18/18,
waaronder Control 60 bestanden/346 tests; a11y 36 plus 1 intentionele skip;
Chromium 191 plus 23 intentionele skips; Player 117/117 en offline 7/7. Eén
lokale Next-devserver restart-timeout is niet weggemoffeld: de volledige
betrokken 30-combinatie mobile-scrolltest was daarna in 54,9 seconden
geïsoleerd 1/1 groen. De 16-shot visualmatrix voor desktop/mobile × light/dark
was 1/1 groen in 55,4 seconden, inclusief Axe, overflow en zichtbare actieve
mobiele stap; onafhankelijke visuele review vond geen blocker. De muterende
Publisher-journey koos in 31,0 seconden een echt doelscherm en maakte exact één
immutable release; een handmatige playlist-lock bewees de `55P03`-queuebackoff
met behouden pending record en audit. Diffcheck, changed-file secretscan en
ownership zijn groen. S146 is `NOT_DEPLOYED`: PR/CI, hosted advisors en
exact-SHA staging- en productionreadbacks blijven de releasefase. Zie
`docs/s146-studio-publisher-control-recovery-evidence.md`.

S149 vervangt de in S148 geïntroduceerde lokale kleur-authoring forward-only
door één tenantbrede FieldFlow-authority in Instellingen. Alleen de momenteel
authorable theme-ID `fieldflow` heeft een volledige centrale light/dark-map;
het opslagcontract is al per theme gestructureerd. Nieuwe `latest`-snapshots
bevriezen die tenantkleuren, terwijl bestaande snapshots en gepubliceerde
releases bytegelijk en immutable blijven. De nieuwsslidewizard kiest geen
kleuren meer. Voor pouleprogramma en pouleuitslagen verenigt de worker zowel
`eigenwedstrijden=NEE` als `JA`, plus de algemene clubfeed, en dedupliceert hij
veldbehoudend op wedstrijdcode. Daardoor bevatten de exacte zeven-dagenvensters
eigen thuis- en uitwedstrijden én wedstrijden tussen andere teams uit de poule.
Zie `docs/s149-tenant-theme-poulevensters-evidence.md`.

S151 start vanaf de gemergede en uitgerolde S150-baseline
`138889a05da8cf3ebaabb425b09aa9d525347e3d`. Eén gedeelde
`MultiSelectDropdown` in `@veyocast/ui` vervangt de brede Sportlink-team ×
typematrix en de lokale meerkeuzelijsten voor gewone teams, schermen, groepen en
rollen. De control bewaart bestaande veldnamen, teamcontextgrenzen en
servervalidatie. Publicatie-/rollbackpreflight, permissions, weekdagen,
productvolgorde en tabelbulk blijven bewust zichtbaar in hun gespecialiseerde
patroon. Er is geen database-, Player-, provider-, immutable-release- of
LKG-wijziging. Zie `docs/s151-shared-dropdown-multiselect-evidence.md`.
S152 herstelt het centrale FieldFlow-instellingenpad zonder opnieuw per-slide
stijlkeuzes toe te voegen. De editor gebruikt de volledige werkruimte voor een
taakgerichte light/dark-flow met live voorbeeld, belangrijkste kleuren,
contrastcontrole en ingeklapte geavanceerde en legacy-opties. Een tenantwijziging
mag bestaande legacy Menu Studio-documenten opnieuw renderen, maar iedere nieuwe
of gewijzigde authoringconfiguratie blijft door de database op `fieldflow`
begrensd. Historische snapshots en releases blijven immutable. Zie
`docs/s152-theme-editor-recovery-evidence.md`.

S154 maakt de grens tussen club- en poulecontent expliciet. Poules mogen
wedstrijden tussen andere pouleteams bevatten, maar clubprogramma en
clubuitslagen vereisen altijd een actief of expliciet geselecteerd eigen team aan
de thuis- of uitzijde. De matchrichting is per clubslide configureerbaar en
blijft bij latere versie-edits behouden. Een forward-only builderwrapper en
snapshotqueue herstellen de exacte gepubliceerde versie van legacy
latest-slides, ook naast een open concept, zonder pinned versies, historische
releases of Player-LKG te muteren. Zie
`prompts/sprints/S154-club-match-scope.md`.

S155 maakt de bezoekersteamslide operationeel voor de ontvangst op het
sportpark. Alleen tenantgebonden thuiswedstrijden leveren kaarten met datum,
aanvang, beide teams, beide kleedkamers, veld en de exacte
Sportlink-accommodatienaam. Iedere gewone Editorial Arena-header gebruikt de
actuele tenanttijd in plaats van een tweede VeyoCast-vermelding. Fullscreen
nieuws houdt QR en scanlabel rechtsonder zonder geschreven URL, krijgt een
donkerdere tekstzone en verkiest grotere RSS-bronbeelden. Bestaande
`latest`-bezoekersteamslides worden uitsluitend via nieuwe snapshots en de
bestaande immutable auto-publicatieketen bijgewerkt. Zie
`prompts/sprints/S155-welcome-news-layout.md`.

S156 maakt clubprogramma en clubuitslagen op beide Player-runtimes tot vaste,
tweeregelige wedstrijdkaarten. Landschap kan optioneel twee kolommen tonen;
portrait blijft altijd één kolom en een korte lijst rekt niet meer uit. De
Sportlink-wizard kan programma en uitslagen voor vandaag in één atomaire actie
als thuis-, uit- en beide-variant aanmaken. Bezoekerskaarten tonen daarnaast de
volledige thuisteamnaam, grotere datum en aanvang en onderaan uitgelijnde
kleedkamer-, veld- en scheidsrechterinformatie. De portrait splitnieuwsslide
krijgt meer tussen- en zijruimte. De fullscreen-gradient-QR blijft op de reeds
maximale canonieke 7,5%-safe-area staan. Zie
`prompts/sprints/S156-slide-layout-completion.md`.

S159 voegt één gedeeld `Royal blauw`-preset toe met alle 26 light- en 26
darkrollen, witte logoplaten, Inter/Manrope, `baseScale: 1.05` en
`sportScale: 1.4`. De actieve tenantmodus is vast donker; navy canvas,
royal-blue oppervlakken en wit gebaseerde tekst vormen daardoor dezelfde
herkenbare stijl over de dynamische families. Ook gedeelde kleuraliassen en de
compacte tweekoloms-uitslagen volgen voortaan de bevroren tenanttokens en
sportscale in moderne en Static-LG-rendering. De tenantreset is geen
deploymentside-effect: een owner-only command en beschermde workflow starten
na exact-SHA deployment de bestaande immutable theme-rollout voor uitsluitend
de exact gekozen actieve tenant. Zie
`prompts/sprints/S159-royal-theme-scale.md`.

### Programmagates

- S20-S22 herstellen eerst trust, context en beheer.
- S23-S28 herontwerpen Control rond echte klantjourneys.
- S29-S30 zijn verplicht vóór een brede pilotclaim.
- S31-S32 zijn lokaal geïmplementeerd en blijven vóór brede uitrol afhankelijk
  van de bestaande staging-, fysieke Player- en soakgates.
- S33-S36 starten alleen na hun expliciete provider/commerciële entry gates.
- S37 levert beslisdocumenten en prototypes, geen stilzwijgende productclaims.

## Parallelle waves

S185 vervangt de dynamische publicatieproducent door gepubliceerde databindings,
één actuele publicatie en monotone schermopdrachten. Implementatie, gates en
operationele cutover staan in `docs/s185-current-publication.md`; fysieke
activering en deployment worden afzonderlijk bewezen.

S210 begrenst de productiebelasting vóór een bewuste schone Supabase-cutover.
De ontbrekende schermhistorie-index, dubbele LED-leaseclaims, vluchtige
sync-eventhistorie en late autovacuumrespons worden forward-only hersteld. Het
nieuwe project wordt uit de repositorymigraties opgebouwd en neemt uitsluitend
de actuele pilotconfiguratie en gerefereerde media mee; testhistorie, queues,
providercache en telemetrybloat blijven achter. Zie
`docs/deployment/s210-clean-database-cutover.md`.

Zie `docs/sub-agent-orchestration.md`.

S215 herstelt de echte Studio-create-aanvraag en breidt Menu Studio uit met
getypeerde widgets, productkolommen, subregels en pagina’s. Preview, PNG en
Player delen één projectie; prijs-/tenantguards en immutable publicatie blijven
leidend. Validatie en uitrol staan in `docs/s215-menu-widgets-and-studio-create.md`.

S220 zet de clubslogan binnen de oorspronkelijke productencontainer, maakt
Menu Studio-widgets en producten exclusief inklapbaar en voegt plaatsingsgebonden
naam-/prijsbewerking toe. Automatische producten vullen eerst kolom 1 en daarna
kolom 2. Vrije productsubregels hebben geen tekenlimiet; validatie en gedeelde
HTML-projectie blijven tenantveilig. Zie `docs/s220-menu-studio-editing.md`.

S221 herstelt een zwart OnzeTrots-menu op LG door de binnenste native preview
expliciet te dimensioneren wanneer CSS-ratio's ontbreken. Een nulframe wordt
niet meer als weergegeven bevestigd; regressies controleren zichtbare pixels,
viewportschaling en offlinebehoud. Zie `docs/s221-lg-menu-black-screen.md`.

S223 maakt schermsynchronisatie een werkelijk door de Player ontvangen en
bevestigd verzoek, herstelt ontbrekende LG-videostartbewaking en schaalt het
LED Scores-voorbeeld binnen de beschikbare viewport. Zie
`docs/s223-player-sync-and-led-preview.md`.

S224 vervolgt de na de S223-uitrol werkelijk gemeten LG-videofout met een
paintbare videolaag, een geverifieerde lokale cachetransportroute, herstel van de
vorige werkende release en begrensde fysieke-/workerdiagnostiek. Zie
`docs/s224-lg-video-cache.md`.

S225 herstelt een verloren LG-itemgrens na terminale videoweigering: volledig
geverifieerde nieuwe media hoeven niet op een verwijderde timer te wachten.
Gezonde video, overlaypauzes, compositiezones en offline last-known-good behouden
hun bestaande grenzen. De fysieke videoweigering blijft afzonderlijk te meten;
zie `docs/s225-lg-media-recovery.md`.

S228 herstelt de op de fysieke LG bewezen weigering van beide lokale
videotransporten met een begrensde native HTTP-herpoging na volledige
releaseverificatie. Netwerkafhankelijke video verdringt de vorige lokaal
werkende release niet; zie `docs/s228-lg-native-media.md`.

S300 bronreview is afgerond voor de optionele draaiboekpublicatie, beperkte
operationele acties, expliciete delegatie en geverifieerde lokale afloop.
Default blijft uit; hosted oefeningen raken uitsluitend interne stagingcanaries.
SQL218migraties/154bestanden/5306asserties en lint/advisors groen; echte
Playerproductiebuildafx met10 afloop/framegevallen en18 verbindingsgevallen groen.
Complete foundationlint/typecheck30/30 en tests30/30 met expliciete
Turbo-concurrency1 zijn groen; de eerdere parallelle starvationfouten blijven bewaard.
Gewone integratiemerges nemen de gereviewde S296/S297/S298/S301ouders en S299
mee; de uiteindelijke combinatie moet alle normale CI-gates en hosted acceptatie
doorlopen vóór de aangevraagde productiepromotie. Migraties blijven oplopend.

S296 CI-herstel door root: expliciete ownership voor de drie bestaande STATE-fixtures en de lokale Source-wizardfooter-CSS; scherm-/publicatiewaarheid en bestaande touchhoogte blijven leidend.40 betrokken browsercases en alle30 foundationtaken groen; normale finale CI opnieuw vereist.

S298 aanvullende CI sluit een ontbrekende kandidaatbarrière in de bestaande
LG-test en dezelfde lokaal bewezen wizardtouchhoogte als S296. Vier gerichte
Playergevallen groen; precieze nieuwe bron-SHA en normale CI blijven de
releasegrens. Zie het eigen CI-barrièrebewijs.

S301 integreert de gereviewde S296/S298-vervolgbronnen. De concrete normale Player-CI-inconsistentie gebruikt nu dezelfde echte origintracker bij alle complete playbackcommits;18 gerichte verbindingstests en30foundationtaken groen, nieuwe volledigeCI volgt.

S297 brede-CI-vervolg behoudt de geavanceerde Studio bij filters wissen, sluit dertien concrete Control-regressies en een echte LG-pageshowrace. Laatste lokale34Controlgevallen en2LGgevallen groen, alle30foundationtaken groen; normale exacte-head-CI en hosted acceptatie blijven vereist.

Deel-PR's325–329 zijn via gewone merges gecombineerd in release-PR330.
Alle normale CI-gates moeten op die uiteindelijke combinatie slagen. De oude
S29975minPlayerwatchdog brak af bij379afgerond/81onbevestigd; uitsluitend
het totale jobbudget wordt105min, met20bestaande runnerunits en normale
workflowvalidatie groen. Geen individuele deadlines/isolation/coveragewijziging.

Laatste S300-review koppelt bevestigde herstelversie aan haar eigen confirmedAt;
het eerdere tijdelijke frame houdt zijn historische renderedAt. Twee echte SQL-
tegenproeven rood, verse218migraties/focus154/full154bestanden5308asserties groen.
De oorspronkelijke responsive Teamfixture mockt alleen de optionele Matchday-
beschikbaarheid; daadwerkelijke drie browsergevallen en bundel groen. Finale
foundationlint/typecheck/test opnieuw30/30; definitieve integratie-CI volgt.

S300 exacte veiligheidscontrole: type-only clientimport uit server-only service verplaatst naar puur typecontract. Originele importgraphgate ongewijzigd3/3PASS. Eerdere cached Configresultaten vervallen als bewijs voor deze repositorybrede controle; alle finale foundationtaken met--force,0cachehits,30/30 pergate groen (22,641/21,428/86,159s), Config11/contract222/Control2200/Player755PASS. Definitieve36UIgevallen opnieuwe18RPC-capture groen41,7s.


S300 toegewezen route — afzonderlijk vervolg op PR331. De echte bovenliggende
dashboardlayout vereist Overzicht, waardoor een geldig begrensd SQL-draaiboek
voor een customrol zonder algemene leesrechten onbereikbaar bleef. Alleen de
Wedstrijddag-leaf verhuist naar een routegroep met dezelfde publieke URL;
dashboardguard en publicatiepreview behouden hun rechten. De globale uploadbak
raadpleegt geen media zonder tenant.media.read. Gerichte echte route-/sessie-
tegenproef, gewone gates en hosted normale Auth/delegatie moeten dit bevestigen.
Geen verruimde rol, migratie, Player- of publicatiecontractwijziging.
