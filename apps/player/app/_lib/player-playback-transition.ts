import type { HydratedPlayerRelease } from "./player-cache";
import { matchdayWindowIdentity } from "./player-matchday-window";
import { screenCompositionDataIdentity, screenCompositionIdentity } from "./player-screen-composition";

type PlaybackPosition = { activeIndex: number; release: HydratedPlayerRelease };

export function matchesPlaybackPosition(current: PlaybackPosition, expected: PlaybackPosition) {
  if (current.activeIndex !== expected.activeIndex) return false;
  if (current.release === expected.release) return true;
  if (current.release.assets !== expected.release.assets ||
      current.release.objectUrls !== expected.release.objectUrls) return false;
  const actual = current.release.envelope;
  const previous = expected.release.envelope;
  return actual.device.id === previous.device.id && actual.device.screenId === previous.device.screenId &&
    actual.manifest.tenantId === previous.manifest.tenantId &&
    actual.manifest.playlistId === previous.manifest.playlistId &&
    actual.manifest.releaseId === previous.manifest.releaseId &&
    actual.manifest.manifestHash === previous.manifest.manifestHash &&
    actual.manifest.version === previous.manifest.version &&
    actual.manifest.items[current.activeIndex]?.id === previous.manifest.items[expected.activeIndex]?.id &&
    actual.manifest.sponsorPlan?.revisionId === previous.manifest.sponsorPlan?.revisionId &&
    actual.target?.revision === previous.target?.revision &&
    screenCompositionIdentity(actual) === screenCompositionIdentity(previous) &&
    screenCompositionDataIdentity(actual) === screenCompositionDataIdentity(previous) &&
    matchdayWindowIdentity(actual) === matchdayWindowIdentity(previous);
}
