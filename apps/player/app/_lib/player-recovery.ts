export const playerReloadCooldownMs = 15 * 60 * 1_000;
export const playerReloadLimit = 2;

export type PlayerRecoveryAction =
  | "RETRY_ITEM"
  | "SKIP_ITEM"
  | "RESTART_LOOP"
  | "REINITIALIZE_PLAYER"
  | "RESTORE_LAST_KNOWN_GOOD"
  | "CONTROLLED_RELOAD"
  | "REPORT_ERROR_AND_COOLDOWN";

export type PlayerRecoveryContext = {
  consecutiveFailures: number;
  reloadTimestamps: number[];
  now: number;
};

export function planPlayerRecovery({
  consecutiveFailures,
  reloadTimestamps,
  now
}: PlayerRecoveryContext): PlayerRecoveryAction {
  if (consecutiveFailures <= 0) return "RETRY_ITEM";
  if (consecutiveFailures === 1) return "SKIP_ITEM";
  if (consecutiveFailures === 2) return "RESTART_LOOP";
  if (consecutiveFailures === 3) return "REINITIALIZE_PLAYER";
  if (consecutiveFailures === 4) return "RESTORE_LAST_KNOWN_GOOD";

  const recentReloads = reloadTimestamps.filter(
    (timestamp) => timestamp > now - playerReloadCooldownMs && timestamp <= now
  );
  return recentReloads.length < playerReloadLimit
    ? "CONTROLLED_RELOAD"
    : "REPORT_ERROR_AND_COOLDOWN";
}

export const publicationRecoveryMs = 29_000;
export const itemRetryDelayMs = 60_000;

export class PublicationRecovery {
  private generation: number | null = null;
  private started = 0;
  phase: "ZONE" | "COMMIT" | "FRAME" = "ZONE";

  start(generation: number, now: number) {
    if (this.generation === generation) return;
    this.generation = generation;
    this.started = now;
    this.phase = "ZONE";
  }

  clear() { this.generation = null; }

  remaining(now: number) {
    return this.generation === null ? null : Math.max(0, this.started + publicationRecoveryMs - now);
  }
}

export async function boundedActivation<T>(
  start: (signal: AbortSignal) => Promise<T>, signal: AbortSignal, timeoutMs: number
): Promise<T> {
  const local = new AbortController();
  const cancel = () => local.abort();
  if (signal.aborted) throw Error("TARGET_SUPERSEDED");
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, timeoutMs);
  try {
    const interrupted = new Promise<never>((_, reject) => {
      local.signal.addEventListener("abort", () => reject(Error(signal.aborted ? "TARGET_SUPERSEDED" : "ACTIVATION_TIMEOUT")), { once: true });
    });
    return await Promise.race([start(local.signal), interrupted]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

export type VideoFailure =
  | "VIDEO_START_TIMEOUT" | "VIDEO_FRAME_TIMEOUT" | "VIDEO_PROGRESS_TIMEOUT"
  | "VIDEO_STALLED_TIMEOUT" | "VIDEO_UNEXPECTED_PAUSE" | "VIDEO_END_TIMEOUT";

export class VideoProgress {
  firstFrame = false;
  started = false;
  buffering = false;
  suspended = false;
  frames = 0;
  position = 0;
  lastProgress: number;
  private deadlineOrigin: number;
  private firstPosition: number | null = null;

  constructor(now: number) {
    this.lastProgress = this.deadlineOrigin = now;
  }

  suspend(paused: boolean, now: number) {
    if (this.suspended && !paused) this.deadlineOrigin = now;
    this.suspended = paused;
  }

  frame(position: number, now: number) {
    if (!Number.isFinite(position) || position < 0 || this.suspended) return;
    if (this.firstFrame && position <= this.position + 0.001) return;
    this.firstFrame = true;
    this.frames++;
    this.buffering = false;
    this.firstPosition ??= position;
    this.position = position;
    this.lastProgress = this.deadlineOrigin = now;
  }

  get moving() {
    return this.frames > 1 && this.position - (this.firstPosition ?? 0) >= 0.15;
  }

  failure(now: number, timeout: number, paused: boolean, atEnd: boolean): VideoFailure | null {
    if (this.suspended || now - this.deadlineOrigin < timeout) return null;
    if (atEnd) return "VIDEO_END_TIMEOUT";
    if (!this.started) return "VIDEO_START_TIMEOUT";
    if (!this.firstFrame) return "VIDEO_FRAME_TIMEOUT";
    if (paused) return "VIDEO_UNEXPECTED_PAUSE";
    return this.buffering ? "VIDEO_STALLED_TIMEOUT" : "VIDEO_PROGRESS_TIMEOUT";
  }
}
