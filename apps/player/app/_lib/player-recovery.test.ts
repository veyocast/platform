import { describe, expect, it, vi } from "vitest";

import {
  PublicationRecovery, VideoProgress, boundedActivation,
  planPlayerRecovery,
  playerReloadCooldownMs
} from "./player-recovery";

describe("player recovery policy", () => {
  const now = 1_700_000_000_000;

  it.each([
    [0, "RETRY_ITEM"],
    [1, "SKIP_ITEM"],
    [2, "RESTART_LOOP"],
    [3, "REINITIALIZE_PLAYER"],
    [4, "RESTORE_LAST_KNOWN_GOOD"],
    [5, "CONTROLLED_RELOAD"]
  ] as const)("kiest na %s opeenvolgende fouten %s", (consecutiveFailures, expected) => {
    expect(planPlayerRecovery({ consecutiveFailures, now, reloadTimestamps: [] })).toBe(expected);
  });

  it("voorkomt een oneindige reloadloop en laat oude reloads verjaren", () => {
    expect(planPlayerRecovery({
      consecutiveFailures: 6,
      now,
      reloadTimestamps: [now - 1_000, now - 2_000]
    })).toBe("REPORT_ERROR_AND_COOLDOWN");

    expect(planPlayerRecovery({
      consecutiveFailures: 6,
      now,
      reloadTimestamps: [now - playerReloadCooldownMs - 1, now - 2_000]
    })).toBe("CONTROLLED_RELOAD");
  });
});

describe("video occurrence and publication deadlines", () => {
  it("T04 does not time out a moving long video or an intentional pause", () => {
    const clock = new VideoProgress(0);
    clock.started = true;
    for (let second = 0; second < 120; second++) {
      clock.frame(second, second * 1000);
      expect(clock.failure(second * 1000, 12000, false, false)).toBeNull();
    }
    clock.suspend(true, 120000);
    expect(clock.failure(600000, 12000, true, false)).toBeNull();
    clock.suspend(false, 600000);
    expect(clock.failure(600001, 12000, false, false)).toBeNull();
    expect(clock.moving).toBe(true);
    expect(new VideoProgress(600001).moving).toBe(false);
  });

  it("T05 distinguishes missing play, first frame, motion, buffering, pause and end", () => {
    const clock = new VideoProgress(0);
    expect(clock.failure(12000, 12000, true, false)).toBe("VIDEO_START_TIMEOUT");
    clock.started = true;
    expect(clock.failure(12000, 12000, false, false)).toBe("VIDEO_FRAME_TIMEOUT");
    clock.frame(1, 12000);
    clock.frame(1, 23000);
    expect(clock.moving).toBe(false);
    expect(clock.failure(24000, 12000, false, false)).toBe("VIDEO_PROGRESS_TIMEOUT");
    clock.buffering = true;
    expect(clock.failure(24000, 12000, false, false)).toBe("VIDEO_STALLED_TIMEOUT");
    expect(clock.failure(24000, 12000, true, false)).toBe("VIDEO_UNEXPECTED_PAUSE");
    expect(clock.failure(24000, 12000, true, true)).toBe("VIDEO_END_TIMEOUT");
  });

  it("T06 cannot extend a recovery by repeatedly observing the same generation", () => {
    const recovery = new PublicationRecovery();
    recovery.start(1, 500);
    recovery.start(1, 28000);
    expect(recovery.remaining(29500)).toBe(0);
    recovery.start(2, 29500);
    expect(recovery.remaining(29501)).toBe(28999);
    recovery.clear();
    expect(recovery.remaining(90000)).toBeNull();
  });

  it("T06 aborts an unresponsive commit without accepting a late result", async () => {
    vi.useFakeTimers();
    try {
      const abort = vi.fn();
      const result = boundedActivation(signal => {
        signal.addEventListener("abort", abort);
        return new Promise(resolve => setTimeout(resolve, 6000));
      }, new AbortController().signal, 5000);
      const rejected = expect(result).rejects.toThrow("ACTIVATION_TIMEOUT");
      await vi.advanceTimersByTimeAsync(6000);
      await rejected;
      expect(abort).toHaveBeenCalledOnce();
    } finally { vi.useRealTimers(); }
  });
});
