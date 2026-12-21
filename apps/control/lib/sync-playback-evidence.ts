import { deriveScreenContactStatus, validScreenTimestamp } from "@veyocast/domain";
import { syncBinaryFrameConfirmationSchema, syncDomFrameConfirmationSchema } from "@veyocast/contracts";

export type DeviceEvidence = {
  active_release_id: string | null;
  capabilities?: unknown;
  current_sync_detail?: unknown;
  desired_release_id: string | null;
  last_error_code: string | null;
  last_seen_at: string | null;
  status: string;
};

export function syncPlaybackEvidence(device: DeviceEvidence | undefined, now = Date.now(), screenStatus = "active", desiredReleaseId = device?.desired_release_id) {
  const health = deriveScreenContactStatus({ screenStatus, deviceStatus: device?.status, lastSeenAt: device?.last_seen_at }, now);
  const seen = validScreenTimestamp(device?.last_seen_at, now);
  const recent = health.reachable;
  const contact = health.contact;
  const detail = record(device?.current_sync_detail);
  const trace = record(detail?.publicationTrace);
  const metrics = record(record(device?.capabilities)?.playbackProgress);
  const error = record(detail?.lastPlaybackError);
  const elapsed = (ms: unknown) => seen !== null && typeof ms === "number" && Number.isSafeInteger(ms) && ms >= 0
    ? Math.floor((ms + now - seen) / 1000) : null;
  const playback = metrics?.version === 1 && typeof metrics.state === "string" && recent ? metrics.state : "unknown";
  const stalled = recent && (playback === "stalled" || (playback === "unknown" &&
    error?.action === "REPORT_ERROR_AND_COOLDOWN" && !error.recoveredAt && Boolean(device?.last_error_code)));
  const item = error?.itemId ?? detail?.currentItemId;
  const moving = playback === "moving" && Number(metrics?.frames) >= 2 && Number(metrics?.positionMs) > 0;
  const progressConfirmed = !stalled && !device?.last_error_code && (moving || playback === "static");
  const progress = {
    stalled, playback, progressConfirmed,
    reloadProgress: recent && !stalled && !device?.last_error_code && metrics?.reloadProgress === true,
    reloadId: typeof metrics?.reloadId === "string" ? metrics.reloadId : null,
    item: typeof item === "string" ? item.slice(0, 100) : null,
    error: device?.last_error_code ?? (typeof error?.code === "string" ? error.code : null),
    action: typeof error?.action === "string" ? error.action : null,
    reason: typeof detail?.preparationError === "string" ? detail.preparationError : null,
    ageSeconds: elapsed(metrics?.ageMs),
    waitingSeconds: recent && trace?.releaseId === desiredReleaseId && !trace?.firstFrameAt ? elapsed(metrics?.waitingMs) : null
  };
  const frameAt = typeof trace?.firstFrameAt === "string" ? validScreenTimestamp(trace.firstFrameAt, now) : null;
  const confirmed = Boolean(device?.status === "paired" && device.active_release_id &&
    trace?.releaseId === device.active_release_id && frameAt !== null && frameAt <= now &&
    seen !== null && frameAt <= seen);
  const desiredConfirmed = confirmed && recent && !stalled && !device?.last_error_code && desiredReleaseId === device!.active_release_id;
  const publicationKind = stalled || device?.last_error_code ? "error" : desiredConfirmed ? "confirmed"
    : recent && desiredReleaseId && desiredReleaseId !== device?.active_release_id ? "syncing" : "unconfirmed";
  const source = syncDomFrameConfirmationSchema.safeParse(detail?.sourceDataConfirmation);
  const binary = syncBinaryFrameConfirmationSchema.safeParse(detail?.sourceDataConfirmation);
  const reportedSource = seen !== null && device?.status === "paired" ? source.data ?? binary.data ?? null : null;
  return { health, contact, progress, publicationKind, desiredReleaseId: desiredReleaseId ?? null, reportedActiveReleaseId: device?.active_release_id ?? null, reportedSource, reportedSourceAt: reportedSource ? device!.last_seen_at : null,
    confirmedReleaseId: confirmed ? device!.active_release_id : null,
    confirmedAt: confirmed ? String(trace!.firstFrameAt) : null,
    desiredConfirmed,
    needsAttention: stalled || !recent || Boolean(device?.last_error_code) ||
      Boolean(desiredReleaseId && !desiredConfirmed) };
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
