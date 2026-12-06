import { describe, expect, it } from "vitest";

import { refreshHydratedReleaseEnvelope, type HydratedPlayerRelease } from "./player-cache";
import { getPlayerManifestForToken } from "./player-manifest";
import { matchesPlaybackPosition } from "./player-playback-transition";

function fixture() {
  const lookup = getPlayerManifestForToken("demo-online");
  if (!lookup.ok) throw new Error("Playback fixture missing");
  const envelope = structuredClone(lookup.body);
  envelope.target = {
    revision: "1", publicationId: "publication", configRevision: "1",
    assignmentSource: "screen", committedAt: envelope.fetchedAt
  };
  const release: HydratedPlayerRelease = { assets: [], objectUrls: {}, envelope };
  return { activeIndex: 0, release };
}

describe("playback transition compare-and-swap", () => {
  it("accepts the exact active playback position", () => {
    const expected = fixture();
    expect(matchesPlaybackPosition(expected, expected)).toBe(true);
  });

  it("retains a queued recovery after a real metadata/access refresh replaces the release object", () => {
    const expected = fixture();
    const freshEnvelope = structuredClone(expected.release.envelope);
    freshEnvelope.fetchedAt = "2026-12-06T18:00:00.000Z";
    const current = {
      ...expected,
      release: { ...expected.release, envelope: refreshHydratedReleaseEnvelope({
        cachedEnvelope: expected.release.envelope, freshEnvelope
      }) }
    };
    expect(current.release).not.toBe(expected.release);
    expect(current.release.envelope).not.toBe(expected.release.envelope);
    expect(matchesPlaybackPosition(current, expected)).toBe(true);
  });

  it("does not skip a second item when the position already advanced", () => {
    const expected = fixture();
    expect(matchesPlaybackPosition({ ...expected, activeIndex: 1 }, expected)).toBe(false);
  });

  for (const field of ["releaseId", "manifestHash", "tenantId", "playlistId"] as const) {
    it(`rejects a replaced ${field}`, () => {
      const expected = fixture();
      const envelope = structuredClone(expected.release.envelope);
      envelope.manifest[field] = "changed";
      expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, envelope } }, expected)).toBe(false);
    });
  }

  for (const field of ["id", "screenId"] as const) {
    it(`rejects a changed device ${field}`, () => {
      const expected = fixture();
      const envelope = structuredClone(expected.release.envelope);
      envelope.device[field] = "changed";
      expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, envelope } }, expected)).toBe(false);
    });
  }

  it("rejects a newer target even when it uses the same release", () => {
    const expected = fixture();
    const envelope = structuredClone(expected.release.envelope);
    envelope.target!.revision = "2";
    expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, envelope } }, expected)).toBe(false);
  });

  it("rejects changed dynamic facts within the same immutable release", () => {
    const expected = fixture();
    const envelope = structuredClone(expected.release.envelope);
    envelope.manifest.items[0]!.dynamicData = {
      schemaVersion: 1, configurationSnapshotId: "configuration", snapshotId: "snapshot",
      templateVersionId: "template", configurationHash: "a".repeat(64),
      contentHash: "b".repeat(64), dataRevision: 2
    };
    expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, envelope } }, expected)).toBe(false);
  });

  it("rejects replacement prepared resources even with identical metadata", () => {
    const expected = fixture();
    expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, assets: [] } }, expected)).toBe(false);
    expect(matchesPlaybackPosition({ ...expected, release: { ...expected.release, objectUrls: {} } }, expected)).toBe(false);
  });
});
