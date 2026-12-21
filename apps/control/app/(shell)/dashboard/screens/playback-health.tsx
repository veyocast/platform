import type { syncPlaybackEvidence } from "../../../../lib/sync-playback-evidence";
import { ReloadPlayerDialog } from "./[screenId]/screen-player-recovery-actions";

const labels: Record<string, string> = {
  RETRY_ITEM: "Item opnieuw proberen", SKIP_ITEM: "Probleemitem overslaan",
  RESTART_LOOP: "Volgend bruikbaar item zoeken", REINITIALIZE_PLAYER: "Afspeellaag opnieuw starten",
  RESTORE_LAST_KNOWN_GOOD: "Lokale publicatie herstellen", CONTROLLED_RELOAD: "Player herladen",
  REPORT_ERROR_AND_COOLDOWN: "Herladen tijdelijk begrensd, automatisch opnieuw proberen",
  starting: "Wacht op afspeelvoortgang", moving: "Video speelt", static: "Beeld bevestigd",
  background: "Player op de achtergrond", paused: "Gepauzeerd", overlay: "Tijdelijk gepauzeerd voor overlay"
};

export function PlaybackHealth({ evidence, screen, canManage, active, desired }: {
  evidence: ReturnType<typeof syncPlaybackEvidence>;
  screen: { id: string; name: string };
  canManage: boolean;
  active?: number;
  desired?: number;
}) {
  const progress = evidence.progress;
  if (!evidence.health.reachable) return null;
  return <div style={{ overflowWrap: "anywhere", minWidth: 0 }}>
    {progress.stalled ? <div className="notice notice--critical" role="alert">
      <strong>Online · afspelen vastgelopen</strong>
      <p>Item {progress.item ?? "onbekend"} · {progress.ageSeconds === null ? "Laatste voortgang onbekend" :
        `${progress.ageSeconds} s sinds laatste voortgang`}</p>
      <p>{progress.error ?? "Geen beeld"} · {progress.action && labels[progress.action] || "Wacht op herstel"}</p>
      {progress.reason ? <p>{progress.reason}</p> : null}
      {canManage ? <ReloadPlayerDialog canManage screenId={screen.id} screenName={screen.name} /> : null}
    </div> : <p className="px-subline">{labels[progress.playback] ?? "Afspeelvoortgang onbekend"}</p>}
    {progress.waitingSeconds !== null ? <p className="notice">
      {desired ? `Versie ${desired}` : "Nieuwe publicatie"} gereed · wacht {progress.waitingSeconds} s.
      Actief {active ? `v${active}` : "onbekend"}.
    </p> : null}
  </div>;
}
