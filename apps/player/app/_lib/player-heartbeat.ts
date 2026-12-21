export type PlayerPlaybackErrorInput = {
  action?: string;
  code?: string;
  itemId?: string;
  occurredAt?: string;
  recoveredAt?: string;
} | null | undefined;

export function safePlaybackProgress(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (input.version !== 1 || typeof input.state !== "string" ||
      !["starting", "moving", "static", "paused", "background", "overlay", "stalled"].includes(input.state)) return null;
  const number = (raw: unknown, max = 2_147_483_647) =>
    typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 0 && raw <= max ? raw : null;
  const failure = input.failure && typeof input.failure === "object" ? input.failure as Record<string, unknown> : null;
  return {
    version: 1, state: input.state, occurrence: number(input.occurrence), positionMs: number(input.positionMs),
    frames: number(input.frames), ageMs: number(input.ageMs), waitingMs: number(input.waitingMs),
    reloadProgress: input.reloadProgress === true,
    reloadId: typeof input.reloadId === "string" && /^[a-f0-9-]{36}$/i.test(input.reloadId) ? input.reloadId : null,
    failure: failure ? {
      mediaError: number(failure.mediaError, 4), ready: number(failure.ready, 4), network: number(failure.network, 3),
      width: number(failure.width, 32768), height: number(failure.height, 32768), layers: number(failure.layers, 100),
      frames: number(failure.frames), positionMs: number(failure.positionMs), durationMs: number(failure.durationMs),
      paused: failure.paused === true, hidden: failure.hidden === true,
      source: failure.source === "blob" || failure.source === "cache" || failure.source === "direct" ? failure.source : null
    } : null
  };
}

export function nativePlaybackVersions(agent: string) {
  const app = /\bVeyoCastAndroid(?:TV)?\/([0-9][\w.-]{0,49})/.exec(agent)?.[1];
  if (!app) return null;
  return {
    app, webView: /\bChrome\/([0-9.]{3,30})/.exec(agent)?.[1] ?? null,
    model: /\bVeyoCastModel\/([\w.-]{1,50})/.exec(agent)?.[1] ?? null,
    versionCode: /\bVeyoCastCode\/(\d{1,10})/.exec(agent)?.[1] ?? null
  };
}

export function safeMediaTraffic(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (input.version !== 1 || input.accounting !== "payload") return null;
  const startedAt = typeof input.startedAt === "string" ? safeIsoTimestamp(input.startedAt) : null;
  if (!startedAt) return null;
  const result: Record<string, string | number> = { version: 1, accounting: "payload", startedAt };
  for (const key of ["networkPayloadBytes", "localReadBytes", "downloads", "cacheHits", "cacheMisses", "corrupt", "failed", "throttled", "duplicateDownloads"]) {
    if (!Number.isSafeInteger(input[key]) || Number(input[key]) < 0) return null;
    result[key] = Number(input[key]);
  }
  return result;
}

const trafficWarnings = new Map<string, { at: number; duplicates: number; failed: number; startedAt: string }>();
/** One compact warning per minute at most, only on increasing failure counters.
 * Run after device authentication. A process restart loses suppression, not data.
 */
export function mediaTrafficWarning(deviceHash: string, traffic: ReturnType<typeof safeMediaTraffic>, now = Date.now()) {
  if (!traffic) return null;
  const duplicates = Number(traffic.duplicateDownloads);
  const failed = Number(traffic.failed);
  const stored = trafficWarnings.get(deviceHash);
  const previous = stored?.startedAt === traffic.startedAt ? stored : undefined;
  if ((duplicates < 2 && failed < 3) || (previous && (now - previous.at < 60_000 ||
    (duplicates <= previous.duplicates && failed <= previous.failed)))) return null;
  if (trafficWarnings.size >= 1024) {
    for (const [key, value] of trafficWarnings) if (now - value.at > 3_600_000) trafficWarnings.delete(key);
    if (trafficWarnings.size >= 1024 && !previous) return null;
  }
  trafficWarnings.set(deviceHash, { at: now, duplicates, failed, startedAt: String(traffic.startedAt) });
  return { event: "player.media_budget", device: deviceHash.slice(0, 16),
    duplicateDownloads: duplicates, failed, runbook: "docs/runbooks/egress.md" };
}

export function playbackErrorSyncDetail(value: PlayerPlaybackErrorInput) {
  const error = sanitizePlaybackError(value);
  return {
    lastPlaybackError: error?.recoveredAt ? null : error,
    recoveredPlaybackError: error?.recoveredAt ? error : null
  };
}

export function safePlayerIdentifier(value: string | null | undefined) {
  return typeof value === "string" ? value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100) || null : null;
}

function sanitizePlaybackError(value: PlayerPlaybackErrorInput) {
  if (!value) return null;
  return {
    action: safePlayerIdentifier(value.action),
    code: safePlayerIdentifier(value.code),
    itemId: safePlayerIdentifier(value.itemId),
    occurredAt: safeIsoTimestamp(value.occurredAt),
    recoveredAt: safeIsoTimestamp(value.recoveredAt)
  };
}

function safeIsoTimestamp(value: string | null | undefined) {
  if (typeof value !== "string" || !value || value.length > 40) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

export function safeGoalVideoDiagnostics(value: unknown) {
  const codes = new Set(["GOAL_VIDEO_STARTED", "GOAL_VIDEO_COMPLETED", "GOAL_VIDEO_LOAD_ERROR",
    "GOAL_VIDEO_PLAY_REJECTED", "GOAL_VIDEO_START_TIMEOUT", "GOAL_VIDEO_PLAYBACK_ERROR",
    "GOAL_VIDEO_CACHE_TIMEOUT", "GOAL_VIDEO_CACHE_MISSING", "GOAL_VIDEO_ASSET_MISSING", "GOAL_VIDEO_UNSUPPORTED_FORMAT", "GOAL_VIDEO_SOURCE_FALLBACK"]);
  const uuid = (input: unknown) => typeof input === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(input) ? input : null;
  return (Array.isArray(value) ? value.slice(-12) : []).flatMap((entry) => {
    if (!entry || typeof entry !== "object" || !codes.has(entry.code) ||
      !uuid(entry.eventId) || !uuid(entry.deliveryId) ||
      (entry.orientation !== "portrait" && entry.orientation !== "landscape")) return [];
    return [{ code: entry.code, eventId: uuid(entry.eventId), deliveryId: uuid(entry.deliveryId),
      alertVersionId: uuid(entry.alertVersionId), assetId: uuid(entry.assetId), orientation: entry.orientation,
      mimeType: entry.mimeType === "video/mp4" || entry.mimeType === "video/webm" ? entry.mimeType : null,
      at: typeof entry.at === "string" ? safeIsoTimestamp(entry.at) : null,
      width: safeVideoDimension(entry.width), height: safeVideoDimension(entry.height),
      source: entry.source === "cache_blob" || entry.source === "https" ? entry.source : null,
      mediaErrorCode: Number.isInteger(entry.mediaErrorCode) && entry.mediaErrorCode >= 1 && entry.mediaErrorCode <= 4 ? entry.mediaErrorCode : null }];
  });
}
function safeVideoDimension(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 16384 ? value : null;
}
export function safeGoalVideoCapabilities(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (input.runtime !== "react" && input.runtime !== "static-lg") return null;
  const playable = (value: unknown) => value === "probably" || value === "maybe" ? value : "";
  return { runtime: input.runtime,
    appVersion: typeof input.appVersion === "string" && /^(?:[0-9a-f]{40}|development)$/.test(input.appVersion) ? input.appVersion : null,
    browserVersion: typeof input.browserVersion === "string" && /^[0-9.]{1,24}$/.test(input.browserVersion) ? input.browserVersion : null,
    webOS: input.webOS === true, viewportWidth: safeVideoDimension(input.viewportWidth),
    viewportHeight: safeVideoDimension(input.viewportHeight), h264: playable(input.h264),
    webm: playable(input.webm), reducedMotion: input.reducedMotion === true };
}


export function safePublicationTrace(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const revision = (value: unknown) => typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value) ? value : null;
  const id = (value: unknown) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : null;
  if (!revision(input.targetRevision) || !revision(input.configRevision) || !id(input.publicationId) || !id(input.correlationId)) return null;
  const result: Record<string, string | number | null> = {
    targetRevision: revision(input.targetRevision), configRevision: revision(input.configRevision),
    publicationId: id(input.publicationId), releaseId: id(input.releaseId), correlationId: id(input.correlationId),
    generation: Number.isSafeInteger(input.generation) && Number(input.generation) > 0 ? Number(input.generation) : null,
    frameAfterBoundaryMs: typeof input.frameAfterBoundaryMs === "number" && input.frameAfterBoundaryMs >= 0 && input.frameAfterBoundaryMs < 86400000 ? input.frameAfterBoundaryMs : null
  };
  for (const key of ["committedAt", "targetWrittenAt", "signalReceivedAt", "resolvedAt", "assetsReadyAt", "boundaryAt", "firstFrameAt"]) {
    result[key] = typeof input[key] === "string" ? safeIsoTimestamp(input[key]) : null;
  }
  return result;
}

/** Only bounded operational results, never the probe's user agent, URLs or raw errors. */
export function safeVideoProbe(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const codes = ["LG-UNPAIRED", "LG-WAITING-CONTENT", "LG-VIDEO-REFERENCE", "LG-HTML-CSS-RENDER", "LG-DIRECT-FETCH", "LG-ACTIVE-ASSET", "LG-BLOB-MEMORY", "LG-CACHE-RANGE", "LG-DIRECT-READY", "LG-IMAGE-DIRECT-READY", "LG-HTML-CSS-READY", "LG-PLAYBACK-READY", "LG-IMAGE-PLAYBACK-READY", "LG-PROBE-FAILED", "LG-PROBE-PARTIAL"];
  const at = typeof input.createdAt === "string" ? safeIsoTimestamp(input.createdAt) : null;
  if (!at || !codes.includes(String(input.code))) return null;
  const results = (Array.isArray(input.results) ? input.results.slice(0, 8) : []).flatMap(entry => {
    if (!entry || typeof entry !== "object" || !["platform", "origin", "reference", "manifest", "template", "direct", "blob", "cache"].includes(entry.id) || !["pass", "warn", "fail"].includes(entry.status)) return [];
    return [{ id: entry.id as string, status: entry.status as string }];
  });
  return { code: String(input.code), createdAt: at, results };
}
