# Spelerherstel bij ontbrekende videovoortgang

## Waarneming

De regressieproef start met één lokale MP4, twee recente automatische herladingen,
een decoderfout en een mislukte tweede poging. Daarna komt een nieuwe, volledig
geverifieerde tweedelige publicatie. Er volgt geen nieuw video-event van de oude
bron. Op de oorspronkelijke versie bleef de heartbeat in SWITCH_PENDING zonder
boundaryAt of firstFrameAt tot de test na 30 seconden afbrak. Het videocomponent
meldde de fout eenmaal. De afkoelperiode wijzigde vervolgens alleen de status.
De voorbereiding wachtte op een einde dat de decoder nooit meer stuurde.

## Bediening en bewijs

- Kijk in Control bij Schermen en open het schermdetail. Bij recent contact en
  aangetoonde stilstand verschijnt **Online · afspelen vastgelopen**. Controleer
  item, laatste voortgang, fout, herstelactie en eventuele gereedstaande versie.
  Oudere clients kunnen onvoldoende bewijs hebben. Controleer dan het laatste
  contact en de publicatiehistorie. Een statisch beeld mag langdurig zichtbaar zijn.
- **Opnieuw synchroniseren** controleert inhoud. **Player opnieuw laden** in de
  waarschuwing en onder Meer acties herlaadt de Playerpagina met behoud van
  koppeling en lokale inhoud. Alleen een beheerder met tenant.screen.manage kan
  de opdracht voor de gebonden installatie klaarzetten. Een herlaadopdracht
  verloopt na vijf minuten. De speler controleert bij verbinden en elke tien
  seconden, zolang de pagina opdrachten kan verwerken.
- Controleer de stappen onder Player. Een ontvangst of voltooide serveropdracht
  is onvoldoende. De nieuwe pagina meldt het opdracht-ID en apart de voortgang.
  Wacht bij video op opeenvolgende gepresenteerde beelden en controleer meerdere
  rondes. Een onbereikbare WebView kan geen opdracht uitvoeren.
- Een offline scherm moet eerst contact herstellen. Start geen reeks herladingen.
  Bewaar de apparaatbinding. Controleer app_version van de client apart van
  deploymentSha van de API, de native app, het model en de WebView-build.

## Tijd en herstel

De monotone klok volgt iedere afspeelbeurt afzonderlijk. Een videoframe telt
via requestVideoFrameCallback of, op oudere browsers, via een gedecodeerd beeld
en voortschrijdende mediatijd. De standaardcontrole detecteert twaalf seconden
zonder voortgang. De foutsoort onderscheidt start, eerste beeld, buffering,
stilstand, onverwachte pauze en ontbrekend einde. Bij een bewuste onderbreking
staat de bewaking stil. Een afgewezen hervatting gaat naar de foutroute.

Na één lokale herkansing krijgt het defecte item zestig seconden rust. Bij
onbruikbare inhoud toont de speler een neutrale weergave en plant zelf een
volgende poging. Automatisch paginaherladen blijft begrensd tot tweemaal in
vijftien minuten. Een nieuw gereed doel en een expliciet beheerverzoek blijven
mogelijk. De Android-app controleert op de voorgrond apart de renderer met een
proef elke vijf seconden en twintig seconden antwoordtijd. Ook na drie
herstelpogingen in vijf minuten wordt een volgende controle gepland.

Bij een fout én geverifieerde inhoud bewaakt een aparte controle om de 250 ms
dezelfde wisselroute als het normale einde. Dezelfde doelgeneratie behoudt haar
deadline. De lokale opslag krijgt vijf seconden per poging. Bij 29 seconden
wordt een vastgelopen wissel afgebroken met RECOVERY_ZONE_TIMEOUT,
RECOVERY_COMMIT_TIMEOUT of RECOVERY_FRAME_TIMEOUT. Er volgt een nieuwe poging.
De grens veronderstelt een draaiende eventloop en een actieve voorgrond.
Alle vereiste zones moeten bij het doel passen voordat de speler beeld meldt.

De gewone manifestcontrole blijft standaard iedere acht seconden lopen, naast
signalen en afspeelgrenzen. Iedere vijf minuten controleert een online
webplayer het volledige manifest opnieuw zonder ETag. De React-player vraagt
ook de browser om een serviceworker-update te controleren. Bij netwerkfouten
blijft de bestaande wachttijd gelden. Geverifieerde mediabytes blijven bruikbaar.
Een nieuwe applicatieversie laadt op een veilige grens. De Android-installatiekaart
verdwijnt na dertig seconden voor de rest van de browsersessie.

## Regressie en vrijgave

- `tests/player/video-recovery.spec.ts` gebruikt echte MP4's met een geïsoleerde
  apparaatadapter. T01 en T02 meten vanaf de laatste van fout en gereedheid
  tot het zichtbare beeld en eisen daarna twee rondes. T03, T05, T08 en T10
  dekken defecte inhoud, herstel na pauze, dubbele en verlopen opdrachten,
  verloren antwoord en herhaalde video-overgangen. Het vijfminuteninterval
  gebruikt de bestuurbare browserklok.
- `tests/player/latest-publication.spec.ts`, `tests/player-offline` en de tests
  voor schermcompositie controleren achterhaalde doelen, transacties en lokale
  bytes. De unitproeven voor VideoProgress en PublicationRecovery gebruiken
  bestuurbare deadlines. Schermbewijzen en twee vensterformaten staan in
  `apps/control/lib/sync-playback-evidence.test.ts` en
  `tests/control/s296-screen-status.spec.ts`.
- Met een lokale Player als bron van de demodefinitie gebruikt
  `VEYOCAST_TEST_STAGING_PLAYER=1` voor T01, T02 en T08 de echte stagingpagina.
  De test onderschept apparaat-API's in de browser. Deze proef staat los van
  de acceptatie op een gekoppelde fysieke installatie.
- Voor de hardwareproef zijn beide TV-generaties, apparaatmodel, native
  versionCode, WebView-pakket, logcat en geheugentellingen nodig. Speel drie
  MP4's tweemaal af, herhaal met warme cache, Home, slaap en stroomherstel.
  Registreer decoderactiviteit en visuele overgangen zonder mediabestanden,
  credentials of URL's te loggen. De 24-uurs gemengde pilotproef blijft een
  afzonderlijke duurtest volgens [de testafspraken](testing-launch-gates.md).
- Volg [de bestaande terugrolprocedure](deployment/rollback.md) bij een ernstige
  regressie. De webwijziging heeft geen migratie nodig. Native rendererherstel
  vereist een afzonderlijk geïnstalleerde Android-update.
