import { describe, expect, it } from "vitest";

import { nativePlaybackVersions, safePlaybackProgress, safeVideoProbe, playbackErrorSyncDetail, safeGoalVideoDiagnostics, safeGoalVideoCapabilities, safePublicationTrace } from "./player-heartbeat";

describe("playback evidence", () => {
  it("only accepts versioned bounded playback diagnostics", () => {
    expect(safePlaybackProgress({ version: 2, state: "moving" })).toBeNull();
    const progress = safePlaybackProgress({ version: 1, state: "stalled", occurrence: 4, ageMs: -45,
      reloadId: "invalid", failure: { mediaError: 3, network: 90, source: "direct", url: "private" } });
    expect(progress).toMatchObject({ occurrence: 4, ageMs: null, reloadId: null,
      failure: { mediaError: 3, network: null, source: "direct" } });
    expect(progress?.failure).not.toHaveProperty("url");
  });

  it("separates native package, WebView and model from the web deployment", () => {
    expect(nativePlaybackVersions("Chrome/130.1.2 VeyoCastAndroidTV/3.1 VeyoCastModel/Example VeyoCastCode/200000005"))
      .toEqual({ app: "3.1", model: "Example", versionCode: "200000005", webView: "130.1.2" });
    expect(nativePlaybackVersions("Chrome/130.1.2")).toBeNull();
  });
});

describe("playbackErrorSyncDetail", () => {
  it("keeps an unresolved playback error active", () => {
    const result = playbackErrorSyncDetail({
      action: "RETRY_ITEM",
      code: "VIDEO_START_TIMEOUT",
      itemId: "video-1",
      occurredAt: "2026-07-21T12:00:00.000Z"
    });

    expect(result.lastPlaybackError).toEqual(expect.objectContaining({
      code: "VIDEO_START_TIMEOUT",
      recoveredAt: null
    }));
    expect(result.recoveredPlaybackError).toBeNull();
  });

  it("clears the active error while retaining bounded recovery evidence", () => {
    const result = playbackErrorSyncDetail({
      action: "SKIP_ITEM",
      code: "VIDEO_START_TIMEOUT<script>",
      itemId: "video-1/unsafe",
      occurredAt: "2026-07-21T12:00:00.000Z",
      recoveredAt: "2026-07-21T12:00:02.000Z"
    });

    expect(result.lastPlaybackError).toBeNull();
    expect(result.recoveredPlaybackError).toEqual({
      action: "SKIP_ITEM",
      code: "VIDEO_START_TIMEOUTscript",
      itemId: "video-1unsafe",
      occurredAt: "2026-07-21T12:00:00.000Z",
      recoveredAt: "2026-07-21T12:00:02.000Z"
    });
  });
});

describe("bounded goal diagnostics", () => {
  it("keeps operational identifiers and drops URLs, names and unknown codes", () => {
    const entry = { code: "GOAL_VIDEO_LOAD_ERROR", eventId: "11111111-1111-4111-8111-111111111111", deliveryId: "22222222-2222-4222-8222-222222222222", orientation: "portrait", width: 1080, height: 1920, mimeType: "video/mp4", at: "2026-09-12T18:00:00Z", url: "private-url", scorerName: "private-name" };
    const result = safeGoalVideoDiagnostics(Array.from({ length: 20 }, () => entry));
    expect(result).toHaveLength(12);
    expect(JSON.stringify(result)).not.toContain("private-");
    expect(safeGoalVideoDiagnostics([{ ...entry, code: "arbitrary-text" }])).toEqual([]);
    expect(safeGoalVideoDiagnostics([{ ...entry, width: Infinity }])[0]?.width).toBeNull();
    expect(safeGoalVideoDiagnostics([{ ...entry, code: "GOAL_VIDEO_SOURCE_FALLBACK", source: "cache_blob", mediaErrorCode: 4 }])[0]).toMatchObject({ source: "cache_blob", mediaErrorCode: 4 });
    expect(safeGoalVideoDiagnostics([{ ...entry, source: "private-url", mediaErrorCode: 400 }])[0]).toMatchObject({ source: null, mediaErrorCode: null });
  });
  it("reports capabilities separately from platform identification", () => {
    expect(safeGoalVideoCapabilities({ runtime: "static-lg", h264: "probably", webm: "", viewportWidth: 1920, viewportHeight: 1080, webOS: true, browserVersion: "79.0.3945", appVersion: "a".repeat(40), userAgent: "private" })).toMatchObject({ runtime: "static-lg", h264: "probably", webOS: true, browserVersion: "79.0.3945" });
    expect(safeGoalVideoCapabilities({ runtime: "arbitrary" })).toBeNull();
  });
});

describe("bounded publication evidence", () => {
  it("retains independent revisions and frame timing without accepting arbitrary payloads", () => {
    const input = { targetRevision: "100", configRevision: "2", publicationId: "playlist-B", correlationId: "trace-A",
      generation: 12, firstFrameAt: "2026-09-20T09:00:00Z", frameAfterBoundaryMs: 40,
      secret: "must-not-be-stored", sourceData: { name: "private" } };
    const result = safePublicationTrace(input);
    expect(result).toMatchObject({ targetRevision: "100", configRevision: "2", firstFrameAt: "2026-09-20T09:00:00.000Z", frameAfterBoundaryMs: 40 });
    expect(JSON.stringify(result)).not.toMatch(/secret|private|sourceData/);
    expect(safePublicationTrace({ ...input, targetRevision: "-1" })).toBeNull();
    expect(safePublicationTrace({ ...input, firstFrameAt: "bad", frameAfterBoundaryMs: Infinity })).toMatchObject({ firstFrameAt: null, frameAfterBoundaryMs: null });
  });
});

describe("bounded LG video probe reports",()=>{
  it("retains the diagnostic result without URLs, user agents, names or arbitrary messages",()=>{
    const raw={code:"LG-BLOB-MEMORY",createdAt:"2026-10-16T00:00:00Z",userAgent:"private-agent",url:"private-url",results:[{id:"blob",status:"fail",code:"private-message",url:"private-url"},{id:"secret-name",status:"pass"},{id:"cache",status:"pass"}]};
    expect(safeVideoProbe(raw)).toEqual({code:"LG-BLOB-MEMORY",createdAt:"2026-10-16T00:00:00.000Z",results:[{id:"blob",status:"fail"},{id:"cache",status:"pass"}]});
    expect(JSON.stringify(safeVideoProbe(raw))).not.toContain("private");
    expect(safeVideoProbe({...raw,code:"arbitrary-private-text"})).toBeNull();expect(safeVideoProbe({...raw,createdAt:"bad"})).toBeNull();
    expect(safeVideoProbe({...raw,results:Array.from({length:30},()=>raw.results[0])})?.results).toHaveLength(8);
  });
});
