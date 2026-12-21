"use client";
import type {PlayerMatchdayWindowReport} from "@veyocast/contracts";
import {PlayerMatchdayClock,armMatchdayExpiry,assertMatchdayWindowContinuity,matchdayExpiryHeader,matchdayExpiryVersion,matchdayRequestHeader,matchdayWindowIdentity,supportsMatchdayExpiry} from "../_lib/player-matchday-window";
import {hasVisibleMenuDomFrame,hasVisibleSyncDomFrame} from "../_lib/sync-dom-frame";
import {screenCompositionZoneFrameIdentity} from "../_lib/player-screen-composition";
import {syncOnzeTrotsCurrentHeader,syncOnzeTrotsCurrentVersion} from '../_lib/sync-player-capabilities';
import {supportsSyncDomV2,syncDynamicDomV2Version,supportsSyncOnzeTrotsV9,syncOnzeTrotsV9Header,syncOnzeTrotsV9Version,supportsSyncOnzeTrots,syncOnzeTrotsHeader,syncOnzeTrotsVersion,supportsSyncSlideDom,supportsSyncBackgrounds,syncBackgroundsHeader,syncBackgroundsVersion,syncPlayerRendererHeader,syncPlayerRendererVersion,syncEngagePagingHeader,syncEngagePagingVersion,syncDynamicRendererHeader,syncDynamicDomVersion,syncDynamicBinaryVersion} from "../_lib/sync-player-capabilities";
import {assertSyncDynamicEnvelopeContinuity} from '../_lib/sync-player-assets';
import {sourceDataNeedsBoundary} from '../_lib/player-source-data-boundary';
import { playerMediaFrameBackgroundStyle } from "../_lib/player-media-frame";

import { playerMediaTraffic } from "../_lib/media-traffic";

import {screenCompositionGeometry,type SyncDomFrameConfirmation,type SyncBinaryFrameConfirmation} from "@veyocast/contracts";
import {screenCompositionIdentity,screenCompositionDataIdentity,playerItemDataIdentity} from "../_lib/player-screen-composition";
import {ScreenCompositionBoundary,changedCompositionDataBoundaryZones} from "../_lib/screen-composition-boundary";
import {ScreenCompositionZone} from "./screen-composition-zone";
import {VerifiedEmptyZone} from "./verified-empty-zone";
import {PlayerMatchdayActions} from "./player-matchday-actions";
import {playerActivationIdentity} from "../_lib/player-dynamic-activation";

import { publicationTrace, type PublicationTrace } from "../_lib/publication-telemetry";

import { LatestPlayerTarget, type PlayerTargetToken } from "../_lib/latest-player-target";
import { publicationPlaybackOrder } from "../_lib/publication-playback-order";
import { matchesPlaybackPosition } from "../_lib/player-playback-transition";
import { goalVideoTelemetry, goalVideoCapabilities } from "../_lib/goal-video-telemetry";

/* eslint-disable @next/next/no-img-element -- Player media URLs come from release manifests and must render directly. */

import type { SponsorPlayEvent, SponsorPositionKey,SyncSlidePresentation } from "@veyocast/contracts";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type SetStateAction,
  type ReactNode
} from "react";

import {
  activateRelease,
  getEnvelopeCacheableAssets,
  hasSyncDomV2Envelope,
  readCompatibilityRelease,
  garbageCollectPersistedPlayerMedia,
  hydrateCachedRelease,
  hydrateMatchdayRecovery,
  hydratePreparedRelease,
  preparePendingRelease,
  readActiveRelease,
  readPreviousRelease,
  recoverDeviceTokenFromPersistedRelease,
  refreshHydratedReleaseEnvelope,
  revokeHydratedRelease,
  type HydratedPlayerRelease,
  type PlayerCachePhase
} from "../_lib/player-cache";
import {
  previousPlayerStorageKey,
  readAndMigrateStorageValue,
  removeCurrentAndPreviousStorageValues
} from "../_lib/brand-transition";
import {
  findFirstPlayableItemIndex,
  getNextPlayerVisibilityChangeDelayMs,
  getPlayerItemPlaybackDurationMs,
  isPlayerManifestItemPlayable,
  localStorageDeviceTokenKey,
  resolvePlayerItemPresentation,
  type PlayerManifestEnvelope,
  type PlayerManifestItem,
  type PlayerManifestProblem,
  type PlayerRuntimeState,
  type PlayerWaitingBranding,
  type PlayerWaitingContentEnvelope
} from "../_lib/player-manifest";
import {
  boundedActivation,
  itemRetryDelayMs,
  PublicationRecovery,
  VideoProgress,
  type VideoFailure,
  planPlayerRecovery,
  playerReloadCooldownMs,
  playerReloadLimit,
  type PlayerRecoveryAction
} from "../_lib/player-recovery";
import {
  clearPlayerContentCaches,
  parsePlayerCommands,
  readExecutedPlayerCommandNonces,
  rememberExecutedPlayerCommand,
  shouldExecutePlayerCommand,
  type PlayerCommand
} from "../_lib/player-commands";
import {
  fetchPlayerOrigin,
  formatPlayerTransportDiagnostic,
  playerConnectivityEventName,
  readPlayerConnectivity,
  readLatestPlayerTransportDiagnostic,
  type PlayerConnectivityEvent
} from "../_lib/player-connectivity";
import { resolveLgRemoteCommand } from "../_lib/lg-signage-bridge";
import {
  resolvePersistedPairingDelay
} from "../_lib/player-pairing-recovery";
import { parsePlayerTimestamp } from "../_lib/player-time";
import { entitlementRemainingDays, resolvePlayerEntitlementMode, verifyPlayerEntitlement } from "../_lib/player-entitlement";
import {
  appendSponsorProof,
  removeAcceptedSponsorProof,
  selectPlayerSponsor,
  type SponsorPlaybackSelection
} from "../_lib/player-sponsor";
import { consumePlayerRecoveryMarker } from "../_lib/player-recovery-marker";
import {
  currentPlayerApplicationVersion,
  playerVersionHeader,
  shouldReloadPlayerApplication
} from "../_lib/player-app-update";
import {
  createPairingMachineSnapshot,
  isDefinitiveCredentialError,
  pairingRequestWatchdog,
  transitionPairingMachine,
  withVisibleRecoveryHint,
  writePairingMachineSnapshot,
  type PairingMachineEvent,
  type PairingMachineSnapshot
} from "../_lib/player-pairing-machine";
import {
  advanceRecoveryInputSequence,
  createRecoveryInputSequenceState,
  playerRecoveryHoldDurationMs
} from "../_lib/player-recovery-input";
import {
  clearAutomationReport,
  queueAutomationHeartbeatConfirmation,
  readAutomationCapabilities,
  readAutomationReport,
  storeAutomationSync
} from "../_lib/player-automation";
import {
  defaultWatchdogTimeoutMs,
  resolvePlayerRuntimeTiming
} from "../_lib/player-runtime-config";
import {
  localStorageExecutedCommandsKey,
  localStorageInstallationCredentialKey,
  localStoragePairingCodeKey,
  localStoragePairingExpiryKey,
  localStoragePairingMachineKey,
  localStoragePairingProvisionAfterKey,
  localStoragePairingRequestNonceKey,
  localStoragePlayerInstanceKey,
  localStorageReloadTimestampsKey
} from "../_lib/player-storage";
import styles from "./player-playback.module.css";
import {SitesDynamicMedia} from "./sites-dynamic-media";
import {SyncStudioMedia} from "./sync-studio-media";
import {SyncDomBoundary,SyncDomFailure} from './sync-dom-boundary';
import { DynamicTemplateMedia } from "./dynamic-template-media";
import { EngagePlaybackMedia } from "./engage-playback-media";
import { YouTubePlaybackMedia } from "./youtube-playback-media";
import { PlayerRecoveryMenu } from "./player-recovery-menu";
import {
  LedScoresExperienceOverlay,
  useLedScoresRealtime,
  type ActiveLedScoresOverlay
} from "./ledscores-goal-overlay";
import type { LedScoresMatchState } from "../_lib/ledscores-match-experience";
import {
  themePresentationFromDynamicData,
  type FrozenPlayerTheme
} from "./player-presentation-theme";
import { playerSystemThemeAttributes } from "./player-system-theme";
import { SyncPlayerStatus } from "./sync-player-status";
import { initialPlayerPreparationStage, playerProblemStage } from "../_lib/player-status-presentation";

const waitingContentSyncIntervalMs = 5_000;
const maximumManifestSyncBackoffMs = 5 * 60_000;
const pairingClaimPollIntervalMs = 2_000;
const pairingProvisionCooldownMs = 5_000;
let volatilePlayerInstanceId: string | null = null;

function domTargetKey(envelope:PlayerManifestEnvelope){return `${envelope.manifest.releaseId}:${screenCompositionIdentity(envelope)}:${screenCompositionDataIdentity(envelope)}:${matchdayWindowIdentity(envelope)}`;}

export type PlaybackFailureCode =
  | "SYNC_DOM_ERROR"
  | "IMAGE_ERROR"
  | "VIDEO_ERROR"
  | VideoFailure
  | "VIDEO_PLAY_REJECTED"
  | "VIDEO_PROGRESS_TIMEOUT"
  | "VIDEO_STALLED_TIMEOUT"
  | "VIDEO_START_TIMEOUT";

type VideoSample = {
  progress: VideoProgress;
  element: HTMLVideoElement;
};
const PlaybackMonitor = React.createContext<{
  occurrence: string | null;
  sample: React.MutableRefObject<VideoSample | null>;
  progress: () => void;
} | null>(null);

type PlaybackErrorReport = {
  action: PlayerRecoveryAction;
  code: PlaybackFailureCode;
  itemId: string;
  occurredAt: string;
  recoveredAt?: string;
};

type PlaybackRuntimeState = Extract<
  PlayerRuntimeState,
  "PLAYING" | "DOWNLOADING" | "VERIFYING" | "SWITCH_PENDING" | "OFFLINE_PLAYING"
>;

type PlaybackRuntime = {
  activeIndex: number;
  publicationPass?: number[];
  pendingRelease?: HydratedPlayerRelease;
  release: HydratedPlayerRelease;
  state: PlaybackRuntimeState;
  syncMessage: string;
};

type WaitingContentRuntime = {
  branding?: PlayerWaitingBranding;
  device: PlayerWaitingContentEnvelope["device"];
  deviceToken: string;
  state: "READY";
  syncMessage: string;
};

type RuntimeView =
  | { state: "BOOTING" }
  | {
      state: "PAIRING_RETRY";
      errorCode?: string;
      reason: string;
      retryAt: string;
    }
  | { state: "UNPAIRED"; pairingCode?: string; expiresAt?: string }
  | { state: "SYNCING"; deviceToken: string }
  | WaitingContentRuntime
  | PlaybackRuntime
  | { state: "ERROR_RECOVERABLE" | "DISABLED"; error: PlayerManifestProblem["error"] };

type InstallationRuntime =
  | { status: "registering" }
  | { credential: string; status: "ready" }
  | { code: string; status: "unavailable" };

export function PlayerRuntime() {
  const [runtime, commitRuntime] = useState<RuntimeView>({ state: "BOOTING" });
  // Preparation can finish after a later origin request has failed. Derive
  // connectivity at the actual state commit, without restarting playback.
  const setRuntime = useCallback((update: SetStateAction<RuntimeView>) => {
    commitRuntime(current => {
      const next = typeof update === "function" ? update(current) : update;
      if (!isPlaybackRuntime(next) || readPlayerConnectivity() ||
          (next.state === "OFFLINE_PLAYING" && next.release.envelope.diagnostics.syncStatus === "offline")) return next;
      return { ...next, state: "OFFLINE_PLAYING", release: { ...next.release,
        envelope: withSyncDiagnostics(next.release.envelope, "offline", "VeyoCast-origin niet bereikbaar; geverifieerde lokale inhoud blijft actief.") } };
    });
  }, []);
  useEffect(() => {
    const observeOrigin = (event: Event) => {
      if (!(event as PlayerConnectivityEvent).detail.online) setRuntime(value => value);
    };
    window.addEventListener(playerConnectivityEventName, observeOrigin);
    return () => window.removeEventListener(playerConnectivityEventName, observeOrigin);
  }, [setRuntime]);
  const [initialPreparationPhase, setInitialPreparationPhase] = useState<PlayerCachePhase | null>(null);
  const [installation, setInstallation] = useState<InstallationRuntime>({
    status: "registering"
  });
  const installationRef=useRef(installation);
  installationRef.current=installation;
  const bootstrappedDeviceCredentialRef=useRef<string|null>(null);
  const browserDeviceCredential=typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('deviceToken')??readStoredDeviceToken();
  // Installation retries can replace their status object while a valid device
  // is already playing. Only a real device-credential change restarts that
  // session; registration/command recovery remains independent of its decoder.
  const runtimeBootstrapKey=browserDeviceCredential&&(installation.status!=='registering'||bootstrappedDeviceCredentialRef.current===browserDeviceCredential)
    ?`device:${browserDeviceCredential}`
    :installation.status==='ready'?`installation:${installation.credential}`
    :installation.status==='unavailable'?`unavailable:${installation.code}`:'registering';
  const [pairingRevision, setPairingRevision] = useState(0);
  const [recoveryMenuOpen, setRecoveryMenuOpen] = useState(false);
  const [installationDisplayId, setInstallationDisplayId] =
    useState("Onbekend");
  const [pairingMachine, setPairingMachine] = useState<PairingMachineSnapshot>(
    () => createPairingMachineSnapshot()
  );
  const compositionBoundaryRef=useRef(new ScreenCompositionBoundary());
  const zoneFramesRef=useRef(new Map<string,string>());
  const compositionAckRef=useRef<string|null>(null);
  const compositionAckInFlightRef=useRef(false);
  const [sponsorPaused,setSponsorPaused]=useState(false);
  const [durationOverrideMs, setDurationOverrideMs] = useState<number | null>(null);
  const [playbackAttempt, setPlaybackAttempt] = useState(0);
  const [playbackOccurrence, setPlaybackOccurrence] = useState(0);
  const mainOccurrenceRef = useRef<string | null>(null);
  const presentedMainOccurrenceRef = useRef<string | null>(null);
  mainOccurrenceRef.current = isPlaybackRuntime(runtime)
    ? playerActivationIdentity(runtime.release.envelope.manifest.releaseId, "main", runtime.activeIndex, playbackOccurrence)
    : null;
  const [playbackReadyRevision, setPlaybackReadyRevision] = useState(0);
  const publicationTraceRef = useRef<PublicationTrace | null>(null);
  const failedDomTargetsRef=useRef(new Set<string>()),domCommitRef=useRef<{key:string;signal:AbortSignal}|null>(null),domPersistedRef=useRef<string|null>(null);
  const preparationErrorRef = useRef<string | null>(null);
  const visibleSourceRef=useRef<SyncDomFrameConfirmation|SyncBinaryFrameConfirmation|null>(null);
  const signalReceivedAtRef = useRef<string | null>(null);
  const targetCommitRef = useRef<{ revision: string; at: string } | null>(null);
  const boundaryMonotonicRef = useRef<number | null>(null);
  const [visibilityRevision, setVisibilityRevision] = useState(0);
  const [watchdogTimeoutMs, setWatchdogTimeoutMs] = useState(defaultWatchdogTimeoutMs);
  const realtimeGoal = useLedScoresRealtime(
    isPlaybackRuntime(runtime),
    isPlaybackRuntime(runtime)
      ? runtime.release.envelope.manifest.releaseId
      : ""
  );
  const runtimeRef = useRef<RuntimeView>(runtime);
  const advancingRef = useRef(false);
  const advancingZoneRef = useRef(false);
  const deferredMainBoundaryRef = useRef<string | null>(null);
  const latestTargetRef = useRef(new LatestPlayerTarget());
  const pendingTargetRef = useRef<{ release: HydratedPlayerRelease; token: PlayerTargetToken;dataOnly?:boolean } | null>(null);
  const matchdayClockRef=useRef(new PlayerMatchdayClock());
  const matchdayWindowReportRef=useRef<PlayerMatchdayWindowReport|null>(null);
  const matchdayRestorationRef=useRef<{window:NonNullable<PlayerManifestEnvelope['matchdayWindow']>;releaseId:string;visibleKey?:string;compositionHash?:string|null}|null>(null);
  const matchdayRestoredReportRef=useRef<{report:PlayerMatchdayWindowReport;visibleKey:string}|null>(null);
  const matchdayRestoringRef=useRef(false);
  const matchdayRestorationTaskRef=useRef<Promise<void>|null>(null);
  const matchdayRestorationControllerRef=useRef<AbortController|null>(null);
  const matchdayPreFrameBoundaryRef=useRef<((itemId:string)=>void)|null>(null);
  const[matchdayFrameKey,setMatchdayFrameKey]=useState<string|null>(null);
  const matchdayFrameKeyRef=useRef<string|null>(null);
  const reportMatchdayWindow=useCallback((envelope:PlayerManifestEnvelope,phase:PlayerMatchdayWindowReport['phase'])=>{
    const window=envelope.matchdayWindow;if(!window)return;
    const old=matchdayWindowReportRef.current;
    const order={received:0,prepared:1,rendered:2,restored:3};
    if(old?.windowId===window.windowId&&old.contentHash===window.contentHash&&order[old.phase]>=order[phase])return;
    matchdayWindowReportRef.current={schemaVersion:1,publicationId:window.publicationId,targetId:window.targetId,windowId:window.windowId,contentHash:window.contentHash,releaseId:envelope.manifest.releaseId,phase,reportedAt:new Date().toISOString(),compositionId:envelope.composition?.published.id??null,compositionRevision:envelope.composition?.published.revision??null,compositionHash:window.compositionHash??null};
    sendHeartbeatRef.current?.();
  },[]);
  const retainCommittedMatchdayRestoration=useCallback((previous:PlayerManifestEnvelope,next:PlayerManifestEnvelope)=>{
    const earlier=matchdayRestorationRef.current;
    if(earlier?.visibleKey!==undefined&&earlier.visibleKey!==domTargetKey(next))matchdayRestorationRef.current=null;
    const window=previous.matchdayWindow;
    if(!window||matchdayWindowIdentity(previous)===matchdayWindowIdentity(next))return;
    // A new authorized target is not automatically an offered recovery. Match
    // the old window's complete immutable publication and composition first.
    const recovery=([['fallback',window.fallback],['ordinary',window.ordinary]]as const).find(([,candidate])=>
      candidate.manifest.tenantId===next.manifest.tenantId&&candidate.device.id===next.device.id&&candidate.device.screenId===next.device.screenId&&
      candidate.manifest.releaseId===next.manifest.releaseId&&candidate.manifest.manifestHash===next.manifest.manifestHash&&
      JSON.stringify(candidate.composition?.published??null)===JSON.stringify(next.composition?.published??null));
    if(!recovery)return;
    matchdayRestorationRef.current={window,releaseId:next.manifest.releaseId,visibleKey:domTargetKey(next),
      compositionHash:next.composition?(recovery[0]==='fallback'?window.fallbackCompositionHash:window.ordinaryCompositionHash)??null:null};
  },[]);
  const presentedReleaseIdRef = useRef<string | null>(null);
  const goalPausedRef = useRef(false);
  const screenGoalPaused=realtimeGoal.pauseUnderlay||Boolean(realtimeGoal.active&&isPlaybackRuntime(runtime)&&runtime.release.envelope.composition);
  const screenUnderlayPaused=screenGoalPaused||sponsorPaused;
  goalPausedRef.current = screenUnderlayPaused;
  const applicationReloadPendingRef = useRef(false);
  const consecutiveFailuresRef = useRef(0);
  const retryingItem = useRef<string | null>(null);
  const lastMovementReport = useRef(-Infinity);
  const activationRetryAt = useRef(0);
  const refreshAfterFailure = useRef(false);
  const [layerGeneration, setLayerGeneration] = useState(0);
  const domWriting = useRef<string | null>(null);
  const videoSample = useRef<VideoSample | null>(null);
  const failureDetails = useRef<Record<string, unknown> | null>(null);
  const blockedItems = useRef(new Map<string, number>());
  const recovery = useRef(new PublicationRecovery());
  const recoveryToken = useRef<PlayerTargetToken | null>(null);
  const retryAfter = useRef(0);
  const [neutral, setNeutral] = useState(false);
  const neutralRef = useRef(false);
  const showNeutral = useCallback((until: number) => {
    playbackReadyRef.current = false;
    neutralRef.current = true;
    retryAfter.current = until;
    setNeutral(true);
  }, []);
  const resumeLayer = useCallback(() => {
    neutralRef.current = false;
    retryAfter.current = 0;
    setNeutral(false);
  }, []);
  const waitingSince = useRef<number | null>(null);
  const lastProgress = useRef<number | null>(null);
  const lastReloadCommand = useRef<string | null>(null);
  const reloadProgress = useRef(false);
  const reportedMovement = useRef<string | null>(null);
  const occurrenceNumber = useRef(playbackOccurrence);
  occurrenceNumber.current = playbackOccurrence;
  useEffect(() => {
    try { lastReloadCommand.current = sessionStorage.getItem("veyocast.player.reloadCommand"); }
    catch { lastReloadCommand.current = null; }
  }, []);
  const desiredReleaseIdRef = useRef<string | null>(null);
  const hydratedReleasesRef = useRef<HydratedPlayerRelease[]>([]);
  const preparingCountRef = useRef(0);
  const lastPlaybackErrorRef = useRef<PlaybackErrorReport | null>(null);
  // A page reload is not proof of recovery. Carry only the unresolved incident
  // across that navigation and only for the device that reported it.
  const playbackDevice = isPlaybackRuntime(runtime) ? runtime.release.envelope.device.id : null;
  useLayoutEffect(() => {
    if (!playbackDevice) return;
    try {
      const key = "veyocast.player.reloadIncident";
      const stored = sessionStorage.getItem(key);
      if (!stored) return;
      sessionStorage.removeItem(key);
      const record = JSON.parse(stored) as { device: string; error: PlaybackErrorReport };
      const error = record?.error;
      if (record.device === playbackDevice && !lastPlaybackErrorRef.current && error && !error.recoveredAt &&
          /^[A-Z_]{1,60}$/.test(error.action) && /^[A-Z_]{1,60}$/.test(error.code) &&
          /^[a-zA-Z0-9_-]{1,100}$/.test(error.itemId) && Number.isFinite(Date.parse(error.occurredAt))) {
        lastPlaybackErrorRef.current = { action: error.action, code: error.code, itemId: error.itemId, occurredAt: error.occurredAt };
      }
    } catch { /* No session storage on some kiosk browsers. */ }
  }, [playbackDevice]);
  const reloadPage = useCallback(() => {
    const current = runtimeRef.current;
    const error = lastPlaybackErrorRef.current;
    if (error && !error.recoveredAt && isPlaybackRuntime(current)) {
      try {
        sessionStorage.setItem("veyocast.player.reloadIncident", JSON.stringify({ device: current.release.envelope.device.id, error }));
      } catch { /* The server already retains the last failure. */ }
    }
    window.location.reload();
  }, []);
  const sendHeartbeatRef = useRef<(() => void) | null>(null);
  const syncRetryRequestedRef = useRef<string | null>(null);
  const syncRetryAcknowledgedRef = useRef<string | null>(null);
  const playbackRefreshRef = useRef<(() => void) | null>(null);
  const handlePlaybackActivation = useCallback(() => playbackRefreshRef.current?.(), []);
  const playbackReadyRef = useRef(false);
  const pairingMachineRef = useRef<PairingMachineSnapshot>(pairingMachine);
  const playbackTimerStateRef = useRef<{
    key: string;
    remainingMs: number;
    startedAt: number | null;
  } | null>(null);
  runtimeRef.current = runtime;
  pairingMachineRef.current = pairingMachine;

  useEffect(() => {
    const root = document.documentElement;
    const stableTimer = window.setTimeout(() => {
      try {
        window.sessionStorage.removeItem(
          "veyocast.player.clientFallbackRetry.v1"
        );
      } catch {
        // Een geblokkeerde sessionStorage mag de Player niet blokkeren.
      }
      root.setAttribute("data-veyocast-player-stage", "runtime-stable");
    }, 10_000);

    root.setAttribute("data-veyocast-player-stage", "runtime-mounted");
    return () => {
      window.clearTimeout(stableTimer);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-veyocast-player-runtime-state",
      runtime.state
    );
  }, [runtime.state]);

  const transitionPairing = useCallback((event: PairingMachineEvent) => {
    const next = transitionPairingMachine(pairingMachineRef.current, event);
    pairingMachineRef.current = next;
    setPairingMachine(next);
    writePairingMachineSnapshot(
      window.localStorage,
      localStoragePairingMachineKey,
      next
    );
  }, []);

  const handleLocalRetry = useCallback(() => {
    setRecoveryMenuOpen(false);
    setPairingRevision((revision) => revision + 1);
  }, []);

  const handleLocalNewPairing = useCallback(async () => {
    setRecoveryMenuOpen(false);
    transitionPairing({ type: "RECOVERY_STARTED" });
    const deviceToken = readStoredDeviceToken();
    if (
      deviceToken &&
      installation.status === "ready"
    ) {
      await fetchPlayerOriginWithTimeout(
        "/api/player/pairing/unpair",
        {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${deviceToken}`,
            "X-VeyoCast-Installation-Credential":
              installation.credential
          },
          method: "POST"
        },
        8_000
      ).catch(() => undefined);
    }
    clearStoredPlayerIdentity();
    transitionPairing({ type: "RECOVERY_COMPLETED" });
    setPairingRevision((revision) => revision + 1);
  }, [installation, transitionPairing]);

  useEffect(() => {
    let holdTimer: number | undefined;
    let sequence = createRecoveryInputSequenceState();

    function clearHoldTimer() {
      if (holdTimer) {
        window.clearTimeout(holdTimer);
        holdTimer = undefined;
      }
    }

    function handleKeydown(event: KeyboardEvent) {
      if (recoveryMenuOpen || event.repeat) return;
      const command = resolveLgRemoteCommand(event);
      if (!command) return;

      const sequenceResult = advanceRecoveryInputSequence(
        sequence,
        command
      );
      sequence = sequenceResult.state;
      if (sequenceResult.opened) {
        clearHoldTimer();
        event.preventDefault();
        setRecoveryMenuOpen(true);
        return;
      }

      if (command === "enter") {
        clearHoldTimer();
        holdTimer = window.setTimeout(() => {
          setRecoveryMenuOpen(true);
        }, playerRecoveryHoldDurationMs);
      } else {
        clearHoldTimer();
      }
    }

    function handleKeyup(event: KeyboardEvent) {
      if (resolveLgRemoteCommand(event) === "enter") clearHoldTimer();
    }

    window.addEventListener("keydown", handleKeydown, true);
    window.addEventListener("keyup", handleKeyup, true);
    window.addEventListener("blur", clearHoldTimer);
    return () => {
      clearHoldTimer();
      window.removeEventListener("keydown", handleKeydown, true);
      window.removeEventListener("keyup", handleKeyup, true);
      window.removeEventListener("blur", clearHoldTimer);
    };
  }, [recoveryMenuOpen]);

  const stageMatchdayRestoration=useCallback(async()=>{
    if(matchdayRestorationTaskRef.current){await matchdayRestorationTaskRef.current;return;}
    const current=runtimeRef.current;
    if(!isPlaybackRuntime(current)||!current.release.envelope.matchdayWindow||!matchdayClockRef.current.expired(current.release.envelope,performance.now())||matchdayRestoringRef.current)return;
    const pending=pendingTargetRef.current;
    if(pending?.token.isCurrent()&&!matchdayClockRef.current.expired(pending.release.envelope,performance.now()))return;
    const window=current.release.envelope.matchdayWindow,deviceToken=readStoredDeviceToken();if(!deviceToken)return;
    matchdayRestoringRef.current=true;
    const task=(async()=>{
    try{
      const fallback=await hydrateMatchdayRecovery(current.release,kind=>kind==='active'?readActiveRelease(deviceToken):readPreviousRelease(deviceToken));
      const latest=runtimeRef.current;
      if(!isPlaybackRuntime(latest)||latest.release!==current.release){revokeHydratedRelease(fallback);return;}
      const newer=pendingTargetRef.current;if(newer?.token.isCurrent()&&!matchdayClockRef.current.expired(newer.release.envelope,performance.now())){revokeHydratedRelease(fallback);return;}
      matchdayRestorationControllerRef.current?.abort();const controller=new AbortController();matchdayRestorationControllerRef.current=controller;
      const token:PlayerTargetToken={generation:-Math.max(1,Math.round(performance.now()*1000)),signal:controller.signal,isCurrent:()=>!controller.signal.aborted&&readStoredDeviceToken()===deviceToken};
      hydratedReleasesRef.current.push(fallback);pendingTargetRef.current={release:fallback,token};
      if(hasSyncDomV2Envelope(fallback.envelope))domCommitRef.current={key:domTargetKey(fallback.envelope),signal:token.signal};
      matchdayRestorationRef.current={window,releaseId:fallback.envelope.manifest.releaseId};
      publicationTraceRef.current=publicationTrace(fallback.envelope,token.generation,null,null);
      setRuntime(value=>isPlaybackRuntime(value)&&value.release===current.release?{...value,pendingRelease:fallback,state:'SWITCH_PENDING',syncMessage:'Tijdelijk draaiboekvenster verlopen; geverifieerde gewone planning wacht op de natuurlijke wisselgrens.'}:value);
      // A candidate that never produced a frame has no running item clock.
      // Its existing visible zones still participate in the ordinary barrier.
      if(presentedMainOccurrenceRef.current!==mainOccurrenceRef.current){
        const item=current.release.envelope.manifest.items[current.activeIndex];
        if(item)queueMicrotask(()=>matchdayPreFrameBoundaryRef.current?.(item.id));
      }
    }catch{
      // Expired temporary content is never the fallback for failed recovery.
      setRuntime(value=>isPlaybackRuntime(value)&&value.release===current.release?{state:'READY',deviceToken,device:{...current.release.envelope.device,activeReleaseId:null,desiredReleaseId:null},branding:current.release.envelope.branding,syncMessage:'Tijdelijk venster verlopen; geen gewone publicatie kan nog volledig worden geverifieerd.'}:value);
    }finally{matchdayRestoringRef.current=false;}
    })();
    matchdayRestorationTaskRef.current=task;
    try{await task;}finally{if(matchdayRestorationTaskRef.current===task)matchdayRestorationTaskRef.current=null;}
  },[]);

  const recoverExpiredMatchdayCandidate=useCallback(async(candidate:NonNullable<typeof pendingTargetRef.current>)=>{
    const window=candidate.release.envelope.matchdayWindow!;
    const keys=new Set(getEnvelopeCacheableAssets(window.fallback).map(asset=>asset.cacheKey));
    const restored=await hydratePreparedRelease({envelope:window.fallback,assets:candidate.release.assets.filter(asset=>keys.has(asset.cacheKey))});
    if(!candidate.token.isCurrent()||pendingTargetRef.current!==candidate){revokeHydratedRelease(restored);return null;}
    hydratedReleasesRef.current.push(restored);
    const replacement={release:restored,token:candidate.token};pendingTargetRef.current=replacement;
    if(hasSyncDomV2Envelope(restored.envelope))domCommitRef.current={key:domTargetKey(restored.envelope),signal:candidate.token.signal};
    matchdayRestorationRef.current={window,releaseId:restored.envelope.manifest.releaseId};
    publicationTraceRef.current=publicationTrace(restored.envelope,candidate.token.generation,null,null);
    return replacement;
  },[]);

  const armRecovery = useCallback((token: PlayerTargetToken) => {
    if (!token.isCurrent()) return;
    recoveryToken.current = token;
    recovery.current.start(token.generation, performance.now());
  }, []);

  const advancePlayback = useCallback(async (itemId: string, recoveryMessage?: string, zoneBoundary = false, pageBoundary = false) => {
    if (goalPausedRef.current) return;
    if (advancingRef.current) {
      if (!zoneBoundary && !pageBoundary && advancingZoneRef.current) deferredMainBoundaryRef.current = itemId;
      return;
    }
    const before=runtimeRef.current;
    if(isPlaybackRuntime(before)&&before.release.envelope.matchdayWindow&&matchdayClockRef.current.expired(before.release.envelope,performance.now())){
      await stageMatchdayRestoration();
      if(advancingRef.current)return;
    }
    const currentSnapshot = runtimeRef.current;
    if (!isPlaybackRuntime(currentSnapshot)) return;
    let snapshot:PlaybackRuntime=currentSnapshot;
    const activeItem = snapshot.release.envelope.manifest.items[snapshot.activeIndex];
    if (!activeItem || activeItem.id !== itemId) return;
    if (zoneBoundary) {
      const candidate = pendingTargetRef.current;
      const nextItem = candidate?.release.envelope.manifest.items[snapshot.activeIndex];
      // A zone can accept facts while an unchanged main item keeps its own
      // clock. Changed main facts still require that main renderer's boundary.
      if (!candidate?.dataOnly || !nextItem || playerItemDataIdentity(activeItem) !== playerItemDataIdentity(nextItem)) return;
    }
    if (!zoneBoundary && applicationReloadPendingRef.current && !pendingTargetRef.current && !lastPlaybackErrorRef.current) {
      applicationReloadPendingRef.current = false;
      window.location.reload();
      return;
    }
    advancingRef.current = true;
    advancingZoneRef.current = zoneBoundary;
    let retryBoundary = false;
    let acceptedData = false;
    let heldDataZones:readonly string[]|null = null;
    try {
      let pending = pendingTargetRef.current;
      if(pending&&matchdayClockRef.current.expired(pending.release.envelope,performance.now())){
        pending=await recoverExpiredMatchdayCandidate(pending);if(!pending)return;
      }
      const deviceToken = readStoredDeviceToken();
      if (pending && deviceToken && pending.token.isCurrent()) {
        if (lastPlaybackErrorRef.current && !lastPlaybackErrorRef.current.recoveredAt) armRecovery(pending.token);
        const commit = async (target: NonNullable<typeof pending>) => {
          recovery.current.phase = "COMMIT";
          if (!target.token.isCurrent() || pendingTargetRef.current !== target) throw Error("TARGET_SUPERSEDED");
          if (!hasSyncDomV2Envelope(target.release.envelope)) {
            await boundedActivation(signal => activateRelease({ assets: target.release.assets, deviceToken,
              envelope: target.release.envelope, signal }), target.token.signal, 5_000);
          }
          if (target.token.isCurrent()) recovery.current.phase = "FRAME";
        };
        if(pending.dataOnly){
          heldDataZones=changedCompositionDataBoundaryZones(snapshot.release.envelope,pending.release.envelope);
          const zonesHeld=heldDataZones===null
            ?await compositionBoundaryRef.current.holdAll(pending.token.signal)
            :await compositionBoundaryRef.current.holdZones(heldDataZones,pending.token.signal);
          if(!zonesHeld||!pending.token.isCurrent()){retryBoundary=true;return;}
          if(matchdayClockRef.current.expired(pending.release.envelope,performance.now())){await recoverExpiredMatchdayCandidate(pending);retryBoundary=true;return;}
          try{
            await commit(pending);
            if(matchdayClockRef.current.expired(pending.release.envelope,performance.now())){retryBoundary=true;return;}
            if(!pending.token.isCurrent()||pendingTargetRef.current!==pending){retryBoundary=true;return;}
            pendingTargetRef.current=null;
            acceptedData = true;
            retainCommittedMatchdayRestoration(snapshot.release.envelope,pending.release.envelope);
            snapshot={...snapshot,release:pending.release,pendingRelease:undefined,state:'PLAYING',syncMessage:'Actuele brongegevens gewisseld na de huidige slide; publicatie en volgorde zijn behouden.'};
            runtimeRef.current=snapshot;setRuntime(snapshot);
            if (zoneBoundary) return;
            if (pageBoundary) {
              // Accepted facts restart their renderer clocks within the same
              // occurrence. A natural page boundary is not a new playlist turn.
              playbackReadyRef.current = false;
              setPlaybackAttempt(attempt => attempt + 1);
              return;
            }
            // A one-item data loop keeps the mounted renderer and verified fonts.
            // Its semantic identity resets only the page/motion clock.
            if(snapshot.release.envelope.manifest.items.length===1&&(snapshot.release.envelope.manifest.items[0]?.syncDynamic?.schemaVersion===2||snapshot.release.envelope.manifest.items[0]?.menuDom)){playbackReadyRef.current=false;setPlaybackAttempt(attempt=>attempt+1);setPlaybackOccurrence(value=>value+1);return;}
          }catch{ /* Current complete content keeps playing; retry at a later boundary. */ }
        }else{
        let order = publicationPlaybackOrder(
          snapshot.release.envelope.manifest, pending.release.envelope.manifest,
          snapshot.activeIndex,
          pending.release.envelope.target?.assignmentSource === "schedule" || Boolean(pending.release.envelope.manifest.sponsorPlan)
        );
        if(!order.length&&(pending.release.envelope.matchdayWindow||matchdayRestorationRef.current?.releaseId===pending.release.envelope.manifest.releaseId))order=[Math.max(0,findFirstPlayableItemIndex(pending.release.envelope.manifest.items))];
        if (order.length) {
          const trace = publicationTraceRef.current;
          if (trace?.releaseId === pending.release.envelope.manifest.releaseId) {
            trace.boundaryAt ??= new Date().toISOString();
            boundaryMonotonicRef.current = performance.now();
          }
          if(!(await compositionBoundaryRef.current.holdAll(pending.token.signal))||!pending.token.isCurrent()){retryBoundary=true;return;}
          if(matchdayClockRef.current.expired(pending.release.envelope,performance.now())){
            pending=await recoverExpiredMatchdayCandidate(pending);if(!pending)return;
            order=publicationPlaybackOrder(snapshot.release.envelope.manifest,pending.release.envelope.manifest,snapshot.activeIndex,false);
            if(!order.length)order=[Math.max(0,findFirstPlayableItemIndex(pending.release.envelope.manifest.items))];
          }
          let committed = false;
          try {
            await commit(pending);
            if(matchdayClockRef.current.expired(pending.release.envelope,performance.now())){retryBoundary=true;return;}
            committed = true;
          } catch {
            if (pending.token.isCurrent()) {
              setRuntime((value) => isPlaybackRuntime(value) ? { ...value,
                syncMessage: "Publicatie kon niet lokaal worden opgeslagen; huidige inhoud blijft spelen." } : value);
            }
          }
          if (!pending.token.isCurrent() || pendingTargetRef.current !== pending) { retryBoundary = true; return; }
          if (!committed && recoveryToken.current === pending.token) {
            activationRetryAt.current = performance.now() + 1500;
            showNeutral(activationRetryAt.current);
            return;
          }
          if (committed) {
            retryingItem.current = null;
            activationRetryAt.current = 0;
            blockedItems.current.clear();
            resumeLayer();
            waitingSince.current = null;
            zoneFramesRef.current.clear();
            retainCommittedMatchdayRestoration(snapshot.release.envelope,pending.release.envelope);
            pendingTargetRef.current = null;
            playbackReadyRef.current = false;
            setPlaybackAttempt((attempt) => attempt + 1);
            setPlaybackOccurrence(value => value + 1);
            const next: PlaybackRuntime = { activeIndex: order[0]!, publicationPass: order.slice(1),
              release: pending.release, state: "PLAYING",
              syncMessage: "Publicatie gewisseld na de huidige slide; wacht op zichtbare bevestiging." };
            runtimeRef.current = next;
            setRuntime(next);
            return;
          }
        }
        }
      }
      // A failed or superseded facts candidate cannot turn a zone/page
      // boundary into the end of the unchanged main playlist occurrence.
      if (zoneBoundary || pageBoundary) return;
      const available = (item: PlayerManifestItem) => isPlayerManifestItemPlayable(item) &&
        (blockedItems.current.get(item.id) ?? 0) <= performance.now();
      const items = snapshot.release.envelope.manifest.items;
      const pass = snapshot.publicationPass?.filter((index) => {
        const item = snapshot.release.envelope.manifest.items[index];
        return item && available(item);
      });
      let nextIndex = pass?.[0] ?? -1;
      const start = snapshot.publicationPass ? 0 : snapshot.activeIndex + 1;
      for (let offset = 0; nextIndex < 0 && offset < items.length; offset++) {
        const index = (start + offset) % items.length;
        if (available(items[index]!)) nextIndex = index;
      }
      if (nextIndex < 0) {
        if (blockedItems.current.size) showNeutral(performance.now() + itemRetryDelayMs);
        return;
      }
      resumeLayer();
      playbackReadyRef.current = false;
      setPlaybackAttempt((attempt) => attempt + 1);
      setPlaybackOccurrence(value => value + 1);
      setRuntime((value) => isPlaybackRuntime(value) && matchesPlaybackPosition(value, snapshot)
        ? { ...value, activeIndex: nextIndex, publicationPass: pass?.length ? pass.slice(1) : undefined,
            syncMessage: recoveryMessage ?? value.syncMessage } : value);
    } finally {
      advancingRef.current = false;
      advancingZoneRef.current = false;
      if(heldDataZones===null)compositionBoundaryRef.current.resumeAll(acceptedData);
      else compositionBoundaryRef.current.resumeZones(heldDataZones,acceptedData);
      if (retryBoundary && !neutralRef.current) void advancePlayback(itemId, recoveryMessage, zoneBoundary, pageBoundary);
      const deferredMain = deferredMainBoundaryRef.current;
      deferredMainBoundaryRef.current = null;
      if (deferredMain) void advancePlayback(deferredMain);
    }
  }, [armRecovery, resumeLayer, showNeutral, stageMatchdayRestoration,recoverExpiredMatchdayCandidate,retainCommittedMatchdayRestoration]);
  matchdayPreFrameBoundaryRef.current=itemId=>{void advancePlayback(itemId);};

  useEffect(()=>{
    if(!isPlaybackRuntime(runtime)||!runtime.release.envelope.matchdayWindow)return;
    return armMatchdayExpiry(matchdayClockRef.current,runtime.release.envelope,()=>void stageMatchdayRestoration(),()=>performance.now(),(callback,delay)=>window.setTimeout(callback,delay),timer=>window.clearTimeout(timer));
  },[runtime,stageMatchdayRestoration]);

  const restorePersistedLastKnownGood = useCallback(async () => {
    const expected = runtimeRef.current;
    if (!isPlaybackRuntime(expected) || expected.release.envelope.matchdayWindow) return false;
    const deviceToken = readStoredDeviceToken();
    if (!deviceToken) return false;
    const cachedRelease = await readActiveRelease(deviceToken);
    if (!cachedRelease || cachedRelease.envelope.manifest.releaseId !== expected.release.envelope.manifest.releaseId) return false;
    cachedRelease.envelope.entitlementVerified = cachedRelease.envelope.entitlement
      ? await verifyPlayerEntitlement(cachedRelease.envelope.entitlement)
      : true;

    try {
      const hydratedRelease = await hydrateCachedRelease({
        ...cachedRelease,
        envelope: withSyncDiagnostics(
          cachedRelease.envelope,
          "offline",
          "watchdog herstelde last-known-good release"
        )
      });
      if (runtimeRef.current !== expected || pendingTargetRef.current) {
        revokeHydratedRelease(hydratedRelease);
        return true;
      }
      hydratedReleasesRef.current.push(hydratedRelease);
      playbackReadyRef.current = false;
      setPlaybackAttempt((attempt) => attempt + 1);
      setPlaybackOccurrence(value => value + 1);
      setRuntime({
        activeIndex: resolveInitialPlaybackIndex(hydratedRelease),
        release: hydratedRelease,
        state: "OFFLINE_PLAYING",
        syncMessage: "Playbackfout: last-known-good release is opnieuw geladen."
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const enterReloadCooldown = useCallback((message: string) => {
    const now = Date.now();
    const next = Math.min(...readReloadTimestamps(now)) + playerReloadCooldownMs;
    showNeutral(performance.now() + Math.min(itemRetryDelayMs, Math.max(1000, next - now)));
    setRuntime((currentRuntime) =>
      isPlaybackRuntime(currentRuntime)
        ? { ...currentRuntime, syncMessage: message }
        : currentRuntime
    );
    sendHeartbeatRef.current?.();
  }, [showNeutral]);

  const performControlledReload = useCallback(() => {
    const now = Date.now();
    const timestamps = readReloadTimestamps(now);
    const action = planPlayerRecovery({
      consecutiveFailures: 5,
      now,
      reloadTimestamps: timestamps
    });

    if (action !== "CONTROLLED_RELOAD") {
      enterReloadCooldown("Playbackherstel is afgekoeld om een oneindige reloadloop te voorkomen.");
      return;
    }

    writeReloadTimestamps([...timestamps, now]);
    reloadPage();
  }, [enterReloadCooldown, reloadPage]);

  const confirmProgress = useCallback(() => {
    const current = runtimeRef.current;
    if (!isPlaybackRuntime(current) || !playbackReadyRef.current || neutralRef.current ||
        presentedReleaseIdRef.current !== current.release.envelope.manifest.releaseId ||
        presentedMainOccurrenceRef.current !== mainOccurrenceRef.current) return;
    const active = current.release.envelope.manifest.items[current.activeIndex];
    if (active?.kind === "video" && !active.sitesStudioPresentation && !videoSample.current?.progress.moving) return;
    const firstMovement = reportedMovement.current !== mainOccurrenceRef.current;
    if (videoSample.current) lastProgress.current = videoSample.current.progress.lastProgress;
    else if (firstMovement) lastProgress.current = performance.now();
    reportedMovement.current = mainOccurrenceRef.current;
    if (firstMovement && lastReloadCommand.current) reloadProgress.current = true;
    const reportMovement = firstMovement && videoSample.current && performance.now() - lastMovementReport.current >= 30_000;
    if (reportMovement) lastMovementReport.current = performance.now();
    consecutiveFailuresRef.current = 0;
    const error = lastPlaybackErrorRef.current;
    if (error && !error.recoveredAt) {
      lastPlaybackErrorRef.current = { ...error, recoveredAt: new Date().toISOString() };
      sendHeartbeatRef.current?.();
    } else if (reportMovement) sendHeartbeatRef.current?.();
  }, []);

  const acknowledgeVisibleComposition=useCallback(async()=>{
    const snapshot=runtimeRef.current;if(!isPlaybackRuntime(snapshot)||!playbackReadyRef.current)return;
    const composition=snapshot.release.envelope.composition;
    if(composition&&Object.entries(composition.zones).some(([id,zone])=>zoneFramesRef.current.get(id)!==screenCompositionZoneFrameIdentity(zone)))return;
    const commit=domCommitRef.current,visibleKey=domTargetKey(snapshot.release.envelope),deviceToken=readStoredDeviceToken();
    if(hasSyncDomV2Envelope(snapshot.release.envelope)&&commit?.key===visibleKey&&domPersistedRef.current!==visibleKey&&deviceToken&&!commit.signal.aborted){
      if (domWriting.current === visibleKey) return;
      domWriting.current = visibleKey;
      try {
        await boundedActivation(signal => activateRelease({ assets: snapshot.release.assets, deviceToken,
          envelope: snapshot.release.envelope, signal }), commit.signal, 5_000);
        if (commit.signal.aborted || !playbackReadyRef.current) return;
        domPersistedRef.current = visibleKey;
      } catch { return; }
      finally { if (domWriting.current === visibleKey) domWriting.current = null; }
    }
    if(commit?.signal.aborted&&hasSyncDomV2Envelope(snapshot.release.envelope)||!isPlaybackRuntime(runtimeRef.current)||domTargetKey(runtimeRef.current.release.envelope)!==visibleKey)return;
    presentedReleaseIdRef.current=snapshot.release.envelope.manifest.releaseId;
    if (!pendingTargetRef.current && preparationErrorRef.current?.startsWith("RECOVERY_FRAME_")) preparationErrorRef.current = null;
    if (!pendingTargetRef.current && recovery.current.phase === "FRAME") {
      recovery.current.clear();
      recoveryToken.current = null;
    }
    confirmProgress();
    if(snapshot.release.envelope.matchdayWindow||matchdayFrameKeyRef.current){matchdayFrameKeyRef.current=visibleKey;setMatchdayFrameKey(visibleKey);}
    const trace=publicationTraceRef.current,newFrame=trace?.releaseId===presentedReleaseIdRef.current&&!trace.firstFrameAt;if(newFrame){trace.firstFrameAt=new Date().toISOString();if(boundaryMonotonicRef.current!==null)trace.frameAfterBoundaryMs=Math.round(performance.now()-boundaryMonotonicRef.current);}
    if(snapshot.release.envelope.matchdayWindow)reportMatchdayWindow(snapshot.release.envelope,'rendered');
    const restoring=matchdayRestorationRef.current;
    if(restoring?.releaseId===presentedReleaseIdRef.current&&(restoring.visibleKey===undefined||restoring.visibleKey===visibleKey)){
      const report:PlayerMatchdayWindowReport={schemaVersion:1,publicationId:restoring.window.publicationId,targetId:restoring.window.targetId,windowId:restoring.window.windowId,contentHash:restoring.window.contentHash,releaseId:restoring.releaseId,phase:'restored',reportedAt:new Date().toISOString(),compositionId:snapshot.release.envelope.composition?.published.id??null,compositionRevision:snapshot.release.envelope.composition?.published.revision??null,compositionHash:restoring.visibleKey!==undefined?restoring.compositionHash??null:snapshot.release.envelope.composition?restoring.releaseId===restoring.window.fallback.manifest.releaseId?restoring.window.fallbackCompositionHash??null:restoring.releaseId===restoring.window.ordinary.manifest.releaseId?restoring.window.ordinaryCompositionHash??null:null:null};
      matchdayWindowReportRef.current=report;
      matchdayRestoredReportRef.current={report,visibleKey};
      matchdayRestorationRef.current=null;sendHeartbeatRef.current?.();
    }
    if(newFrame && (composition || hasSyncDomV2Envelope(snapshot.release.envelope)))sendHeartbeatRef.current?.();
    if(!composition)return;
    const revision=snapshot.release.envelope.target?.revision,token=readStoredDeviceToken();if(!revision||!token||compositionAckInFlightRef.current)return;
    const key=`${composition.published.id}:${revision}`;if(compositionAckRef.current===key)return;
    compositionAckInFlightRef.current=true;const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),8000);
    try{const result=await fetchPlayerOrigin("/api/player/composition/ack",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({compositionId:composition.published.id,targetRevision:revision}),signal:controller.signal});if(result.ok&&isPlaybackRuntime(runtimeRef.current)&&runtimeRef.current.release.envelope.composition?.published.id===composition.published.id&&runtimeRef.current.release.envelope.target?.revision===revision){compositionAckRef.current=key;if(matchdayRestoredReportRef.current)sendHeartbeatRef.current?.();}}catch{ /* Retry after the next actual-frame or heartbeat check. */ }finally{window.clearTimeout(timeout);compositionAckInFlightRef.current=false;}
  },[confirmProgress,reportMatchdayWindow]);
  const handleZoneFrame=useCallback((zoneId:"side"|"bottom",releaseId:string)=>{zoneFramesRef.current.set(zoneId,releaseId);void acknowledgeVisibleComposition();},[acknowledgeVisibleComposition]);
  const handlePlaybackReady = useCallback((itemId: string, occurrenceKey: string, dataIdentity: string) => {
    const currentRuntime = runtimeRef.current;
    if (!isPlaybackRuntime(currentRuntime)) return;
    const activeItem =
      currentRuntime.release.envelope.manifest.items[currentRuntime.activeIndex];
    if (activeItem?.id !== itemId || mainOccurrenceRef.current !== occurrenceKey || playerItemDataIdentity(activeItem) !== dataIdentity) return;
    // Readiness may reset for fresh facts, but this monotone proof survives
    // until the actual playlist occurrence changes.
    presentedMainOccurrenceRef.current = occurrenceKey;
    const binary=activeItem.syncDynamicBinary;
    visibleSourceRef.current=activeItem.menuDom&&activeItem.menuDom.presentation.kind==='dynamic'?{schemaVersion:2,itemId,configurationSnapshotId:activeItem.menuDom.configurationSnapshotId,dataRevision:activeItem.menuDom.dataRevision,contentHash:activeItem.menuDom.contentHash,rendererVersion:activeItem.menuDom.presentation.configuration.rendererVersion}:activeItem.syncDynamic?.schemaVersion===2?{schemaVersion:2,itemId,configurationSnapshotId:activeItem.syncDynamic.configurationSnapshotId,dataRevision:activeItem.syncDynamic.dataRevision,contentHash:activeItem.syncDynamic.contentHash,rendererVersion:activeItem.syncDynamic.presentation.rendererVersion}:binary&&Number.isSafeInteger(binary.dataRevision)&&Number(binary.dataRevision)>0?{schemaVersion:1,transport:'binary',itemId,configurationSnapshotId:binary.configurationSnapshotId,dataRevision:binary.dataRevision!,contentHash:binary.contentHash}:null;
    if (!playbackReadyRef.current) setPlaybackReadyRevision((revision) => revision + 1);
    playbackReadyRef.current = true;
    void acknowledgeVisibleComposition();
    sendHeartbeatRef.current?.();
  }, [acknowledgeVisibleComposition]);

  const handlePlaybackBoundary = useCallback((itemId: string) => {
    if (pendingTargetRef.current?.token.isCurrent()) void advancePlayback(itemId, undefined, false, true);
  }, [advancePlayback]);

  const handleZoneBoundary = useCallback(() => {
    const current = runtimeRef.current;
    if (isPlaybackRuntime(current) && pendingTargetRef.current?.dataOnly) {
      const active = current.release.envelope.manifest.items[current.activeIndex];
      if (active) void advancePlayback(active.id, undefined, true);
    }
  }, [advancePlayback]);

  const handlePlaybackEnded = useCallback((itemId: string) => {
    retryingItem.current = null;
    void advancePlayback(itemId);
  }, [advancePlayback]);

  const handlePlaybackFailure = useCallback(async (
    itemId: string,
    code: PlaybackFailureCode
  ) => {
    const currentRuntime = runtimeRef.current;
    if (!isPlaybackRuntime(currentRuntime)) return;
    const activeItem =
      currentRuntime.release.envelope.manifest.items[currentRuntime.activeIndex];
    if (activeItem?.id !== itemId) return;

    if(code==='SYNC_DOM_ERROR'){
      const failedKey=domTargetKey(currentRuntime.release.envelope),failed=failedDomTargetsRef.current;
      failed.add(failedKey);if(failed.size>50)failed.delete(failed.values().next().value!);
      preparationErrorRef.current='SYNC_DOM_RENDER_FAILED';latestTargetRef.current.cancel();pendingTargetRef.current=null;
      lastPlaybackErrorRef.current={action:'RESTORE_LAST_KNOWN_GOOD',code,itemId,occurredAt:new Date().toISOString()};
      const token=readStoredDeviceToken();
      if(token){
        const active=await readActiveRelease(token),previous=await readPreviousRelease(token),compatible=await readCompatibilityRelease(token);
        for(const candidate of [active,previous,compatible]){
          if(!candidate||failed.has(domTargetKey(candidate.envelope)))continue;
          try{
            const restored=await hydrateCachedRelease(candidate);
            const current=runtimeRef.current;
            if(!isPlaybackRuntime(current)||domTargetKey(current.release.envelope)!==failedKey){revokeHydratedRelease(restored);return;}
            hydratedReleasesRef.current.push(restored);playbackReadyRef.current=false;setPlaybackAttempt(value=>value+1);setPlaybackOccurrence(value=>value+1);
            setRuntime({state:'OFFLINE_PLAYING',release:restored,activeIndex:resolveInitialPlaybackIndex(restored),syncMessage:'De laatste correcte uitzending is hersteld; nieuwe brongegevens konden niet veilig worden getoond.'});
            return;
          }catch{ /* Try the preserved compatibility release next. */ }
        }
        const current=runtimeRef.current;if(!isPlaybackRuntime(current)||domTargetKey(current.release.envelope)!==failedKey)return;
        setRuntime({state:'READY',deviceToken:token,device:{...currentRuntime.release.envelope.device,activeReleaseId:null,desiredReleaseId:null},branding:currentRuntime.release.envelope.branding,syncMessage:'De weergave kon niet veilig starten. De schermkoppeling blijft behouden; herstel de bron of probeer een nieuwe versie.'});
      }
      return;
    }

    const now = Date.now();
    playbackReadyRef.current = false;
    reloadProgress.current = false;
    const sample = videoSample.current;
    if (sample) {
      const video = sample.element;
      failureDetails.current = {
        mediaError: video.error?.code ?? 0, ready: video.readyState, network: video.networkState,
        positionMs: Math.round(video.currentTime * 1000), durationMs: Math.round(video.duration * 1000),
        width: video.videoWidth, height: video.videoHeight, layers: document.querySelectorAll("video").length,
        source: video.currentSrc.startsWith("blob:") ? "blob" : video.currentSrc.includes("/__veyocast-player-cache/") ? "cache" : "direct",
        hidden: document.hidden, frames: sample.progress.frames, paused: video.paused
      };
    }
    const action = planPlayerRecovery({
      consecutiveFailures: Math.max(consecutiveFailuresRef.current, retryingItem.current === itemId ? 1 : 0),
      now,
      reloadTimestamps: readReloadTimestamps(now)
    });
    consecutiveFailuresRef.current += 1;
    retryingItem.current = action === "RETRY_ITEM" ? itemId : null;
    lastPlaybackErrorRef.current = {
      action,
      code,
      itemId,
      occurredAt: new Date(now).toISOString()
    };

    sendHeartbeatRef.current?.();
    if (pendingTargetRef.current?.token.isCurrent()) {
      armRecovery(pendingTargetRef.current.token);
      await advancePlayback(itemId, `Playbackfout ${code}: nieuwste speelklaar doel wordt gebruikt.`);
      return;
    }
    if (action !== "RETRY_ITEM") {
      blockedItems.current.set(itemId, performance.now() + itemRetryDelayMs);
      const alternatives = currentRuntime.release.envelope.manifest.items.some(item =>
        isPlayerManifestItemPlayable(item) && (blockedItems.current.get(item.id) ?? 0) <= performance.now());
      if (!alternatives) {
        if (readReloadTimestamps(now).length >= playerReloadLimit) {
          lastPlaybackErrorRef.current.action = "REPORT_ERROR_AND_COOLDOWN";
          enterReloadCooldown("Automatisch herladen is begrensd. Nieuwe publicaties blijven beschikbaar.");
        } else if (action === "CONTROLLED_RELOAD") performControlledReload();
        else showNeutral(performance.now() + itemRetryDelayMs);
        sendHeartbeatRef.current?.();
        return;
      }
    }
    if (action === "RETRY_ITEM") {
      playbackReadyRef.current = false;
      setPlaybackAttempt((attempt) => attempt + 1);
      setPlaybackOccurrence(value => value + 1);
      setRuntime((value) =>
        isPlaybackRuntime(value)
          ? { ...value, syncMessage: `Playbackfout ${code}: huidig item wordt één keer opnieuw geprobeerd.` }
          : value
      );
      return;
    }
    if (action === "SKIP_ITEM") {
      await advancePlayback(itemId, `Playbackfout ${code}: niet-speelbaar item is overgeslagen.`);
      return;
    }
    if (action === "REINITIALIZE_PLAYER") setLayerGeneration(value => value + 1);
    if (action === "RESTART_LOOP" || action === "REINITIALIZE_PLAYER") {
      await advancePlayback(itemId, "Playbackherstel: probleemitem overgeslagen; nieuwste doel blijft behouden.");
      return;
    }
    // Never rewind to an already quarantined asset while another item can play.
    if (lastPlaybackErrorRef.current) lastPlaybackErrorRef.current.action = "SKIP_ITEM";
    await advancePlayback(itemId, "Playbackherstel: volgend beschikbaar item.");
  }, [advancePlayback, armRecovery, enterReloadCooldown, performControlledReload, showNeutral]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = runtimeRef.current;
      if (!isPlaybackRuntime(current) || goalPausedRef.current || document.hidden) return;
      const item = current.release.envelope.manifest.items[current.activeIndex];
      if (!item) return;
      const now = performance.now();
      const pending = pendingTargetRef.current;
      const error = lastPlaybackErrorRef.current;
      if (recoveryToken.current && !recoveryToken.current.isCurrent()) {
        recovery.current.clear();
        recoveryToken.current = null;
      }
      if (pending?.token.isCurrent() && error && !error.recoveredAt) armRecovery(pending.token);
      if (recovery.current.remaining(now) === 0) {
        preparationErrorRef.current = "RECOVERY_" + recovery.current.phase + "_TIMEOUT";
        recovery.current.clear();
        recoveryToken.current = null;
        if (pending?.token.isCurrent()) {
          latestTargetRef.current.cancel();
          pendingTargetRef.current = null;
        }
        refreshAfterFailure.current = true;
        showNeutral(now + 5000);
        sendHeartbeatRef.current?.();
        return;
      }
      if (advancingRef.current || now < activationRetryAt.current) return;
      if (pending?.token.isCurrent() && error && !error.recoveredAt) {
        void advancePlayback(item.id);
      } else if (neutralRef.current && now >= retryAfter.current) {
        blockedItems.current.clear();
        resumeLayer();
        if (error?.action === "RESTORE_LAST_KNOWN_GOOD") {
          void restorePersistedLastKnownGood().catch(() => false).then(restored => {
            if (!restored && runtimeRef.current === current && !pendingTargetRef.current) performControlledReload();
          });
        } else void advancePlayback(item.id);
      } else if (applicationReloadPendingRef.current && error && !error.recoveredAt && !pending) {
        applicationReloadPendingRef.current = false;
        performControlledReload();
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [advancePlayback, armRecovery, performControlledReload, restorePersistedLastKnownGood, resumeLayer, showNeutral]);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;
    let retryAttempt = 0;
    let installationNotFoundRecoveries = 0;

    transitionPairing({ type: "INSTALLATION_REGISTERING" });

    async function registerInstallation() {
      let deviceToken = readStoredDeviceToken();
      if (
        !deviceToken &&
        (window.location.pathname === "/lg" ||
          window.location.pathname.startsWith("/lg/"))
      ) {
        deviceToken = await recoverDeviceTokenFromPersistedRelease().catch(
          () => null
        );
        if (cancelled) return;
        if (deviceToken) writeStoredDeviceToken(deviceToken);
      }
      const existingCredential = readStoredInstallationCredential();
      const publicInstallationId = readOrCreatePlayerInstanceId();
      setInstallationDisplayId(publicInstallationId);
      try {
        const response = await fetchPlayerOriginWithTimeout(
          "/api/player/installation",
          {
            body: JSON.stringify({
              installationId: publicInstallationId
            }),
            cache: "no-store",
            headers: {
              ...(deviceToken
                ? { Authorization: `Bearer ${deviceToken}` }
                : {}),
              "Content-Type": "application/json",
              ...(existingCredential
                ? {
                    "X-VeyoCast-Installation-Credential":
                      existingCredential
                  }
                : {})
            },
            method: "POST"
          },
          15_000
        );
        const body = (await response.json().catch(() => null)) as
          | {
              error?: { code?: string };
              deviceCredential?: string;
              installationCredential?: string;
              ok?: boolean;
            }
          | null;
        if (cancelled) return;

        if (
          response.ok &&
          body?.ok === true &&
          isOpaqueCredential(body.installationCredential)
        ) {
          const recoveredDeviceCredential = isOpaqueCredential(
            body.deviceCredential
          )
            ? body.deviceCredential
            : null;
          if (recoveredDeviceCredential) {
            writeStoredDeviceToken(recoveredDeviceCredential);
          }
          writeStoredInstallationCredential(body.installationCredential);
          setInstallation({
            credential: body.installationCredential,
            status: "ready"
          });
          transitionPairing({
            hasDeviceCredential: Boolean(
              deviceToken || recoveredDeviceCredential
            ),
            type: "INSTALLATION_READY"
          });
          return;
        }

        const code =
          body?.error?.code ??
          (response.status >= 500
            ? "INSTALLATION_API_UNAVAILABLE"
            : "INVALID_INSTALLATION_CREDENTIAL");
        if (
          code === "INSTALLATION_NOT_FOUND" &&
          installationNotFoundRecoveries < 1
        ) {
          installationNotFoundRecoveries += 1;
          clearStoredInstallationCredential();
          setInstallation({ status: "registering" });
          scheduleRetry(0);
          return;
        }
        const definitive = new Set([
          "INSTALLATION_CREDENTIAL_REQUIRED",
          "INSTALLATION_REVOKED",
          "INVALID_INSTALLATION_CREDENTIAL"
        ]).has(code);
        setInstallation({ code, status: "unavailable" });
        transitionPairing(
          definitive
            ? { code, type: "UNEXPECTED_ERROR" }
            : {
                code,
                hasValidBinding: Boolean(deviceToken),
                type: "TEMPORARY_FAILURE"
              }
        );
        if (!definitive) scheduleRetry();
      } catch {
        if (cancelled) return;
        const code = "INSTALLATION_API_UNAVAILABLE";
        setInstallation({ code, status: "unavailable" });
        transitionPairing({
          code,
          hasValidBinding: Boolean(deviceToken),
          type: "TEMPORARY_FAILURE"
        });
        scheduleRetry();
      }
    }

    function scheduleRetry(delayOverrideMs?: number) {
      const delay =
        delayOverrideMs ?? transientPairingRetryDelayMs(retryAttempt);
      if (delayOverrideMs === undefined) retryAttempt += 1;
      if (retryTimer) window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(() => {
        void registerInstallation();
      }, delay);
    }

    void registerInstallation();
    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [transitionPairing]);

  useEffect(() => {
    const setup=installationRef.current;
    if (setup.status === "registering"&&(!bootstrappedDeviceCredentialRef.current||bootstrappedDeviceCredentialRef.current!==readStoredDeviceToken())) return undefined;

    const searchParams = new URLSearchParams(window.location.search);
    const queryToken = searchParams.get("deviceToken");
    const timing = resolvePlayerRuntimeTiming(
      searchParams,
      process.env.NODE_ENV !== "production"
    );
    const { manifestSyncIntervalMs } = timing;

    setDurationOverrideMs(timing.durationOverrideMs);
    setWatchdogTimeoutMs(timing.watchdogTimeoutMs);

    const deviceToken = queryToken ?? readStoredDeviceToken();
    const installationCredential =
      setup.status === "ready" ? setup.credential : null;
    const recoveryMarker = consumePlayerRecoveryMarker(window.localStorage);
    if (recoveryMarker && !recoveryMarker.pairingPrepared && !deviceToken) {
      clearPairingProvisionAfter();
      clearPairingRequestNonce();
    }

    if (!deviceToken && !installationCredential) {
      setRuntime({
        error: {
          cause: "De installatiecredential ontbreekt of is ongeldig.",
          code:
            setup.status === "unavailable"
              ? setup.code
              : "INVALID_INSTALLATION_CREDENTIAL",
          effect: "Er kan nu geen veilige nieuwe koppelcode worden gemaakt.",
          recovery: "Open /lg/recover en kies zo nodig Volledige playerreset."
        },
        state: "ERROR_RECOVERABLE"
      });
      return undefined;
    }

    if (!deviceToken) {
      let cancelled = false;
      let expiryTimer: number | undefined;
      let pollTimer: number | undefined;
      let provisionTimer: number | undefined;
      let retryAttempts = 0;

      function queuePairingProvision(
        delayMs: number,
        reason?: string,
        errorCode?: string
      ) {
        if (cancelled) return;
        const boundedDelayMs = Math.max(0, delayMs);
        if (provisionTimer) window.clearTimeout(provisionTimer);
        if (boundedDelayMs > 0) {
          const retryAt = Date.now() + boundedDelayMs;
          writePairingProvisionAfter(retryAt);
          setRuntime({
            ...(errorCode ? { errorCode } : {}),
            reason: reason ?? "Een eerdere aanvraag wordt nog veilig afgerond.",
            retryAt: new Date(retryAt).toISOString(),
            state: "PAIRING_RETRY"
          });
        }
        provisionTimer = window.setTimeout(() => {
          void provisionPairing();
        }, boundedDelayMs);
      }

      async function provisionPairing() {
        transitionPairing({ type: "PAIRING_REQUESTED" });
        writePairingProvisionAfter(Date.now() + pairingProvisionCooldownMs);
        try {
          const response = await fetchPlayerOriginWithTimeout(
            "/api/player/pairing",
            {
              cache: "no-store",
              headers: {
                "X-VeyoCast-Installation-Credential":
                  installationCredential!,
                "X-VeyoCast-Pairing-Request":
                  readOrCreatePairingRequestNonce(),
                "X-VeyoCast-Player-Instance": readOrCreatePlayerInstanceId()
              },
              method: "POST"
            },
            15_000
          );
          const body = (await response.json()) as PairingResponse;

          if (cancelled) {
            return;
          }

          if (!response.ok) {
            transitionPairing({
              code: body.error?.code ?? "PAIRING_API_UNAVAILABLE",
              hasValidBinding: false,
              type: "TEMPORARY_FAILURE"
            });
            const delayMs = pairingRetryDelayMs(response, body, retryAttempts);
            retryAttempts += 1;
            queuePairingProvision(
              delayMs,
              body.error?.cause ??
                "De koppelservice is tijdelijk niet beschikbaar.",
              body.error?.code ?? "PAIRING_API_UNAVAILABLE"
            );
            return;
          }

          if (!body.live) {
            clearPairingProvisionAfter();
            setRuntime({ pairingCode: body.pairingCode, state: "UNPAIRED" });
            return;
          }

          if (!body.deviceToken || !body.expiresAt || !body.pairingCode) {
            const delayMs = transientPairingRetryDelayMs(retryAttempts);
            retryAttempts += 1;
            queuePairingProvision(
              delayMs,
              "De koppelservice gaf nog geen volledige veilige code terug.",
              "PAIRING_RESPONSE_INVALID"
            );
            return;
          }

          retryAttempts = 0;
          clearPairingProvisionAfter();
          const pendingToken = body.deviceToken;
          writeStoredPairing(body);
          transitionPairing({ type: "PAIRING_CODE_RECEIVED" });
          setRuntime({
            expiresAt: body.expiresAt,
            pairingCode: body.pairingCode,
            state: "UNPAIRED"
          });
          schedulePairingExpiry(body.expiresAt);

          void pollPairingClaim(pendingToken);
          pollTimer = window.setInterval(() => {
            void pollPairingClaim(pendingToken);
          }, pairingClaimPollIntervalMs);
        } catch {
          transitionPairing({
            code: "PAIRING_API_UNAVAILABLE",
            hasValidBinding: false,
            type: "TEMPORARY_FAILURE"
          });
          const delayMs = transientPairingRetryDelayMs(retryAttempts);
          retryAttempts += 1;
          queuePairingProvision(
            delayMs,
            "De koppelservice is tijdelijk niet bereikbaar.",
            "PAIRING_API_UNAVAILABLE"
          );
        }
      }

      async function pollPairingClaim(pendingToken: string) {
        transitionPairing({ type: "PAIRING_CLAIM_POLLING" });
        if (await confirmPairingClaim(pendingToken) && !cancelled) {
          clearStoredPairing();
          clearPairingRequestNonce();
          transitionPairing({ type: "PAIRING_CLAIMED" });
          setPairingRevision((revision) => revision + 1);
        }
      }

      function schedulePairingExpiry(expiresAt: string | undefined) {
        const expiry = expiresAt
          ? parsePlayerTimestamp(expiresAt)
          : Number.NaN;
        if (!Number.isFinite(expiry)) return;
        if (expiryTimer) window.clearTimeout(expiryTimer);
        expiryTimer = window.setTimeout(() => {
          if (cancelled) return;
          clearStoredPlayerIdentity();
          transitionPairing({
            code: "PAIRING_CODE_EXPIRED",
            type: "DEFINITIVE_CREDENTIAL_ERROR"
          });
          setPairingRevision((revision) => revision + 1);
        }, Math.max(0, expiry - Date.now()));
      }

      const initialProvisionDelayMs = readPairingProvisionDelay();
      queuePairingProvision(
        initialProvisionDelayMs,
        initialProvisionDelayMs > 0
          ? "Een eerdere aanvraag wordt nog veilig afgerond."
          : undefined
      );
      const watchdogTimer = window.setInterval(() => {
        const action = pairingRequestWatchdog(pairingMachineRef.current);
        if (action === "RESTART_REQUEST") {
          queuePairingProvision(
            0,
            "De vorige aanvraag duurde te lang en wordt idempotent hervat.",
            "PAIRING_REQUEST_TIMEOUT"
          );
        } else if (
          action === "SHOW_RECOVERY_HINT" &&
          !pairingMachineRef.current.recoveryHintVisible
        ) {
          const next = withVisibleRecoveryHint(pairingMachineRef.current);
          pairingMachineRef.current = next;
          setPairingMachine(next);
          writePairingMachineSnapshot(
            window.localStorage,
            localStoragePairingMachineKey,
            next
          );
        }
      }, 1_000);

      return () => {
        cancelled = true;
        if (provisionTimer) {
          window.clearTimeout(provisionTimer);
        }
        if (pollTimer) {
          window.clearInterval(pollTimer);
        }
        if (expiryTimer) {
          window.clearTimeout(expiryTimer);
        }
        window.clearInterval(watchdogTimer);
      };
    }

    const pendingPairing = readStoredPairing();
    if (pendingPairing) {
      let cancelled = false;
      const pendingToken = deviceToken;
      const expiresAt = parsePlayerTimestamp(pendingPairing.expiresAt);

      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        clearStoredPlayerIdentity();
        transitionPairing({
          code: "PAIRING_CODE_EXPIRED",
          type: "DEFINITIVE_CREDENTIAL_ERROR"
        });
        setPairingRevision((revision) => revision + 1);
        return undefined;
      }

      transitionPairing({ type: "PAIRING_CODE_RECEIVED" });
      setRuntime({
        expiresAt: pendingPairing.expiresAt,
        pairingCode: pendingPairing.pairingCode,
        state: "UNPAIRED"
      });

      async function pollPairingClaim() {
        transitionPairing({ type: "PAIRING_CLAIM_POLLING" });
        if (await confirmPairingClaim(pendingToken) && !cancelled) {
          clearStoredPairing();
          clearPairingRequestNonce();
          transitionPairing({ type: "PAIRING_CLAIMED" });
          setPairingRevision((revision) => revision + 1);
        }
      }

      void pollPairingClaim();
      const pollTimer = window.setInterval(() => {
        void pollPairingClaim();
      }, pairingClaimPollIntervalMs);
      const expiryTimer = window.setTimeout(() => {
        if (cancelled) return;
        clearStoredPlayerIdentity();
        transitionPairing({
          code: "PAIRING_CODE_EXPIRED",
          type: "DEFINITIVE_CREDENTIAL_ERROR"
        });
        setPairingRevision((revision) => revision + 1);
      }, Math.max(0, expiresAt - Date.now()));

      return () => {
        cancelled = true;
        window.clearInterval(pollTimer);
        window.clearTimeout(expiryTimer);
      };
    }

    const activeDeviceToken = deviceToken;
    bootstrappedDeviceCredentialRef.current=activeDeviceToken;
    let cancelled = false;
    let consecutiveSyncFailures = 0;
    let syncInFlight = false;
    let manifestController: AbortController | null = null;
    let invalidatedDuringFetch = false;
    let activatedDuringFetch = false;
    let syncTimer: number | undefined;
    let preparingGeneration: number | null = null;
    let manifestEtag: string | null = null;
    let dataGeneration = 0;
    let observedSourceTarget: { envelope: PlayerManifestEnvelope; token: PlayerTargetToken } | null = null;

    if (queryToken) {
      writeStoredDeviceToken(queryToken);
      searchParams.delete("deviceToken");
      const cleanQuery = searchParams.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`
      );
    }

    transitionPairing({ type: "ACTIVATED" });
    setInitialPreparationPhase(null);
    setRuntime({ state: "SYNCING", deviceToken: activeDeviceToken });

    async function restoreLastKnownGood() {
      let cachedRelease = await readActiveRelease(activeDeviceToken);

      if (!cachedRelease || cancelled) {
        return false;
      }
      cachedRelease.envelope.entitlementVerified = cachedRelease.envelope.entitlement
        ? await verifyPlayerEntitlement(cachedRelease.envelope.entitlement)
        : true;

      let offlineRelease: HydratedPlayerRelease;
      try {
        offlineRelease = await hydrateCachedRelease({
          ...cachedRelease,
          envelope: withSyncDiagnostics(
            cachedRelease.envelope,
            "offline",
            "last-known-good release actief"
          )
        });
      } catch {
        const previousRelease = await readPreviousRelease(activeDeviceToken);
        if (!previousRelease) return false;
        cachedRelease = previousRelease;
        offlineRelease = await hydrateCachedRelease({
          ...previousRelease,
          envelope: withSyncDiagnostics(
            previousRelease.envelope,
            "offline",
            "vorige geverifieerde release hersteld"
          )
        });
      }

      hydratedReleasesRef.current.push(offlineRelease);
      void garbageCollectPersistedPlayerMedia(activeDeviceToken).catch(() => undefined);

      if (!cancelled) {
        setRuntime({
          activeIndex: resolveInitialPlaybackIndex(offlineRelease),
          release: offlineRelease,
          state: "OFFLINE_PLAYING",
          syncMessage: "Last-known-good release actief terwijl online sync start."
        });
      }

      return true;
    }

    async function syncOnlineManifest() {
      if (cancelled) return;
      if (syncInFlight) { invalidatedDuringFetch = true; return; }
      syncInFlight = true;
      manifestController = new AbortController();
      const requestController = manifestController;
      const syncReceipt = syncRetryRequestedRef.current;
      const matchdayCapable=supportsMatchdayExpiry();
      const matchdayRequestId=matchdayCapable?crypto.randomUUID():null;
      const matchdayRequestStartedAt=performance.now();
      const requestTimeout = window.setTimeout(() => requestController.abort(), 10_000);
      let syncSucceeded = false;
      let nextSyncBaseDelayMs = isWaitingContentRuntime(runtimeRef.current)
        ? waitingContentSyncIntervalMs
        : manifestSyncIntervalMs;

      try {
        const response = await fetchPlayerOrigin(
          "/api/player/manifest",
          {
            cache: "no-store",
            signal: requestController.signal,
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${activeDeviceToken}`,
              ...(matchdayRequestId?{[matchdayExpiryHeader]:matchdayExpiryVersion,[matchdayRequestHeader]:matchdayRequestId}:{}),
              ...(supportsSyncSlideDom()?{[syncPlayerRendererHeader]:syncPlayerRendererVersion}:{}),
              ...(supportsSyncSlideDom()?{[syncEngagePagingHeader]:syncEngagePagingVersion}:{}),
              ...(supportsSyncBackgrounds()?{[syncBackgroundsHeader]:syncBackgroundsVersion}:{}),
              ...(supportsSyncOnzeTrots()?{[syncOnzeTrotsHeader]:syncOnzeTrotsVersion}:{}),
              ...(supportsSyncOnzeTrotsV9()?{[syncOnzeTrotsV9Header]:syncOnzeTrotsV9Version,[syncOnzeTrotsCurrentHeader]:syncOnzeTrotsCurrentVersion}:{}),
              [syncDynamicRendererHeader]:supportsSyncDomV2()?syncDynamicDomV2Version:supportsSyncSlideDom()?syncDynamicDomVersion:syncDynamicBinaryVersion,
              ...(manifestEtag && !refreshAfterFailure.current ? { "If-None-Match": manifestEtag } : {})
            }
          }
        );
        if (cancelled || requestController.signal.aborted) return;
        if (
          shouldReloadPlayerApplication(
            currentPlayerApplicationVersion(),
            response.headers.get(playerVersionHeader)
          )
        ) {
          if (isPlaybackRuntime(runtimeRef.current)) {
            applicationReloadPendingRef.current = true;
          } else {
            window.location.reload();
            return;
          }
        }
        if (response.status === 304) {
          syncSucceeded = true;
          setRuntime((value) => isPlaybackRuntime(value) && value.state === "OFFLINE_PLAYING"
            ? { ...value, state: "PLAYING", release: { ...value.release, envelope: withSyncDiagnostics(value.release.envelope, "online", "actuele opdracht gecontroleerd") }, syncMessage: "Verbinding hersteld; actuele opdracht gecontroleerd." } : value);
          return;
        }
        if (response.status === 409) { nextSyncBaseDelayMs = 100; return; }
        const body = (await response.json()) as
          | PlayerManifestEnvelope
          | PlayerManifestProblem
          | PlayerWaitingContentEnvelope;

        if (cancelled || requestController.signal.aborted) {
          return;
        }

        if (response.ok && isWaitingContentEnvelope(body)) {
          latestTargetRef.current.cancel();
          observedSourceTarget = null;
          pendingTargetRef.current = null;
          desiredReleaseIdRef.current = null;
          nextSyncBaseDelayMs = waitingContentSyncIntervalMs;
          setRuntime((currentRuntime) => {
            if (isPlaybackRuntime(currentRuntime)) {
              if (currentRuntime.pendingRelease) {
                releaseHydratedReference(currentRuntime.pendingRelease);
              }
              return {
                ...currentRuntime,
                pendingRelease: undefined,
                state: "PLAYING",
                syncMessage: "Geen nieuwe release toegewezen; last-known-good blijft actief."
              };
            }
            return {
              branding: body.branding,
              device: body.device,
              deviceToken: activeDeviceToken,
              state: "READY",
              syncMessage: "Player gekoppeld; wacht op de eerste publicatie."
            };
          });
          syncSucceeded = true;
          return;
        }

        if (!response.ok || !("manifest" in body)) {
          handleManifestProblem(body as PlayerManifestProblem);
          return;
        }

        const receivedEtag = response.headers.get("etag");
        body.entitlementVerified = body.entitlement
          ? await verifyPlayerEntitlement(body.entitlement)
          : true;
        if (cancelled || requestController.signal.aborted) return;

        const currentRuntime = runtimeRef.current;
        // Validate metadata before retaining it as a preparing candidate. Both
        // installed and still-preparing revisions must survive stale 200s.
        getEnvelopeCacheableAssets(body);
        try {
          if (isPlaybackRuntime(currentRuntime)) assertMatchdayWindowContinuity(currentRuntime.release.envelope, body);
          const pending = pendingTargetRef.current;
          if (pending?.token.isCurrent()) assertMatchdayWindowContinuity(pending.release.envelope, body);
          if (observedSourceTarget?.token.isCurrent()) assertMatchdayWindowContinuity(observedSourceTarget.envelope, body);
        } catch {
          syncSucceeded = true;
          return;
        }
        if(body.matchdayWindow){
          if(!matchdayRequestId)throw Error('MATCHDAY_CAPABILITY_REQUIRED');
          matchdayClockRef.current.observe(body,matchdayRequestId,matchdayRequestStartedAt,performance.now());
        }
        if(failedDomTargetsRef.current.has(domTargetKey(body))){manifestEtag=receivedEtag;syncSucceeded=true;return;}
        const releaseId = body.manifest.releaseId;
        const targetToken = latestTargetRef.current.observe(
          `${body.device.screenId}:${body.target?.revision ?? releaseId}:${releaseId}:${screenCompositionIdentity(body)}:${body.manifest.sponsorPlan?.revisionId ?? ""}:${screenCompositionDataIdentity(body)}:${matchdayWindowIdentity(body)}`,
          body.device.screenId, body.target?.revision
        );
        if (!targetToken) { syncSucceeded = true; return; }
        matchdayRestorationControllerRef.current?.abort();
        reportMatchdayWindow(body,'received');
        observedSourceTarget = { envelope: body, token: targetToken };
        if (body.target && (publicationTraceRef.current?.targetRevision !== body.target.revision || publicationTraceRef.current?.releaseId !== releaseId || isPlaybackRuntime(currentRuntime)&&matchdayWindowIdentity(currentRuntime.release.envelope)!==matchdayWindowIdentity(body))) {
          publicationTraceRef.current = publicationTrace(body, targetToken.generation, signalReceivedAtRef.current, targetCommitRef.current);
          boundaryMonotonicRef.current = null;
        }
        desiredReleaseIdRef.current = releaseId;
        refreshAfterFailure.current = false;
        manifestEtag = receivedEtag;
        if (pendingTargetRef.current && !pendingTargetRef.current.token.isCurrent()) {
          pendingTargetRef.current = null;
        }
        if (
          isPlaybackRuntime(currentRuntime) &&
          currentRuntime.release.envelope.manifest.releaseId === releaseId &&
          screenCompositionIdentity(currentRuntime.release.envelope)===screenCompositionIdentity(body)&&
          currentRuntime.release.envelope.manifest.sponsorPlan?.revisionId ===
            body.manifest.sponsorPlan?.revisionId
        ) {
          const pendingData=pendingTargetRef.current;
          if(pendingData?.dataOnly&&pendingData.token.isCurrent()&&screenCompositionDataIdentity(pendingData.release.envelope)===screenCompositionDataIdentity(body)&&matchdayWindowIdentity(pendingData.release.envelope)===matchdayWindowIdentity(body)){syncSucceeded=true;return;}
          if (currentRuntime.pendingRelease) {
            releaseHydratedReference(currentRuntime.pendingRelease);
          }
          const activeHashes = new Map(currentRuntime.release.envelope.manifest.items.map((item) => [item.id, item.dynamicTemplate?.snapshotHash]));
          if (matchdayWindowIdentity(currentRuntime.release.envelope)!==matchdayWindowIdentity(body)||screenCompositionDataIdentity(currentRuntime.release.envelope)!==screenCompositionDataIdentity(body)||body.manifest.items.some((item) => activeHashes.get(item.id) !== item.dynamicTemplate?.snapshotHash)) {
            const generation = ++dataGeneration;
            void refreshLiveData(body, targetToken, generation);
            syncSucceeded = true;
            return;
          }
          if (playbackReadyRef.current && presentedReleaseIdRef.current === releaseId && publicationTraceRef.current && !publicationTraceRef.current.firstFrameAt) {
            publicationTraceRef.current.firstFrameAt = new Date().toISOString();
          }
          const refreshedEnvelope = refreshHydratedReleaseEnvelope({
            cachedEnvelope: currentRuntime.release.envelope,
            freshEnvelope: body
          });
          setRuntime((value) =>
            isPlaybackRuntime(value)
              ? {
                  ...value,
                  pendingRelease: undefined,
                  release: {
                    ...value.release,
                    envelope: withSyncDiagnostics(
                      refreshedEnvelope,
                      "online",
                      "release unchanged; media access refreshed"
                    )
                  },
                  state:
                    value.state === "OFFLINE_PLAYING" ||
                    value.state === "SWITCH_PENDING"
                      ? "PLAYING"
                      : value.state,
                  syncMessage: value.state === "OFFLINE_PLAYING" || value.state === "SWITCH_PENDING"
                    ? "Manifest gecontroleerd; actieve release is ongewijzigd."
                    : value.syncMessage
                }
              : value
          );
          // An ordinary 200 may arrive between renderer readiness and visible
          // frame confirmation. It is an observation, never a new occurrence.
          // Actual playback failures retain their bounded recovery controller;
          // only an explicit operator retry may restart from this response.
          if (!playbackReadyRef.current && syncReceipt && syncRetryAcknowledgedRef.current !== syncReceipt) {
            setPlaybackAttempt((attempt) => attempt + 1);
            setPlaybackOccurrence(value => value + 1);
          }
          syncSucceeded = true;
          return;
        }
        if (
          isPlaybackRuntime(currentRuntime) &&
          currentRuntime.pendingRelease?.envelope.manifest.releaseId === releaseId &&
          pendingTargetRef.current?.token.isCurrent()
        ) {
          syncSucceeded = true;
          return;
        }

        if (isPlaybackRuntime(currentRuntime) && currentRuntime.pendingRelease) {
          const obsoletePendingRelease = currentRuntime.pendingRelease;
          releaseHydratedReference(obsoletePendingRelease);
          setRuntime((value) =>
            isPlaybackRuntime(value) && value.pendingRelease === obsoletePendingRelease
              ? {
                  ...value,
                  pendingRelease: undefined,
                  state: "PLAYING",
                  syncMessage: "Eerdere pending release is ingetrokken; nieuwe sync start."
                }
              : value
          );
        }

        if (preparingGeneration !== targetToken.generation) {
          preparingGeneration = targetToken.generation;
          void prepareLatest(body, targetToken);
        }
        syncSucceeded = true;
      } catch (error) {
        if (!cancelled && !invalidatedDuringFetch) {
          keepCachedPlaybackOrShowProblem(
            "Online sync faalde; cached playback blijft actief.",
            error instanceof Error ? error.message : "manifest fetch failed"
          );
        }
      } finally {
        window.clearTimeout(requestTimeout);
        manifestController = null;
        syncInFlight = false;
        if (syncSucceeded && syncReceipt && syncRetryRequestedRef.current === syncReceipt && syncRetryAcknowledgedRef.current !== syncReceipt) {
          syncRetryAcknowledgedRef.current = syncReceipt;
          sendHeartbeatRef.current?.();
        }
        consecutiveSyncFailures = syncSucceeded
          ? 0
          : Math.min(consecutiveSyncFailures + 1, 8);
        scheduleNextSync(invalidatedDuringFetch || (activatedDuringFetch && syncSucceeded) ? 0 : nextSyncBaseDelayMs);
        invalidatedDuringFetch = false;
        activatedDuringFetch = false;
      }
    }

    async function refreshLiveData(body: PlayerManifestEnvelope, token: PlayerTargetToken, generation: number) {
      preparingCountRef.current += 1;
      try {
        const current=runtimeRef.current;
        if(isPlaybackRuntime(current))assertSyncDynamicEnvelopeContinuity(current.release.envelope,body);
        const prepared = await preparePendingRelease({ envelope: body, signal: token.signal });
        if (cancelled || !token.isCurrent() || generation !== dataGeneration) return;
        if (!prepared.ok) throw new Error(prepared.error);
        const hydrated = await hydratePreparedRelease({ assets: prepared.assets, envelope: body });
        if(matchdayClockRef.current.expired(body,performance.now())){revokeHydratedRelease(hydrated);throw Error('MATCHDAY_WINDOW_EXPIRED');}
        reportMatchdayWindow(body,'prepared');
        if(hasSyncDomV2Envelope(body))domCommitRef.current={key:domTargetKey(body),signal:token.signal};
        if (cancelled || !token.isCurrent() || generation !== dataGeneration) { revokeHydratedRelease(hydrated); return; }
        const needsVisibleBoundary=()=>{
          const active=runtimeRef.current;
          return isPlaybackRuntime(active)&&sourceDataNeedsBoundary(active.release.envelope,body,(zoneId,itemId)=>zoneId==='main'
            ? active.release.envelope.manifest.items[active.activeIndex]?.id===itemId&&mainOccurrenceRef.current!==null&&presentedMainOccurrenceRef.current===mainOccurrenceRef.current
            : compositionBoundaryRef.current.hasPresentedCurrentOccurrence(zoneId,itemId));
        };
        const stageAtBoundary=()=>{
          hydratedReleasesRef.current.push(hydrated);
          pendingTargetRef.current={release:hydrated,token,dataOnly:true};
          setRuntime(value=>isPlaybackRuntime(value)&&value.release.envelope.manifest.releaseId===body.manifest.releaseId?{...value,pendingRelease:hydrated,syncMessage:'Nieuwe brongegevens volledig gecontroleerd; wisselen na de huidige slide.'}:value);
        };
        if(needsVisibleBoundary()){stageAtBoundary();return;}
        if(!hasSyncDomV2Envelope(body))await activateRelease({ assets: prepared.assets, deviceToken: activeDeviceToken, envelope: body, signal: token.signal });
        if(matchdayClockRef.current.expired(body,performance.now())){revokeHydratedRelease(hydrated);throw Error('MATCHDAY_WINDOW_EXPIRED');}
        if (cancelled || !token.isCurrent() || generation !== dataGeneration) { revokeHydratedRelease(hydrated); return; }
        if(needsVisibleBoundary()){stageAtBoundary();return;}
        const installed=runtimeRef.current;
        if(isPlaybackRuntime(installed)&&installed.release.envelope.manifest.releaseId===body.manifest.releaseId)retainCommittedMatchdayRestoration(installed.release.envelope,body);
        hydratedReleasesRef.current.push(hydrated);
        setRuntime((value) => isPlaybackRuntime(value) && value.release.envelope.manifest.releaseId === body.manifest.releaseId
          ? { ...value, release: hydrated, syncMessage: "Actuele gegevens bijgewerkt; publicatie en afspeelvolgorde zijn ongewijzigd." } : value);
      } catch {
        if (token.isCurrent() && generation === dataGeneration) {
          manifestEtag = null;
          if (observedSourceTarget?.token.generation === token.generation) observedSourceTarget = null;
        }
      } finally { preparingCountRef.current -= 1; }
    }

    async function prepareLatest(body: PlayerManifestEnvelope, token: PlayerTargetToken) {
      preparationErrorRef.current = null;
      setInitialPreparationPhase(null);
      setRuntime(current => isPlaybackRuntime(current) ? current : { state: "SYNCING", deviceToken: activeDeviceToken });
      let hydrated: HydratedPlayerRelease | undefined;
      preparingCountRef.current += 1;
      try {
        const prepared = await preparePendingRelease({ envelope: body, signal: token.signal,
          onPhase: (phase) => { if (token.isCurrent() && !cancelled) updatePlaybackPhase(phase); } });
        if (cancelled || !token.isCurrent()) return;
        if (!prepared.ok) throw new Error(prepared.error);
        hydrated = await hydratePreparedRelease({ assets: prepared.assets,
          envelope: withSyncDiagnostics(body, "online", "publication verified") });
        if(matchdayClockRef.current.expired(body,performance.now())){revokeHydratedRelease(hydrated);throw Error('MATCHDAY_WINDOW_EXPIRED');}
        reportMatchdayWindow(body,'prepared');
        if (cancelled || !token.isCurrent()) { revokeHydratedRelease(hydrated); return; }
        hydratedReleasesRef.current.push(hydrated);
        if(hasSyncDomV2Envelope(body))domCommitRef.current={key:domTargetKey(body),signal:token.signal};
        if (publicationTraceRef.current?.releaseId === body.manifest.releaseId) {
          publicationTraceRef.current.assetsReadyAt = new Date().toISOString();
        }
        const current = runtimeRef.current;
        if (isPlaybackRuntime(current)) {
          pendingTargetRef.current = { release: hydrated, token };
          waitingSince.current = performance.now();
          if (lastPlaybackErrorRef.current && !lastPlaybackErrorRef.current.recoveredAt) armRecovery(token);
          setRuntime((value) => isPlaybackRuntime(value) && token.isCurrent()
            ? { ...value, pendingRelease: hydrated, state: "SWITCH_PENDING",
                syncMessage: "Nieuwe inhoud gereed; wisselt na de huidige slide." } : value);
          return;
        }
        if(!hasSyncDomV2Envelope(hydrated.envelope))await activateRelease({ assets: prepared.assets, deviceToken: activeDeviceToken,
          envelope: hydrated.envelope, signal: token.signal });
        if(matchdayClockRef.current.expired(body,performance.now()))throw Error('MATCHDAY_WINDOW_EXPIRED');
        if (cancelled || !token.isCurrent()) return;
        playbackReadyRef.current = false;
        setRuntime({ activeIndex: resolveInitialPlaybackIndex(hydrated), release: hydrated,
          state: "PLAYING", syncMessage: "Publicatie voorbereid; wacht op zichtbare bevestiging." });
      } catch (error) {
        if (!cancelled && token.isCurrent()) {
          if (observedSourceTarget?.token.generation === token.generation) observedSourceTarget = null;
          const message = error instanceof Error ? error.message : "";
          preparationErrorRef.current = message === "PLAYER_UPDATE_REQUIRED" ? message
            : /storage|quota/i.test(message) ? "PLAYER_STORAGE_UNAVAILABLE"
            : /checksum|integrity/i.test(message) ? "ASSET_INTEGRITY_FAILED"
            : /fetch|network/i.test(message) ? "ASSET_DOWNLOAD_FAILED" : "PUBLICATION_PREPARATION_FAILED";
          manifestEtag = null;
          keepCachedPlaybackOrShowProblem(
            "Nieuwe inhoud kon niet worden voorbereid; huidige inhoud blijft spelen.",
            error instanceof Error ? error.message : "PUBLICATION_PREPARATION_FAILED"
          );
        }
      } finally {
        preparingCountRef.current -= 1;
        if (preparingGeneration === token.generation) preparingGeneration = null;
      }
    }

    function scheduleNextSync(baseDelayMs: number) {
      if (cancelled) return;
      if (syncTimer) window.clearTimeout(syncTimer);
      const delay = Math.min(
        maximumManifestSyncBackoffMs,
        baseDelayMs * 2 ** consecutiveSyncFailures + Math.random() * Math.min(750, baseDelayMs * 0.1)
      );
      syncTimer = window.setTimeout(() => {
        void syncOnlineManifest();
      }, delay);
    }

    function releaseHydratedReference(release: HydratedPlayerRelease) {
      revokeHydratedRelease(release);
      hydratedReleasesRef.current = hydratedReleasesRef.current.filter(
        (candidate) => candidate !== release
      );
    }

    function updatePlaybackPhase(phase: PlayerCachePhase) {
      if (!isPlaybackRuntime(runtimeRef.current)) setInitialPreparationPhase(phase);
      setRuntime((currentRuntime) => {
        if (!isPlaybackRuntime(currentRuntime)) {
          return currentRuntime;
        }

        return {
          ...currentRuntime,
          state: phase,
          syncMessage:
            phase === "DOWNLOADING"
              ? "Pending release wordt gedownload."
              : "Pending release wordt geverifieerd."
        };
      });
    }

    function handleManifestProblem(problem: PlayerManifestProblem) {
      if (
        problem.state === "UNPAIRED" &&
        isDefinitiveCredentialError(problem.error.code)
      ) {
        clearStoredPlayerIdentity();
        transitionPairing({
          code: problem.error.code!,
          type: "DEFINITIVE_CREDENTIAL_ERROR"
        });
        setPairingRevision((revision) => revision + 1);
        return;
      }

      transitionPairing({
        code: problem.error.code ?? "PLAYER_API_UNAVAILABLE",
        hasValidBinding: true,
        type: "TEMPORARY_FAILURE"
      });
      keepCachedPlaybackOrShowProblem(
        "Online manifest gaf geen speelbare release terug.",
        problem.error.cause,
        problem
      );
    }

    function keepCachedPlaybackOrShowProblem(
      syncMessage: string,
      cause: string,
      problem?: PlayerManifestProblem
    ) {
      setRuntime((currentRuntime) => {
        if (isPlaybackRuntime(currentRuntime)) {
          return {
            ...currentRuntime,
            release: {
              ...currentRuntime.release,
              envelope: withSyncDiagnostics(
                currentRuntime.release.envelope,
                "offline",
                cause
              )
            },
            state: "OFFLINE_PLAYING",
            syncMessage
          };
        }

        if (problem) {
          return {
            state: problem.state,
            error: problem.error
          };
        }

        return {
          state: "ERROR_RECOVERABLE",
          error: {
            cause,
            effect: "Zonder last-known-good release blijft de player in herstelstatus.",
            recovery: "Herstel netwerk of koppel het scherm opnieuw."
          }
        };
      });
    }

    function handleNetworkOffline() {
      // navigator.onLine is only a hint on embedded webOS. An immediate,
      // bounded origin request provides the actual connectivity evidence.
      if (syncTimer) window.clearTimeout(syncTimer);
      if (syncInFlight) {
        invalidatedDuringFetch = true;
        manifestController?.abort();
        return;
      }
      void syncOnlineManifest();
    }

    function handleNetworkOnline() {
      consecutiveSyncFailures = 0;
      if (syncTimer) window.clearTimeout(syncTimer);
      if (syncInFlight) {
        invalidatedDuringFetch = true;
        manifestController?.abort();
        return;
      }
      void syncOnlineManifest();
    }

    function handleDynamicActivation() {
      // Playback continues immediately from verified local bytes. An occurrence
      // shares a pending read without aborting it or bypassing failure backoff.
      if (cancelled || consecutiveSyncFailures > 0) return;
      if (syncInFlight) { activatedDuringFetch = true; return; }
      if (syncTimer) window.clearTimeout(syncTimer);
      void syncOnlineManifest();
    }
    playbackRefreshRef.current = handleDynamicActivation;

    function handleInvalidation(event: Event) {
      signalReceivedAtRef.current = new Date().toISOString();
      const detail = (event as CustomEvent<{ targetRevision?: unknown; committedAt?: unknown }>).detail;
      if (typeof detail?.targetRevision === "string" && typeof detail.committedAt === "string") {
        targetCommitRef.current = { revision: detail.targetRevision, at: detail.committedAt };
      }
      handleNetworkOnline();
    }
    function handleSyncRequest(event: Event) {
      const receipt = (event as CustomEvent<string>).detail;
      if (!receipt || receipt === syncRetryRequestedRef.current) return;
      syncRetryRequestedRef.current = receipt;
      manifestEtag = null;
      handleNetworkOnline();
    }
    const refreshTimer = window.setInterval(() => {
      if (cancelled || !navigator.onLine || consecutiveSyncFailures) return;
      manifestEtag = null;
      handleDynamicActivation();
      void navigator.serviceWorker?.getRegistration()?.then(registration => registration?.update()).catch(() => undefined);
    }, 5 * 60_000);
    window.addEventListener("veyocast:sync-requested", handleSyncRequest);
    function handleResume() { if (document.visibilityState === "visible") handleNetworkOnline(); }
    window.addEventListener("veyocast:target-invalidated", handleInvalidation);
    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("pageshow", handleNetworkOnline);
    window.addEventListener("offline", handleNetworkOffline);
    window.addEventListener("online", handleNetworkOnline);

    void restoreLastKnownGood()
      .catch(() => false)
      .then(() => {
        if (!cancelled) {
          void syncOnlineManifest();
        }
      });

    return () => {
      cancelled = true;
      if (playbackRefreshRef.current === handleDynamicActivation) playbackRefreshRef.current = null;
      if (syncTimer) window.clearTimeout(syncTimer);
      manifestController?.abort();
      latestTargetRef.current.cancel();
      matchdayRestorationControllerRef.current?.abort();
      matchdayClockRef.current=new PlayerMatchdayClock();
      matchdayWindowReportRef.current=null;matchdayRestorationRef.current=null;matchdayRestoredReportRef.current=null;
      matchdayFrameKeyRef.current=null;setMatchdayFrameKey(null);
      pendingTargetRef.current = null;
      window.clearInterval(refreshTimer);
      window.removeEventListener("veyocast:sync-requested", handleSyncRequest);
      window.removeEventListener("veyocast:target-invalidated", handleInvalidation);
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("pageshow", handleNetworkOnline);
      window.removeEventListener("offline", handleNetworkOffline);
      window.removeEventListener("online", handleNetworkOnline);
      hydratedReleasesRef.current.splice(0).forEach(revokeHydratedRelease);
    };
  }, [armRecovery, runtimeBootstrapKey, pairingRevision, transitionPairing,reportMatchdayWindow,retainCommittedMatchdayRestoration]);

  useEffect(() => {
    if (installation.status !== "ready") return undefined;
    const installationCredential = installation.credential;
    let cancelled = false;
    let pollInFlight = false;

    async function completeCommand(
      command: PlayerCommand,
      failureCode?: string
    ) {
      const response = await fetchPlayerOriginWithTimeout(
        "/api/player/commands",
        {
          body: JSON.stringify({
            commandId: command.id,
            commandType: command.commandType,
            ...(failureCode ? { failureCode } : {}),
            phase: "completed"
          }),
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${installationCredential}`,
            "Content-Type": "application/json"
          },
          method: "POST"
        },
        15_000
      );
      const body = (await response.json().catch(() => null)) as
        | {
            alreadyCompleted?: boolean;
            commandType?: string;
            deviceToken?: string;
            error?: { code?: string };
            ok?: boolean;
          }
        | null;
      if (!response.ok || body?.ok !== true) {
        throw new Error(body?.error?.code ?? "COMMAND_EXECUTION_FAILED");
      }
      return body;
    }

    async function acknowledgeCommand(command: PlayerCommand) {
      const response = await fetchPlayerOriginWithTimeout(
        "/api/player/commands",
        {
          body: JSON.stringify({
            commandId: command.id,
            phase: "acknowledged"
          }),
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${installationCredential}`,
            "Content-Type": "application/json"
          },
          method: "POST"
        },
        15_000
      );
      if (!response.ok) throw new Error("COMMAND_ACKNOWLEDGE_FAILED");
      return (await response.json().catch(() => null))?.alreadyCompleted === true;
    }

    async function executeCommand(
      command: PlayerCommand,
      authoritativeNow: number,
      received: number
    ) {
      const executed = readExecutedPlayerCommandNonces(
        window.localStorage,
        localStorageExecutedCommandsKey
      );
      const shouldExecute = shouldExecutePlayerCommand(
        command,
        executed,
        authoritativeNow
      );
      if (!shouldExecute && !executed.has(command.nonce)) return;

      if (command.commandType === "RELOAD_PLAYER" && !shouldExecute) return;
      const alreadyCompleted = await acknowledgeCommand(command);
      if (command.commandType === "RELOAD_PLAYER" && alreadyCompleted) return;
      const expired = () => authoritativeNow + performance.now() - received >= Date.parse(command.expiresAt);
      if (cancelled || expired()) return;

      if (shouldExecute && command.commandType !== "RELOAD_PLAYER") {
        if (command.commandType === "CLEAR_PLAYER_CACHE") {
          const cacheResult = await clearPlayerContentCaches();
          if (!cacheResult.ok) {
            const failureCode =
              cacheResult.failures[0] ?? "PLAYER_CACHE_CLEAR_FAILED";
            rememberExecutedPlayerCommand(
              window.localStorage,
              localStorageExecutedCommandsKey,
              command.nonce
            );
            await completeCommand(command, failureCode);
            return;
          }
        }
        rememberExecutedPlayerCommand(
          window.localStorage,
          localStorageExecutedCommandsKey,
          command.nonce
        );
      }

      let retriedCompletion = false;
      const completion = await completeCommand(command).catch(error => {
        if (cancelled || expired() || command.commandType !== "RELOAD_PLAYER") throw error;
        // A lost completion response may already have committed. Retry the
        // same acknowledged operation before consuming the local nonce.
        retriedCompletion = true;
        return completeCommand(command);
      });
      if (cancelled) return;

      if (command.commandType === "RECOVER_PAIRING") {
        if (!isOpaqueCredential(completion.deviceToken)) {
          throw new Error("RECOVERY_CREDENTIAL_MISSING");
        }
        transitionPairing({ type: "RECOVERY_STARTED" });
        writeStoredDeviceToken(completion.deviceToken);
        clearStoredPairing();
        clearPairingRequestNonce();
        transitionPairing({ type: "ACTIVATED" });
        setPairingRevision((revision) => revision + 1);
      } else if (command.commandType === "FORCE_UNPAIR") {
        transitionPairing({ type: "RECOVERY_STARTED" });
        clearStoredPlayerIdentity();
        transitionPairing({ type: "RECOVERY_COMPLETED" });
        setPairingRevision((revision) => revision + 1);
      } else if (command.commandType === "RELOAD_PLAYER" && (!completion.alreadyCompleted || retriedCompletion) && !expired() &&
        !readExecutedPlayerCommandNonces(window.localStorage, localStorageExecutedCommandsKey).has(command.nonce)) {
        rememberExecutedPlayerCommand(window.localStorage, localStorageExecutedCommandsKey, command.nonce);
        try { sessionStorage.setItem("veyocast.player.reloadCommand", command.id); }
        catch { lastReloadCommand.current = null; }
        cancelled = true;
        reloadPage();
      }
    }

    async function pollCommands() {
      if (cancelled || pollInFlight) return;
      pollInFlight = true;
      const received = performance.now();
      try {
        const response = await fetchPlayerOriginWithTimeout(
          "/api/player/commands",
          {
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${installationCredential}`
            }
          },
          15_000
        );
        const body = (await response.json().catch(() => null)) as
          | { commands?: unknown; ok?: boolean; serverTime?: unknown }
          | null;
        if (!response.ok || body?.ok !== true || cancelled) return;
        const authoritativeNow =
          typeof body.serverTime === "string"
            ? parsePlayerTimestamp(body.serverTime)
            : Number.NaN;
        if (!Number.isFinite(authoritativeNow)) return;
        const commands = parsePlayerCommands(body.commands);
        for (const command of commands) {
          if (cancelled) return;
          await executeCommand(command, authoritativeNow, received);
        }
      } catch {
        // The bounded polling loop retries without changing valid credentials.
      } finally {
        pollInFlight = false;
      }
    }

    void pollCommands();
    const reconnect = () => { void pollCommands(); };
    window.addEventListener("online", reconnect);
    const pollTimer = window.setInterval(() => {
      void pollCommands();
    }, 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(pollTimer);
      window.removeEventListener("online", reconnect);
    };
  }, [installation, reloadPage, transitionPairing]);

  const hydratedRelease = isPlaybackRuntime(runtime) ? runtime.release : null;
  useEffect(() => {
    // The outgoing transition lasts at most 520 ms. Keep its URLs until after
    // paint; retain both current and newest pending references during collection.
    const timer = window.setTimeout(() => {
      if (preparingCountRef.current || !playbackReadyRef.current) return;
      const current = runtimeRef.current;
      const retained = new Set(hydratedReleasesRef.current.slice(-2));
      if (isPlaybackRuntime(current)) retained.add(current.release);
      if (pendingTargetRef.current) retained.add(pendingTargetRef.current.release);
      const retainedUrlOwners = new Set([...retained].map((release) => release.objectUrls));
      hydratedReleasesRef.current = hydratedReleasesRef.current.filter((release) => {
        if (retainedUrlOwners.has(release.objectUrls)) return true;
        revokeHydratedRelease(release); return false;
      });
      const token = readStoredDeviceToken();
      if (token) void garbageCollectPersistedPlayerMedia(token, undefined, [...retained]).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [hydratedRelease, playbackReadyRevision]);

  useEffect(() => { sendHeartbeatRef.current?.(); }, [runtime.state]);

  const playbackScheduleKey = isPlaybackRuntime(runtime)
    ? [
        runtime.release.envelope.manifest.releaseId,
        runtime.activeIndex,
        runtime.release.envelope.manifest.items[runtime.activeIndex]?.id ?? "missing",
        runtime.release.envelope.manifest.items[runtime.activeIndex]?.durationSeconds ?? 0,
        runtime.release.envelope.manifest.items[runtime.activeIndex]?.visibility
          ?.from ??
          "always",
        runtime.release.envelope.manifest.items[runtime.activeIndex]?.visibility
          ?.until ??
          "always",
        runtime.release.envelope.manifest.items[runtime.activeIndex]?.enabled ?? true
      ].join(":")
    : null;

  const visibilityScheduleKey = isPlaybackRuntime(runtime)
    ? runtime.release.envelope.manifest.items
        .map((item) =>
          [
            item.id,
            item.enabled ?? true,
            item.dynamicTemplate?.snapshotHash ?? "",
            item.visibility?.from ?? "",
            item.visibility?.until ?? ""
          ].join(":")
        )
        .join("|")
    : null;

  useEffect(() => {
    const playbackRuntime = runtimeRef.current;
    if (!isPlaybackRuntime(playbackRuntime) || screenUnderlayPaused) return;

    const now = Date.now();
    const items = playbackRuntime.release.envelope.manifest.items;
    const activeItem = items[playbackRuntime.activeIndex];
    if (!activeItem || !isPlayerManifestItemPlayable(activeItem, now)) {
      const nextIndex = findFirstPlayableItemIndex(items, now);
      if (nextIndex >= 0 && nextIndex !== playbackRuntime.activeIndex) {
        playbackReadyRef.current = false;
        setPlaybackAttempt((attempt) => attempt + 1);
        setPlaybackOccurrence(value => value + 1);
        setRuntime((currentRuntime) =>
          isPlaybackRuntime(currentRuntime) &&
          currentRuntime.release.envelope.manifest.releaseId ===
            playbackRuntime.release.envelope.manifest.releaseId
            ? {
                ...currentRuntime,
                activeIndex: nextIndex,
                syncMessage:
                  "Playlist is naar het actieve zichtbaarheidsvenster bijgewerkt."
              }
            : currentRuntime
        );
      }
    }

    const nextChangeDelayMs = getNextPlayerVisibilityChangeDelayMs(items, now);
    if (nextChangeDelayMs === null) return;
    const timer = window.setTimeout(
      () => setVisibilityRevision((revision) => revision + 1),
      Math.min(2_147_000_000, Math.max(50, nextChangeDelayMs))
    );
    return () => window.clearTimeout(timer);
  }, [screenUnderlayPaused, visibilityRevision, visibilityScheduleKey]);

  useEffect(() => {
    const playbackRuntime = runtimeRef.current;
    if (!isPlaybackRuntime(playbackRuntime)) {
      return;
    }

    const activeItem =
      playbackRuntime.release.envelope.manifest.items[playbackRuntime.activeIndex];

    if (!activeItem) {
      return;
    }
    if (!isPlayerManifestItemPlayable(activeItem) || !playbackReadyRef.current) return;
    // A healthy decoder owns the natural video/trim boundary. Its progress
    // watchdog detects a stall; an unrelated wall timer must not cut it short.
    if (((activeItem.kind === "video"&&!activeItem.sitesStudioPresentation)||activeItem.syncDynamic||activeItem.onlinePlayback?.kind==="youtube") && !durationOverrideMs) return;

    // Renderer/data clocks may restart at a page boundary. The occurrence's
    // outer item deadline survives that redraw and remains owned by playback.
    const timerKey = `${playbackRuntime.release.envelope.manifest.releaseId}:${activeItem.id}:${playbackOccurrence}`;
    const durationMs = getPlayerItemPlaybackDurationMs(activeItem, durationOverrideMs);
    if (playbackTimerStateRef.current?.key !== timerKey) {
      playbackTimerStateRef.current = {
        key: timerKey,
        remainingMs: durationMs,
        startedAt: null
      };
    }
    const timerState = playbackTimerStateRef.current;
    if (screenUnderlayPaused) {
      timerState.startedAt = null;
      return;
    }
    timerState.startedAt = performance.now();
    const timer = window.setTimeout(() => {
      if (playbackTimerStateRef.current?.key === timerKey) {
        playbackTimerStateRef.current = null;
      }
      if (activeItem.kind === "video" && !activeItem.sitesStudioPresentation && !playbackReadyRef.current) {
        void handlePlaybackFailure(activeItem.id, "VIDEO_START_TIMEOUT");
        return;
      }
      void advancePlayback(activeItem.id);
    }, Math.max(1, timerState.remainingMs));

    return () => {
      window.clearTimeout(timer);
      const current = playbackTimerStateRef.current;
      if (current?.key === timerKey && current.startedAt !== null) {
        current.remainingMs = Math.max(
          1,
          current.remainingMs - (performance.now() - current.startedAt)
        );
        current.startedAt = null;
      }
    };
  }, [
    advancePlayback,
    durationOverrideMs,
    handlePlaybackFailure,
    playbackOccurrence,
    playbackReadyRevision,
    playbackScheduleKey,
    screenUnderlayPaused
  ]);

  useEffect(() => {
    let recoveryHeartbeatTimer: number | undefined;
    let heartbeatInFlight = false;
    let heartbeatPending = false;
    let heartbeatStopped = false;

    async function sendHeartbeat() {
      if (heartbeatStopped) return;
      if (heartbeatInFlight) { heartbeatPending = true; return; }
      heartbeatInFlight = true;
      const storage = await readStorageEstimate();
      const currentRuntime = runtimeRef.current;
      const deviceToken = readStoredDeviceToken();
      if (
        !deviceToken ||
        (!isPlaybackRuntime(currentRuntime) && !isWaitingContentRuntime(currentRuntime))
      ) { heartbeatInFlight = false; return; }
      const playbackRuntime = isPlaybackRuntime(currentRuntime)
        ? currentRuntime
        : null;
      const activeItem = playbackRuntime
        ? playbackRuntime.release.envelope.manifest.items[playbackRuntime.activeIndex]
        : null;
      const reportedPlaybackError = lastPlaybackErrorRef.current;
      const tracker = videoSample.current?.progress;
      const now = performance.now();
      const elapsed = (since: number | null) => since === null ? null : Math.max(0, Math.round(now - since));
      const state = document.hidden ? "background" : goalPausedRef.current ? "overlay" :
        neutralRef.current || (reportedPlaybackError && !reportedPlaybackError.recoveredAt) ? "stalled" :
        tracker?.suspended ? "paused" : !playbackReadyRef.current || reportedMovement.current !== mainOccurrenceRef.current ? "starting" :
        tracker?.moving ? "moving" : tracker ? "starting" : "static";
      const automationReport = readAutomationReport(window.localStorage);
      const automationCapabilities = readAutomationCapabilities(window.localStorage);
      const syncPhase = !playbackRuntime
        ? null
        : playbackRuntime.state === "DOWNLOADING"
          ? "downloading"
          : playbackRuntime.state === "VERIFYING"
            ? "verifying"
            : playbackRuntime.state === "SWITCH_PENDING"
              ? "switch_pending"
              : "active";

      // A replacement may itself own a new window. Keep the old restoration
      // receipt ahead of that window's reports until a matching heartbeat has
      // succeeded; ordinary report updates must not erase it before dispatch.
      let restoredReceipt=matchdayRestoredReportRef.current;
      if(restoredReceipt&&(!playbackRuntime||domTargetKey(playbackRuntime.release.envelope)!==restoredReceipt.visibleKey||
        presentedReleaseIdRef.current!==restoredReceipt.report.releaseId||publicationTraceRef.current?.releaseId!==restoredReceipt.report.releaseId||!publicationTraceRef.current.firstFrameAt)){
        if(matchdayRestoredReportRef.current===restoredReceipt)matchdayRestoredReportRef.current=null;
        restoredReceipt=null;
      }
      const restoredCompositionReady=!playbackRuntime?.release.envelope.composition||compositionAckRef.current===`${playbackRuntime.release.envelope.composition.published.id}:${playbackRuntime.release.envelope.target?.revision}`;
      const sentRestoredReceipt=restoredCompositionReady?restoredReceipt:null;
      const windowReport=sentRestoredReceipt?.report??(matchdayWindowReportRef.current===restoredReceipt?.report?null:matchdayWindowReportRef.current);
      try {
        const response = await fetchPlayerOriginWithTimeout("/api/player/heartbeat", {
          body: JSON.stringify({
            syncRetryAcknowledgedAt: syncRetryAcknowledgedRef.current,
            activeReleaseId: presentedReleaseIdRef.current,
            activeCompositionId:compositionAckRef.current?.split(":")[0]??null,
            desiredCompositionId:playbackRuntime?.release.envelope.composition?.published.id??null,
            runtimeVersion: currentPlayerApplicationVersion(),
            sourceDomProtocol:supportsSyncDomV2()?2:undefined,
            sourceDataConfirmation:visibleSourceRef.current,
            ...(supportsMatchdayExpiry()?{matchdayExpiryProtocol:matchdayExpiryVersion,matchdayWindow:windowReport}:{}),
            publicationTrace: publicationTraceRef.current,
            preparationError: preparationErrorRef.current,
            automationCapabilities,
            automationReport,
            currentItemId: activeItem?.id ?? null,
            desiredReleaseId: playbackRuntime
              ? desiredReleaseIdRef.current ?? playbackRuntime.pendingRelease?.envelope.manifest.releaseId ??
                playbackRuntime.release.envelope.device.desiredReleaseId ??
                playbackRuntime.release.envelope.manifest.releaseId
              : null,
            lastPlaybackError: reportedPlaybackError,
            playbackProgress: {
              version: 1, state, occurrence: occurrenceNumber.current,
              ageMs: elapsed(lastProgress.current), frames: tracker?.frames ?? null,
              positionMs: tracker ? Math.round(tracker.position * 1_000) : null,
              waitingMs: pendingTargetRef.current?.token.isCurrent() ? elapsed(waitingSince.current) : null,
              failure: failureDetails.current, reloadId: lastReloadCommand.current, reloadProgress: reloadProgress.current
            },
            mediaTraffic: playerMediaTraffic.snapshot(),
            goalVideoDiagnostics: goalVideoTelemetry(),
            goalVideoCapabilities: goalVideoCapabilities("react", currentPlayerApplicationVersion()),
            networkState: readPlayerConnectivity() ? "online" : "offline",
            runtimeState: playbackRuntime?.state ?? "READY",
            storageQuotaBytes: storage.quota,
            storageUsedBytes: storage.usage,
            syncPhase: preparationErrorRef.current ? "failed" : syncPhase === "active" && !playbackReadyRef.current ? "verifying" : syncPhase
          }),
          headers: {
            Authorization: `Bearer ${deviceToken}`,
            "Content-Type": "application/json"
          },
          method: "POST"
        }, 10_000);
        if (!response.ok) throw new Error("Heartbeat is geweigerd.");
        if(sentRestoredReceipt&&matchdayRestoredReportRef.current===sentRestoredReceipt){
          matchdayRestoredReportRef.current=null;
          if(matchdayWindowReportRef.current!==sentRestoredReceipt.report)heartbeatPending=true;
        }
        const heartbeat = await response.json().catch(() => null) as {
          automation?: unknown;
          syncRetryRequestedAt?: string | null;
          ok?: boolean;
        } | null;
        if (typeof heartbeat?.syncRetryRequestedAt === "string" && Number.isFinite(Date.parse(heartbeat.syncRetryRequestedAt))) {
          window.dispatchEvent(new CustomEvent("veyocast:sync-requested", { detail: heartbeat.syncRetryRequestedAt }));
        }
        if (heartbeat?.automation !== undefined) {
          storeAutomationSync(window.localStorage, heartbeat.automation);
        }
        if (automationReport) {
          clearAutomationReport(window.localStorage, automationReport);
          queueAutomationHeartbeatConfirmation(
            window.localStorage,
            automationReport,
            createAutomationEventId(),
            new Date().toISOString()
          );
        }
        if (
          reportedPlaybackError?.recoveredAt &&
          lastPlaybackErrorRef.current === reportedPlaybackError
        ) {
          lastPlaybackErrorRef.current = null;
          failureDetails.current = null;
          if (recoveryHeartbeatTimer) window.clearTimeout(recoveryHeartbeatTimer);
          recoveryHeartbeatTimer = window.setTimeout(() => {
            void sendHeartbeat();
          }, 1_000);
        }
      } catch {
        // Transport failures are reported by fetchPlayerOrigin; heartbeat retries continue.
      } finally {
        heartbeatInFlight = false;
        if (heartbeatPending && !heartbeatStopped) { heartbeatPending = false; void sendHeartbeat(); }
      }
    }

    sendHeartbeatRef.current = () => {
      void acknowledgeVisibleComposition();
      void sendHeartbeat();
    };

    const initialHeartbeatTimer = window.setTimeout(() => {
      void sendHeartbeat();
    }, 1_000);
    const heartbeatTimer = window.setInterval(() => {
      void acknowledgeVisibleComposition();
      void sendHeartbeat();
    }, 30_000);

    return () => {
      heartbeatStopped = true;
      window.clearTimeout(initialHeartbeatTimer);
      window.clearInterval(heartbeatTimer);
      if (recoveryHeartbeatTimer) window.clearTimeout(recoveryHeartbeatTimer);
      sendHeartbeatRef.current = null;
    };
  }, [acknowledgeVisibleComposition]);

  const recoveryMenu = recoveryMenuOpen ? (
    <PlayerRecoveryMenu
      installationId={installationDisplayId}
      lastErrorCode={
        pairingMachine.lastErrorCode ??
        lastPlaybackErrorRef.current?.code ??
        "Geen"
      }
      networkStatus={
        readPlayerConnectivity()
          ? "Browser en VeyoCast-origin bereikbaar"
          : "VeyoCast-origin niet bereikbaar"
      }
      onClose={() => setRecoveryMenuOpen(false)}
      onNewPairing={() => {
        void handleLocalNewPairing();
      }}
      onRetry={handleLocalRetry}
      playerVersion={process.env.NEXT_PUBLIC_APP_VERSION ?? "development"}
      transportDiagnostic={formatPlayerTransportDiagnostic(
        readLatestPlayerTransportDiagnostic()
      )}
    />
  ) : null;

  let playerView: ReactNode;
  if (isPlaybackRuntime(runtime)) {
    playerView = (
      neutral ? <SyncPlayerStatus stage="boot" landmark="VeyoCast player" footer="De uitzending wordt automatisch hervat" /> :
      <PlaybackMonitor.Provider value={{ occurrence: mainOccurrenceRef.current, sample: videoSample, progress: confirmProgress }}>
      <PlaybackView key={layerGeneration}
        canPresent={runtime.release.envelope.matchdayWindow?()=>!matchdayClockRef.current.expired(runtime.release.envelope,performance.now()):undefined}
        frameContextKey={matchdayWindowIdentity(runtime.release.envelope)}
        matchdayReady={playbackReadyRef.current&&matchdayFrameKey===domTargetKey(runtime.release.envelope)}
        deviceCredential={readStoredDeviceToken()}
        onActivation={handlePlaybackActivation}
        onZoneBoundary={handleZoneBoundary}
        compositionBoundary={compositionBoundaryRef.current}
        onZoneFrame={handleZoneFrame}
        onSponsorPause={setSponsorPaused}
        goalPaused={screenGoalPaused}
        goal={realtimeGoal.active}
        onGoalComplete={realtimeGoal.complete}
        onGoalReady={realtimeGoal.rendered}
        liveMatchStates={realtimeGoal.matchStates}
        onFailure={handlePlaybackFailure}
        onBoundary={handlePlaybackBoundary}
        onEnded={handlePlaybackEnded}
        onReady={handlePlaybackReady}
        playbackAttempt={playbackAttempt}
        playbackOccurrence={playbackOccurrence}
        runtime={runtime}
        underlayPaused={screenUnderlayPaused}
        watchdogTimeoutMs={watchdogTimeoutMs}
      />
      </PlaybackMonitor.Provider>
    );
  } else if (runtime.state === "SYNCING") {
    playerView = <SyncPlayerStatus stage={initialPlayerPreparationStage(initialPreparationPhase)} landmark="VeyoCast player sync" footer="Publicatie voorbereiden" />;
  } else if (runtime.state === "BOOTING") {
    playerView = <SyncPlayerStatus stage="boot" landmark="VeyoCast player sync" footer="Player starten" />;
  } else if (runtime.state === "PAIRING_RETRY") {
    playerView = (
      <SyncPlayerStatus
        stage="recovery" landmark="VeyoCast player sync" footer="Automatisch opnieuw proberen"
        detail={runtime.reason}
        problem={{ code: runtime.errorCode, cause: runtime.reason, effect: "Een veilige koppelcode is nog niet beschikbaar.", recovery: pairingMachine.recoveryHintVisible ? "De Player probeert automatisch opnieuw. Houd OK acht seconden ingedrukt voor herstelopties." : "De Player probeert automatisch opnieuw; vernieuwen is niet nodig." }}
        onRetry={handleLocalRetry}
      />
    );
  } else if (runtime.state === "READY") {
    playerView = (
      <SyncPlayerStatus
        stage="no-content" landmark="VeyoCast player gereed" footer="Gekoppeld en gereed"
        screenName={runtime.device.screenName}
      />
    );
  } else if (
    runtime.state === "ERROR_RECOVERABLE" ||
    runtime.state === "DISABLED"
  ) {
    const stage = playerProblemStage(runtime.error.code, runtime.state === "DISABLED");
    playerView = <SyncPlayerStatus stage={stage} landmark="VeyoCast player status" title={stage === "error" ? problemTitle(runtime.error.code) : undefined} problem={runtime.error} footer={stage === "offline-empty" ? "Verbinding nodig" : "Herstel beschikbaar"} onRetry={runtime.state === "DISABLED" ? undefined : handleLocalRetry} />;
  } else {
    playerView = (
      <PairingPanel
        pairingCode={
          runtime.state === "UNPAIRED" ? runtime.pairingCode : undefined
        }
        expiresAt={runtime.state === "UNPAIRED" ? runtime.expiresAt : undefined}
        onRetry={handleLocalRetry}
      />
    );
  }

  return <>{playerView}{recoveryMenu}</>;
}

function PlaybackView({
  canPresent,frameContextKey,matchdayReady,deviceCredential,
  onActivation,
  onZoneBoundary,
  compositionBoundary,onZoneFrame,onSponsorPause,goalPaused,
  goal,
  onGoalComplete,onGoalReady,
  liveMatchStates,
  onFailure,
  onBoundary,
  onEnded,
  onReady,
  playbackAttempt,
  playbackOccurrence,
  runtime,
  underlayPaused,
  watchdogTimeoutMs
}: {
  canPresent?:()=>boolean;frameContextKey:string;matchdayReady:boolean;deviceCredential:string|null;
  onActivation: () => void;
  onZoneBoundary: () => void;
  compositionBoundary:ScreenCompositionBoundary;onZoneFrame:(zone:"side"|"bottom",releaseId:string)=>void;onSponsorPause:(paused:boolean)=>void;goalPaused:boolean;
  goal: ActiveLedScoresOverlay | null;
  onGoalComplete: (deliveryId: string) => void;
  onGoalReady: (deliveryId: string) => void;
  liveMatchStates: ReadonlyMap<string, LedScoresMatchState>;
  onFailure: (itemId: string, code: PlaybackFailureCode) => void;
  onBoundary?: (itemId: string) => void;
  onEnded: (itemId: string) => void;
  onReady: (itemId: string, occurrenceKey: string, dataIdentity: string) => void;
  playbackAttempt: number;
  playbackOccurrence: number;
  runtime: PlaybackRuntime;
  underlayPaused: boolean;
  watchdogTimeoutMs: number;
}) {
  const manifest = runtime.release.envelope.manifest;
  const entitlement = runtime.release.envelope.entitlement;
  const entitlementMode = runtime.release.envelope.entitlementVerified === false
    ? "veyocast_verification_splash"
    : resolvePlayerEntitlementMode(entitlement);
  if (entitlementMode === "veyocast_billing_splash" || entitlementMode === "veyocast_verification_splash" || entitlementMode === "system_suspended") {
    return <BillingSystemSplash mode={entitlementMode} screenName={runtime.release.envelope.device.screenName} />;
  }
  const activeItem = manifest.items[runtime.activeIndex] ?? manifest.items[0];

  const mainEmpty=!activeItem||(!underlayPaused&&!isPlayerManifestItemPlayable(activeItem));
  if (mainEmpty && !runtime.release.envelope.composition) {
    return (
      <VerifiedEmptyZone canPresent={canPresent} fullscreen identity={`main:${screenCompositionZoneFrameIdentity(runtime.release.envelope)}`} screenName={runtime.release.envelope.device.screenName} paused={underlayPaused} onFrame={()=>{if(activeItem)onReady(activeItem.id,playerActivationIdentity(manifest.releaseId,"main",runtime.activeIndex,playbackOccurrence),playerItemDataIdentity(activeItem));}} onBoundary={()=>{if(activeItem)onEnded(activeItem.id);}}/>
    );
  }

  const presentation = activeItem ? resolvePlayerItemPresentation(activeItem) : undefined;
  const activeTheme = themePresentationFromDynamicData(
    activeItem?.dynamicTemplate?.data
  );
  return (
    <main className="playback-shell" aria-label="VeyoCast player">
      <section
        className="playback-stage"
        aria-label="Release playback"
        style={
          presentation?.backgroundColor
            ? { backgroundColor: presentation.backgroundColor }
            : undefined
        }
      >
        <div className={runtime.release.envelope.composition?styles.compositionZone:undefined} style={runtime.release.envelope.composition?{position:"absolute",...Object.fromEntries(Object.entries(screenCompositionGeometry(runtime.release.envelope.composition.published.configuration).find(zone=>zone.id==="main")!).filter(([key])=>["left","top","width","height"].includes(key)).map(([key,value])=>[key,`${value}%`]))}:{position:"absolute",inset:0}}>
        {mainEmpty?<VerifiedEmptyZone canPresent={canPresent} identity={`main:${screenCompositionZoneFrameIdentity(runtime.release.envelope)}`} screenName={runtime.release.envelope.device.screenName} paused={underlayPaused} onFrame={()=>{if(activeItem)onReady(activeItem.id,playerActivationIdentity(manifest.releaseId,"main",runtime.activeIndex,playbackOccurrence),playerItemDataIdentity(activeItem));}} onBoundary={()=>{if(activeItem)onEnded(activeItem.id);}}/>:activeItem?<PlaybackScene canPresent={canPresent} frameContextKey={frameContextKey} onBoundary={onBoundary}
          activationKey={playerActivationIdentity(manifest.releaseId,"main",runtime.activeIndex,playbackOccurrence)}
          onActivation={onActivation}
          item={activeItem}
          liveMatchStates={liveMatchStates}
          onEnded={onEnded}
          onFailure={onFailure}
          onReady={onReady}
          playbackAttempt={playbackAttempt}
          paused={underlayPaused}
          watchdogTimeoutMs={watchdogTimeoutMs}
        />:null}
        </div>
        {runtime.release.envelope.composition&&screenCompositionGeometry(runtime.release.envelope.composition.published.configuration).filter(zone=>zone.id!=="main").map(zone=>{const envelope=runtime.release.envelope.composition!.zones[zone.id as "side"|"bottom"];return envelope?<div className={styles.compositionZone} key={zone.id} style={{position:"absolute",left:`${zone.left}%`,top:`${zone.top}%`,width:`${zone.width}%`,height:`${zone.height}%`,overflow:"hidden"}}><ScreenCompositionZone canPresent={canPresent} frameContextKey={frameContextKey} key={`${zone.id}:${envelope.manifest.releaseId}`} zoneId={zone.id as "side"|"bottom"} envelope={envelope} paused={underlayPaused} boundary={compositionBoundary} onActivation={onActivation} onBoundary={onZoneBoundary} onDomFailure={()=>{if(activeItem)onFailure(activeItem.id,'SYNC_DOM_ERROR');}} onFrame={onZoneFrame} liveMatchStates={liveMatchStates} watchdogTimeoutMs={watchdogTimeoutMs}/></div>:null;})}
        <SponsorLayer
          onFullscreenVisibility={onSponsorPause} paused={goalPaused}
          activeItemId={activeItem?.id??""}
          plan={manifest.sponsorPlan}
          screenId={runtime.release.envelope.device.screenId}
          showFullscreen={!mainEmpty&&activeItem?.id === manifest.items[0]?.id}
          theme={activeTheme}
        />
        <PlayerMatchdayActions envelope={runtime.release.envelope} credential={deviceCredential} ready={matchdayReady} paused={underlayPaused}/>
        <LedScoresExperienceOverlay overlay={goal} theme={activeTheme} onComplete={onGoalComplete} onReady={onGoalReady} />
        <img
          alt=""
          aria-hidden="true"
          className="playback-brand-mark"
          data-testid="player-brand-mark"
          src="/assets/full-light.svg"
        />
        {entitlement && entitlementMode === "tenant_content_with_warning" ? <BillingWarningChip entitlement={entitlement} /> : null}
      </section>
      <aside hidden aria-label="Player diagnostics">
        <span>{runtime.state}</span>
        <span>{manifest.label}</span>
        <span>Item {runtime.activeIndex + 1} van {manifest.items.length}</span>
        <span>{runtime.release.envelope.diagnostics.syncStatus}</span>
        <span>{runtime.syncMessage}</span>
      </aside>
    </main>
  );
}

function BillingWarningChip({ entitlement }: { entitlement: NonNullable<PlayerManifestEnvelope["entitlement"]> }) {
  const days = entitlementRemainingDays(entitlement);
  return <aside {...playerSystemThemeAttributes} className="billing-warning-chip" role="status"><span aria-hidden="true">!</span><div><strong>Betaling vereist</strong><small>{days > 1 ? `Nog ${days} dagen` : days === 1 ? "Vandaag oplossen" : "Herstel nu"}</small></div></aside>;
}

function BillingSystemSplash({ mode, screenName }: { mode: "system_suspended" | "veyocast_billing_splash" | "veyocast_verification_splash"; screenName: string }) {
  const verification = mode === "veyocast_verification_splash";
  const suspended = mode === "system_suspended";
  return <main {...playerSystemThemeAttributes} className="billing-system-splash" aria-label={verification ? "Abonnement verifiëren" : suspended ? "Player gepauzeerd" : "Betaling herstellen"}>
    <img alt="VeyoCast" className="billing-system-splash__logo" src="/assets/full-light.svg"/>
    <div className="billing-system-splash__copy"><span className="billing-system-splash__signal" aria-hidden="true">{verification ? "↻" : suspended ? "‖" : "!"}</span><p>{verification ? "VERIFICATIE NODIG" : suspended ? "PLAYER GEPAUZEERD" : "BETALING HERSTELLEN"}</p><h1>{verification ? "Verbind om het abonnement veilig te controleren." : suspended ? "Dit scherm is tijdelijk door VeyoCast gepauzeerd." : "De content is veilig bewaard."}</h1><p>{verification ? "Dit is geen melding van wanbetaling. Zodra de verbinding terug is, controleert de Player automatisch de geldige entitlement." : suspended ? "Neem contact op met de beheerder of VeyoCast Support." : "Een beheerder kan de betaalmethode in Control herstellen. Publiceren of opnieuw downloaden is daarna niet nodig."}</p><p className="billing-system-splash__support">Scherm: {screenName} · control.veyocast.nl/dashboard/settings/billing</p></div>
  </main>;
}

const sponsorProofStorageKey = "veyocast-player-sponsor-proof-v1";
export const sponsorPositions = [
  "fullscreen",
  "presented_by",
  "footer",
  "corner",
  "match_sponsor",
  "match_ball_sponsor"
] as const satisfies readonly SponsorPositionKey[];

function SponsorLayer({ activeItemId, plan, screenId, showFullscreen, theme, paused, onFullscreenVisibility }: {
  paused:boolean;onFullscreenVisibility:(visible:boolean)=>void;
  activeItemId: string;
  plan: PlayerManifestEnvelope["manifest"]["sponsorPlan"];
  screenId: string;
  showFullscreen: boolean;
  theme: FrozenPlayerTheme | null;
}) {
  const [fullscreenActive,setFullscreenActive]=useState(false);
  const fullscreenVisibility=useCallback((visible:boolean)=>{setFullscreenActive(visible);onFullscreenVisibility(visible);},[onFullscreenVisibility]);
  if (!plan || Date.parse(plan.expiresAt) <= Date.now()) return null;
  const selections = sponsorPositions.flatMap((positionKey) => {
    if (positionKey === "fullscreen" && !showFullscreen) return [];
    const selection = selectPlayerSponsor({
      orientation: typeof window === "undefined" || window.innerWidth >= window.innerHeight
        ? "landscape"
        : "portrait",
      plan,
      positionKey,
      seed: `${screenId}:${activeItemId}:${plan.revisionId}`
    });
    return selection ? [{ positionKey, selection }] : [];
  });
  return <div
    aria-label="Sponsoruitingen"
    className="sponsor-layer"
    data-design-revision={theme?.designRevision ?? "player-fallback"}
    data-motion-state={theme?.motionEnabled === false ? "off" : "on"}
    data-theme-authority={theme ? "frozen-release" : "player-fallback"}
    data-theme-mode={theme?.mode ?? "dark"}
    style={theme?.style}
  >
    {selections.map(({ positionKey, selection }) => <SponsorPlacement
      key={`${activeItemId}:${positionKey}:${selection.creative.creativeId}`}
      planRevisionId={plan.revisionId}
      positionKey={positionKey}
      selection={selection}
      theme={theme}
      paused={paused||(positionKey!=="fullscreen"&&fullscreenActive)}
      onVisibilityChange={positionKey === "fullscreen" ? fullscreenVisibility : undefined}
    />)}
  </div>;
}

export function SponsorPlacement({ planRevisionId, positionKey, selection, theme, paused=false,onVisibilityChange }: {
  planRevisionId: string;
  positionKey: SponsorPositionKey;
  selection: SponsorPlaybackSelection;
  theme: FrozenPlayerTheme | null;
  paused?:boolean;
  onVisibilityChange?:(visible:boolean)=>void;
}) {
  const { creative, placement } = selection;
  const [visible, setVisible] = useState(true);
  const [ready,setReady]=useState(false);
  const remaining=useRef(creative.durationSeconds*1000);
  const proofSent=useRef(false);
  useEffect(()=>{onVisibilityChange?.(visible);return()=>onVisibilityChange?.(false);},[onVisibilityChange,visible]);
  useEffect(() => {
    if(paused||!ready||!visible||proofSent.current)return;
    const started=performance.now();
    const timeout = window.setTimeout(() => {
      if (positionKey === "fullscreen") setVisible(false);
      proofSent.current=true;
      void queueAndFlushSponsorProof({
        campaignId: placement.campaignId,
        context: placement.context,
        creativeId: creative.creativeId,
        eventId: crypto.randomUUID(),
        happenedAt: new Date().toISOString(),
        planRevisionId,
        playedMs: Math.round(creative.durationSeconds * 1_000),
        positionId: placement.positionId,
        sponsorId: placement.sponsorId
      });
    }, Math.max(1,remaining.current));
    return () => {window.clearTimeout(timeout);remaining.current=Math.max(1,remaining.current-(performance.now()-started));};
  }, [creative, paused, placement, planRevisionId, positionKey,ready,visible]);

  if (!visible) return null;
  return <figure
    className={`sponsor-placement sponsor-placement--${positionKey}`}
    data-design-revision={theme?.designRevision ?? "player-fallback"}
    data-motion-state={theme?.motionEnabled === false ? "off" : "on"}
    data-position={positionKey}
    data-theme-authority={theme ? "frozen-release" : "player-fallback"}
    data-theme-mode={theme?.mode ?? "dark"}
    style={theme?.style}
  >
    <img alt={`${creative.sponsorName}, sponsor`} src={creative.url} onLoad={()=>setReady(true)} onError={()=>setVisible(false)} />
    {positionKey === "presented_by" ? <figcaption>Mede mogelijk gemaakt door</figcaption> : null}
  </figure>;
}

async function queueAndFlushSponsorProof(event: SponsorPlayEvent) {
  const queued = appendSponsorProof(readSponsorProofQueue(), event);
  writeSponsorProofQueue(queued);
  const token = readStoredDeviceToken();
  if (!token || navigator.onLine === false) return;
  const batch = queued.slice(0, 100);
  try {
    const response = await fetch("/api/player/sponsor-events", {
      body: JSON.stringify({ events: batch }),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      method: "POST"
    });
    if (!response.ok) return;
    writeSponsorProofQueue(removeAcceptedSponsorProof(queued, batch.map((item) => item.eventId)));
  } catch {
    // De durable lokale wachtrij wordt na de volgende vertoning opnieuw aangeboden.
  }
}

function readSponsorProofQueue(): SponsorPlayEvent[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(sponsorProofStorageKey) ?? "[]");
    return Array.isArray(value) ? value.slice(-500) : [];
  } catch {
    return [];
  }
}

function writeSponsorProofQueue(queue: readonly SponsorPlayEvent[]) {
  try {
    window.localStorage.setItem(sponsorProofStorageKey, JSON.stringify(queue));
  } catch {
    // Playback blijft leidend wanneer browseropslag tijdelijk niet beschikbaar is.
  }
}

type PlaybackSceneEntry = {
  item: PlayerManifestItem;
  key: string;
};

type PlaybackSceneState = {
  current: PlaybackSceneEntry;
  outgoing?: PlaybackSceneEntry;
  ready: boolean;
  transition: "cut" | "crossfade" | "wipe";
};

export function PlaybackScene({
  canPresent,frameContextKey,
  activationKey,
  onActivation,
  item,
  liveMatchStates,
  onBoundary,
  onEnded,
  onFailure,
  onReady,
  playbackAttempt,
  paused,
  watchdogTimeoutMs
}: {
  canPresent?:()=>boolean;frameContextKey?:string;
  activationKey: string;
  onActivation: () => void;
  item: PlayerManifestItem;
  liveMatchStates: ReadonlyMap<string, LedScoresMatchState>;
  onBoundary?: (itemId: string) => void;
  onEnded: (itemId: string) => void;
  onFailure: (itemId: string, code: PlaybackFailureCode) => void;
  onReady: (itemId: string, occurrenceKey: string, dataIdentity: string) => void;
  playbackAttempt: number;
  paused: boolean;
  watchdogTimeoutMs: number;
}) {
  const dom=item.menuDom??(item.syncDynamic?.schemaVersion===2?item.syncDynamic:null);
  const domResources=dom?JSON.stringify([dom.configurationHash,...Object.entries(dom.assets).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,asset])=>[id,asset.checksumSha256])]):'';
  const currentRoot=useRef<HTMLDivElement>(null);
  const requestedKey = dom?`${item.id}:dom:${domResources}`:`${item.id}:${playbackAttempt}:${domResources}`;
  const lastVisibleSceneRef=useRef<PlaybackSceneEntry|null>(null);
  const presentedOccurrence=useRef<string|null>(null);
  const presentationAllowed=useRef(canPresent);presentationAllowed.current=canPresent;
  const mayShow=()=>presentedOccurrence.current===activationKey||presentationAllowed.current?.()!==false;
  const requestedSceneRef = useRef<PlaybackSceneEntry>({
    item,
    key: requestedKey
  });
  requestedSceneRef.current = { item, key: requestedKey };
  const transitionTimerRef = useRef<number | null>(null);
  const [scene, setScene] = useState<PlaybackSceneState>(() => ({
    current: requestedSceneRef.current,
    ready: false,
    transition: resolvePlayerItemPresentation(item).transition
  }));

  const activatedRef = useRef<string | null>(null);
  useEffect(() => {
    // The requested current scene owns activation. Outgoing transition layers,
    // preparation and response-driven renders never start another occurrence.
    if (paused || scene.current.key !== requestedKey || activatedRef.current === activationKey) return;
    activatedRef.current = activationKey;
    onActivation();
  }, [activationKey, item, onActivation, paused, requestedKey, scene.current.key]);

  useLayoutEffect(() => {
    if (scene.current.key === requestedKey) return;

    const requestedScene = requestedSceneRef.current;
    const requestedTransition =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "cut"
        : resolvePlayerItemPresentation(requestedScene.item).transition;

    setScene((currentScene) => ({
      current: requestedScene,
      outgoing: currentScene.ready
        ? lastVisibleSceneRef.current?.key===currentScene.current.key?lastVisibleSceneRef.current:currentScene.current
        : currentScene.outgoing,
      ready: false,
      transition: requestedTransition
    }));
  }, [requestedKey, scene.current.key]);

  useEffect(() => {
    if (!scene.ready || !scene.outgoing) return;
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    transitionTimerRef.current = window.setTimeout(
      () => {
        setScene((currentScene) => ({
          current: currentScene.current,
          ready: currentScene.ready,
          transition: currentScene.transition
        }));
        transitionTimerRef.current = null;
      },
      scene.transition === "crossfade"
        ? 480
        : scene.transition === "wipe"
          ? 520
          : 80
    );

    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, [scene.current.key, scene.outgoing, scene.ready, scene.transition]);

  useEffect(
    () => () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    },
    []
  );

  useEffect(() => {
    if (!scene.ready) return;
    let second=0;const started=performance.now();
    const report=()=>{
      if(!mayShow()){if(currentRoot.current)currentRoot.current.style.display='none';return;}
      if(item.menuDom){const root=currentRoot.current?.querySelector<HTMLElement>('[data-menu-content-hash]');if(root?.dataset.menuContentHash!==item.menuDom.contentHash||!hasVisibleMenuDomFrame(root??null)){if(performance.now()-started<5000)second=requestAnimationFrame(report);return;}}
      if(item.syncDynamic?.schemaVersion===2){
        const root=currentRoot.current?.querySelector<HTMLElement>('[data-sync-ready="true"][data-sync-content-hash]');
        if(root?.dataset.syncContentHash!==item.syncDynamic.contentHash||!hasVisibleSyncDomFrame(root??null,item.syncDynamic.presentation.rendererVersion)){if(performance.now()-started<5000)second=requestAnimationFrame(report);return;}
      }
      lastVisibleSceneRef.current={item,key:scene.current.key};
      presentedOccurrence.current=activationKey;
      onReady(scene.current.item.id,activationKey,playerItemDataIdentity(item));
    };
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(report);});
    return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
  },[onReady,activationKey,scene.current.item.id,scene.current.key,scene.ready,playerItemDataIdentity(item),dom?`${dom.contentHash}:${playbackAttempt}`:undefined,frameContextKey]);


  const currentClassName = scene.ready
    ? {
        crossfade: styles.crossfade,
        cut: styles.cut,
        wipe: styles.wipe
      }[scene.transition]
    : styles.pending;

  return (
    <div className={`${styles.transitionStack} ${paused ? styles.paused : ""}`} data-underlay-paused={paused ? "true" : "false"}>
      {!scene.ready&&!scene.outgoing&&dom?<div className={styles.scene} data-sync-dom-startup="true"><SyncPlayerStatus embedded stage="boot" landmark="Uitzending voorbereiden" footer="Lokale uitzending starten"/></div>:null}
      {scene.outgoing ? (
        <div
          aria-hidden="true"
          className={`${styles.scene} ${
            scene.ready && scene.transition === "crossfade"
              ? styles.crossfadeOutgoing
              : ""
          }`}
          data-player-transition-outgoing={scene.transition}
          key={scene.outgoing.key}
        >
          <PlaybackMedia onBoundary={onBoundary}
            item={scene.outgoing.item}
            liveMatchStates={liveMatchStates}
            onEnded={onEnded}
            onFailure={onFailure}
            onReady={() => undefined}
            passive
            paused={paused}
            watchdogTimeoutMs={watchdogTimeoutMs}
          />
        </div>
      ) : null}
      <div
        ref={currentRoot}
        style={mayShow()?undefined:{display:'none'}}
        className={`${styles.scene} ${styles.current} ${currentClassName}`}
        data-main-playback={activationKey.includes(":main:") ? "true" : undefined}
        data-player-handoff={
          scene.ready ? "first-frame-ready" : "waiting-for-first-frame"
        }
        data-player-transition={scene.transition}
        key={scene.current.key}
      >
        <PlaybackMedia onBoundary={onBoundary}
          item={scene.current.key === requestedKey ? item : scene.current.item}
          iteration={playbackAttempt}
          liveMatchStates={liveMatchStates}
          onEnded={id => { if (requestedSceneRef.current.key === scene.current.key) onEnded(id); }}
          onFailure={(id, code) => { if (requestedSceneRef.current.key === scene.current.key) onFailure(id, code); }}
          onReady={() => {
            if(!mayShow()){if(currentRoot.current)currentRoot.current.style.display='none';return;}
            setScene((currentScene) =>
              currentScene.current.key === scene.current.key&&!currentScene.ready
                ? { ...currentScene, ready: true }
                : currentScene
            );
          }}
          paused={paused}
          watchdogTimeoutMs={watchdogTimeoutMs}
        />
      </div>
    </div>
  );
}

export function PlaybackMedia({
  item,
  liveMatchStates = new Map(),
  onBoundary,
  onEnded,
  onFailure,
  onPlaybackStateChange,
  onReady,
  iteration=0,
  passive = false,
  paused = false,
  watchdogTimeoutMs
}: {
  item: PlayerManifestItem;
  liveMatchStates?: ReadonlyMap<string, LedScoresMatchState>;
  onBoundary?: (itemId: string) => void;
  onEnded: (itemId: string) => void;
  onFailure: (itemId: string, code: PlaybackFailureCode) => void;
  onPlaybackStateChange?: (state: "ended" | "paused" | "playing") => void;
  onReady: (itemId: string) => void;
  iteration?:number;
  passive?: boolean;
  paused?: boolean;
  watchdogTimeoutMs: number;
}) {
  const renderStudioFallback = item.menuDom
    ? (ready:(id:string)=>void)=>{const report=()=>onFailure(item.id,'SYNC_DOM_ERROR');return <SyncDomBoundary key={item.id} revision={item.menuDom!.contentHash} report={report} passive={passive}><SitesDynamicMedia iteration={iteration} item={item} presentation={item.menuDom!.presentation} onReady={ready} onBoundary={onBoundary} passive={passive} paused={paused} fallback={<SyncDomFailure report={report} passive={passive}/>} /></SyncDomBoundary>;}
    : item.syncStudioPresentation||item.syncDynamic
    ? (ready: (itemId: string) => void,presentation?:SyncSlidePresentation) => {
      const report=()=>onFailure(item.id,'SYNC_DOM_ERROR');
      const content=<SyncStudioMedia iteration={iteration} item={item} presentationOverride={presentation} liveMatchStates={liveMatchStates} onReady={ready} onEnded={onEnded} passive={passive} paused={paused} fallback={item.syncDynamic?.schemaVersion===2?<SyncDomFailure report={report} passive={passive}/>:<BinaryPlaybackMedia item={item} onEnded={onEnded} onFailure={onFailure} onPlaybackStateChange={onPlaybackStateChange} onReady={ready} passive={passive} paused={paused} watchdogTimeoutMs={watchdogTimeoutMs} ownsImageBoundary={Boolean(item.syncDynamic)}/>}/>;
      return item.syncDynamic?.schemaVersion===2?<SyncDomBoundary key={item.id} revision={item.syncDynamic.contentHash} report={report} passive={passive}>{content}</SyncDomBoundary>:content;
    }
    : item.sitesStudioPresentation
    ? (ready: (itemId: string) => void) => <SitesDynamicMedia
      item={item}
      presentation={item.sitesStudioPresentation!}
      fallback={<BinaryPlaybackMedia item={item} onEnded={onEnded} onFailure={onFailure} onPlaybackStateChange={onPlaybackStateChange} onReady={ready} passive={passive} paused={paused} watchdogTimeoutMs={watchdogTimeoutMs} />}
      onReady={ready}
      onBoundary={onBoundary}
      passive={passive}
      paused={paused}
    />
    : undefined;
  if (item.onlinePlayback?.kind === "engage") {
    return (
      <EngagePlaybackMedia
        item={item}
        onFailure={onFailure}
        onReady={onReady}
        renderFallback={renderStudioFallback}
        passive={passive}
        paused={paused}
      />
    );
  }
  if (item.onlinePlayback?.kind === "youtube") {
    return (
      <YouTubePlaybackMedia
        item={item}
        onEnded={onEnded}
        onFailure={onFailure}
        onReady={onReady}
        renderFallback={renderStudioFallback}
        passive={passive}
        paused={paused}
      />
    );
  }
  if (renderStudioFallback) return renderStudioFallback(onReady);
  if (item.dynamicTemplate) {
    return (
      <DynamicTemplateMedia onBoundary={onBoundary}
        item={item}
        liveMatchStates={liveMatchStates}
        onEnded={onEnded}
        onReady={onReady}
        passive={passive}
        paused={paused}
      />
    );
  }

  return (
    <BinaryPlaybackMedia
      item={item}
      onEnded={onEnded}
      onFailure={onFailure}
      onPlaybackStateChange={onPlaybackStateChange}
      onReady={onReady}
      passive={passive}
      paused={paused}
      watchdogTimeoutMs={watchdogTimeoutMs}
    />
  );
}

function BinaryPlaybackMedia({
  item,
  onEnded,
  onFailure,
  onPlaybackStateChange,
  onReady,
  passive = false,
  paused = false,
  watchdogTimeoutMs,
  ownsImageBoundary=false,
}: {
  item: PlayerManifestItem;
  onEnded: (itemId: string) => void;
  onFailure: (itemId: string, code: PlaybackFailureCode) => void;
  onPlaybackStateChange?: (state: "ended" | "paused" | "playing") => void;
  onReady: (itemId: string) => void;
  passive?: boolean;
  paused?: boolean;
  watchdogTimeoutMs: number;
  ownsImageBoundary?:boolean;
}) {
  const presentation = resolvePlayerItemPresentation(item);
  const className = `playback-media playback-media--${item.fitMode}`;
  const mediaStyle = {
    ...(presentation.backgroundColor
      ? { backgroundColor: presentation.backgroundColor }
      : {}),
    ...playerMediaFrameBackgroundStyle(item),
    objectPosition: `${presentation.cropFocusX * 100}% ${presentation.cropFocusY * 100}%`
  };
  const failureReportedRef = useRef(false);
  const hasEndedRef = useRef(false);
  const monitor = React.useContext(PlaybackMonitor);
  const progress = useRef(new VideoProgress(performance.now()));
  const hasStartedRef = useRef(false);
  const fallbackAttemptedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const externallyPausedRef = useRef(paused);
  externallyPausedRef.current = paused;
  const readyFrameRef = useRef<number | null>(null);
  const readyFrameSecondRef = useRef<number | null>(null);
  const readyReportedRef = useRef(false);
  const [sourceUrl, setSourceUrl] = useState(item.source.url);
  const [imageReady,setImageReady]=useState(false),imageRemaining=useRef(getPlayerItemPlaybackDurationMs(item)),endedCallback=useRef(onEnded);
  endedCallback.current=onEnded;
  useEffect(()=>{
    if(!ownsImageBoundary||item.kind!=='image'||!imageReady||passive||paused||hasEndedRef.current)return;
    const started=performance.now(),timer=window.setTimeout(()=>{hasEndedRef.current=true;endedCallback.current(item.id);},Math.max(1,imageRemaining.current));
    return()=>{window.clearTimeout(timer);imageRemaining.current=Math.max(1,imageRemaining.current-(performance.now()-started));};
  },[ownsImageBoundary,item.kind,item.id,imageReady,passive,paused]);

  const reportFailure = useCallback((code: PlaybackFailureCode) => {
    if (passive || failureReportedRef.current || hasEndedRef.current) return;
    failureReportedRef.current = true;
    onFailure(item.id, code);
    const failed = videoRef.current;
    if (failed) {
      safelyPauseVideo(failed);
      failed.removeAttribute("src");
      failed.load();
    }
  }, [item.id, onFailure, passive]);
  const reportFailureRef = useRef(reportFailure);
  reportFailureRef.current = reportFailure;

  const reportReady = useCallback(() => {
    if (passive || readyReportedRef.current || failureReportedRef.current) return;
    readyReportedRef.current = true;
    if(ownsImageBoundary&&item.kind==='image')setImageReady(true);
    onReady(item.id);
  }, [item.id,item.kind,ownsImageBoundary, onReady, passive]);

  const reportVideoFirstFrame = useCallback(() => {
    if (passive || readyReportedRef.current || readyFrameRef.current !== null) {
      return;
    }
    readyFrameRef.current = window.requestAnimationFrame(() => {
      readyFrameRef.current = null;
      readyFrameSecondRef.current = window.requestAnimationFrame(() => {
        readyFrameSecondRef.current = null;
        reportReady();
      });
    });
  }, [passive, reportReady]);

  useEffect(
    () => () => {
      if (readyFrameRef.current !== null) {
        window.cancelAnimationFrame(readyFrameRef.current);
      }
      if (readyFrameSecondRef.current !== null) {
        window.cancelAnimationFrame(readyFrameSecondRef.current);
      }
    },
    []
  );

  const firstFrameCallback = useRef(reportVideoFirstFrame);
  firstFrameCallback.current = reportVideoFirstFrame;
  const sampleRef = monitor?.sample;
  const notifyProgress = monitor?.progress;
  const tryPlay = useCallback((video: HTMLVideoElement) => {
    const reject = (error: unknown) => {
      if (video !== videoRef.current || !video.isConnected || document.hidden ||
          externallyPausedRef.current || video.dataset.veyocastManualPause === "1" ||
          video.dataset.veyocastNativeResume === "1" || !video.autoplay ||
          error instanceof DOMException && error.name === "AbortError") return;
      if (video.error) return;
      reportFailureRef.current("VIDEO_PLAY_REJECTED");
    };
    try { void video.play()?.catch(reject); } catch (error) { reject(error); }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (item.kind !== "video" || !video || passive) return;
    const tracker = new VideoProgress(performance.now());
    progress.current = tracker;
    const main = Boolean(video.closest('[data-main-playback="true"]'));
    if (main && sampleRef) sampleRef.current = { element: video, progress: tracker };
    let callback: number | undefined;
    let stopped = false;
    const supported = typeof video.requestVideoFrameCallback === "function";
    const suspended = () => document.hidden || externallyPausedRef.current ||
      video.dataset.veyocastManualPause === "1" || video.dataset.veyocastNativeResume === "1" || !video.autoplay;
    const frame = (position: number) => {
      if (failureReportedRef.current || hasEndedRef.current || stopped) return;
      tracker.suspend(suspended(), performance.now());
      const previous = tracker.frames;
      tracker.frame(position, performance.now());
      if (tracker.frames === previous) return;
      if (!previous) firstFrameCallback.current();
      if (main && tracker.moving) notifyProgress?.();
    };
    function request() {
      callback = video!.requestVideoFrameCallback((_, metadata) => {
        if (stopped || hasEndedRef.current || failureReportedRef.current) return;
        frame(metadata.mediaTime);
        request();
      });
    }
    const resume = () => {
      tracker.suspend(suspended(), performance.now());
      if (!suspended() && video.paused && !video.ended && !hasEndedRef.current) tryPlay(video);
    };
    const rejected = () => { if (!suspended()) reportFailureRef.current("VIDEO_PLAY_REJECTED"); };
    const sample = () => {
      if (!supported && video.readyState >= 2 && video.videoWidth > 0 && !video.seeking && video.currentTime > 0) frame(video.currentTime);
    };
    if (supported) request();
    video.addEventListener("timeupdate", sample);
    video.addEventListener("veyocast:play-rejected", rejected);
    document.addEventListener("visibilitychange", resume);
    const interval = window.setInterval(() => {
      if (hasEndedRef.current || failureReportedRef.current) return;
      const now = performance.now();
      tracker.suspend(suspended(), now);
      sample();
      const atEnd = video.ended || (Number.isFinite(video.duration) && video.duration > 0 && video.currentTime >= video.duration - 0.02);
      const failure = tracker.failure(now, watchdogTimeoutMs, video.paused, atEnd);
      if (failure) reportFailureRef.current(failure);
    }, Math.min(1_000, Math.max(125, Math.floor(watchdogTimeoutMs / 2))));
    return () => {
      stopped = true;
      if (callback !== undefined) video.cancelVideoFrameCallback?.(callback);
      if (sampleRef?.current?.element === video) sampleRef.current = null;
      document.removeEventListener("visibilitychange", resume);
      video.removeEventListener("timeupdate", sample);
      video.removeEventListener("veyocast:play-rejected", rejected);
      window.clearInterval(interval);
    };
  }, [item.kind, passive, watchdogTimeoutMs, sampleRef, notifyProgress, sourceUrl, tryPlay]);

  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    return () => {
      queueMicrotask(() => {
        if (video.isConnected) return;
        safelyPauseVideo(video);
        video.removeAttribute("src");
        video.load();
      });
    };
  }, []);

  const completeVideoPlayback = useCallback(() => {
    if (passive || hasEndedRef.current || failureReportedRef.current) return;
    if (item.source.bytes && !progress.current.firstFrame) {
      reportFailureRef.current("VIDEO_FRAME_TIMEOUT");
      return;
    }
    hasEndedRef.current = true;
    hasStartedRef.current = true;
    safelyPauseVideo(videoRef.current);
    onPlaybackStateChange?.("ended");
    reportReady();
    onEnded(item.id);
  }, [item.id, item.source.bytes, onEnded, onPlaybackStateChange, passive, reportReady]);

  useEffect(() => {
    const video = videoRef.current;
    if (item.kind !== "video" || !video) return;
    safelySetVideoVolume(
      video,
      presentation.volumePercent / 100,
      item.muted
    );
    if (
      video.readyState >= 1 &&
      presentation.trimStartSeconds > 0
    ) {
      safelySeekVideo(video, presentation.trimStartSeconds);
    }
  }, [
    item.kind,
    item.muted,
    presentation.trimStartSeconds,
    presentation.volumePercent
  ]);

  useEffect(() => {
    if (item.kind !== "video") return;
    // Renewed access belongs to the next playback attempt. Changing src on a
    // healthy decoder restarts the current video even when its bytes are equal.
    if (hasStartedRef.current && !hasEndedRef.current) return;
    fallbackAttemptedRef.current = false;
    setSourceUrl(item.source.url);
  }, [item.id, item.kind, item.source.url]);

  useEffect(() => {
    const video = videoRef.current;
    if (item.kind !== "video" || !video) return;
    if (passive) { safelyPauseVideo(video); return; }
    progress.current.suspend(paused, performance.now());
    if (paused) safelyPauseVideo(video);
    else if (video.readyState >= 2 && !hasEndedRef.current && video.dataset.veyocastManualPause !== "1") tryPlay(video);
  }, [item.kind, passive, paused, tryPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (item.kind !== "video" || !video || passive) return;

    hasEndedRef.current = false;
    hasStartedRef.current = false;
    if (!sourceUrl) return;
    if (video.getAttribute("src") !== sourceUrl) video.src = sourceUrl;
    video.load();
    if (!externallyPausedRef.current) tryPlay(video);
  }, [item.kind, passive, sourceUrl, tryPlay]);

  if (item.kind === "video") {
    return (
      <video
        aria-label={presentation.accessibilityName}
        autoPlay={!passive}
        className={className}
        controls={false}
        controlsList="nodownload nofullscreen noplaybackrate"
        data-testid="player-video"
        disablePictureInPicture
        muted={item.muted}
        onEnded={completeVideoPlayback}
        onLoadedMetadata={(event) => {
          safelySetVideoVolume(
            event.currentTarget,
            presentation.volumePercent / 100,
            item.muted
          );
          if (presentation.trimStartSeconds > 0) {
            safelySeekVideo(
              event.currentTarget,
              presentation.trimStartSeconds
            );
          }
        }}
        onError={() => {
          const fallbackUrl = item.source.fallbackUrl;
          if (
            fallbackUrl &&
            fallbackUrl !== sourceUrl &&
            !fallbackAttemptedRef.current
          ) {
            fallbackAttemptedRef.current = true;
            setSourceUrl(fallbackUrl);
            return;
          }
          reportFailure("VIDEO_ERROR");
        }}
        onPause={() => {
          if (passive || hasEndedRef.current) return;
          if (!hasStartedRef.current) return;
          if (document.hidden || !videoRef.current?.autoplay || externallyPausedRef.current) progress.current.suspend(true, performance.now());
          onPlaybackStateChange?.("paused");
        }}
        onPlaying={() => {
          if (passive) return;
          hasStartedRef.current = true;
          progress.current.started = true;
          onPlaybackStateChange?.("playing");
          if (!item.source.bytes && item.source.posterUrl) reportVideoFirstFrame();
        }}
        onStalled={() => {
          if (passive) return;
          progress.current.buffering = true;
        }}
        onTimeUpdate={(event) => {
          if (passive) return;
          const currentTime = event.currentTarget.currentTime;
          if (
            presentation.trimEndSeconds !== null &&
            currentTime >= presentation.trimEndSeconds
          ) {
            completeVideoPlayback();
            return;
          }

        }}
        onWaiting={() => {
          if (passive) return;
          progress.current.buffering = true;
        }}
        playsInline
        poster={item.source.posterUrl}
        preload="auto"
        ref={videoRef}
        src={sourceUrl}
        style={mediaStyle}
        tabIndex={-1}
      />
    );
  }

  return (
    <img
      alt={presentation.accessibilityName}
      className={className}
      onError={() => reportFailure("IMAGE_ERROR")}
      onLoad={() => {
        reportReady();
      }}
      src={item.source.url}
      style={mediaStyle}
    />
  );
}

function safelyPauseVideo(video: HTMLVideoElement | null) {
  if (!video) return;
  try {
    video.pause();
  } catch {
    // Embedded mediastacks kunnen pause tijdens een native fout weigeren.
  }
}

function safelySeekVideo(video: HTMLVideoElement, timeSeconds: number) {
  try {
    video.currentTime = timeSeconds;
  } catch {
    // De watchdog houdt de release bestuurbaar wanneer seeking niet kan.
  }
}

function safelySetVideoVolume(
  video: HTMLVideoElement,
  volume: number,
  muted: boolean
) {
  if (muted) return;
  try {
    video.volume = Math.min(1, Math.max(0, volume));
  } catch {
    // Volume is op sommige webOS Signage-mediastacks read-only.
  }
}

function PairingPanel({ pairingCode, expiresAt, onRetry }: { pairingCode?: string; expiresAt?: string; onRetry: () => void }) {
  const [connectionLabel, setConnectionLabel] = useState("Internet controleren…");
  const [deviceLabel, setDeviceLabel] = useState("Web Player");
  useEffect(() => {
    const updateConnection = (online = readPlayerConnectivity()) => setConnectionLabel(online ? "Internet beschikbaar" : "VeyoCast niet bereikbaar");
    const updatePlayerConnection = (event: Event) => updateConnection((event as PlayerConnectivityEvent).detail.online);
    setDeviceLabel(detectDeviceLabel(navigator.userAgent));
    updateConnection();
    window.addEventListener(playerConnectivityEventName, updatePlayerConnection);
    return () => window.removeEventListener(playerConnectivityEventName, updatePlayerConnection);
  }, []);
  return <SyncPlayerStatus stage="pairing" landmark="VeyoCast player setup" pairingCode={pairingCode} expiresAt={expiresAt} screenName={deviceLabel} footer={connectionLabel} onRetry={onRetry} />;
}

function problemTitle(code?: string) {
  if (
    code === "PAIRING_API_UNAVAILABLE" ||
    code === "PAIRING_SERVICE_UNAVAILABLE"
  ) {
    return "Koppelservice tijdelijk niet beschikbaar";
  }
  if (code === "PLAYER_OFFLINE") {
    return "Televisie is offline";
  }
  if (
    code === "PLAYER_API_UNAVAILABLE" ||
    code === "INSTALLATION_API_UNAVAILABLE"
  ) {
    return "VeyoCast API tijdelijk niet bereikbaar";
  }
  if (code === "PAIRING_CODE_EXPIRED") {
    return "Koppelcode wordt vernieuwd";
  }
  if (
    code === "INVALID_DEVICE_TOKEN" ||
    code === "DEVICE_REVOKED" ||
    code === "BINDING_EXPIRED"
  ) {
    return "Player opnieuw koppelen";
  }
  return "Playback wacht";
}


function detectDeviceLabel(userAgent: string) {
  if (/Web0S|WebOS/i.test(userAgent)) return "LG webOS signage";
  if (/Tizen/i.test(userAgent)) return "Tizen signage";
  if (/Android/i.test(userAgent)) return "Android signage";
  return "Web Player";
}

function isPlaybackRuntime(runtime: RuntimeView): runtime is PlaybackRuntime {
  return [
    "PLAYING",
    "DOWNLOADING",
    "VERIFYING",
    "SWITCH_PENDING",
    "OFFLINE_PLAYING"
  ].includes(runtime.state);
}

function resolveInitialPlaybackIndex(release: HydratedPlayerRelease) {
  return Math.max(
    0,
    findFirstPlayableItemIndex(release.envelope.manifest.items)
  );
}

function isWaitingContentRuntime(
  runtime: RuntimeView
): runtime is WaitingContentRuntime {
  return runtime.state === "READY";
}

function isWaitingContentEnvelope(
  body: PlayerManifestEnvelope | PlayerManifestProblem | PlayerWaitingContentEnvelope
): body is PlayerWaitingContentEnvelope {
  return body.state === "READY" && !("manifest" in body) && "device" in body;
}

function withSyncDiagnostics(
  envelope: PlayerManifestEnvelope,
  syncStatus: PlayerManifestEnvelope["diagnostics"]["syncStatus"],
  nextSyncReason: string
): PlayerManifestEnvelope {
  return {
    ...envelope,
    diagnostics: {
      ...envelope.diagnostics,
      syncStatus,
      nextSyncReason
    }
  };
}

function readStoredDeviceToken() {
  try {
    return readAndMigrateStorageValue(
      window.localStorage,
      localStorageDeviceTokenKey,
      previousPlayerStorageKey("deviceToken")
    );
  } catch {
    return null;
  }
}

function writeStoredDeviceToken(deviceToken: string) {
  try {
    window.localStorage.setItem(localStorageDeviceTokenKey, deviceToken);
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function readStoredInstallationCredential() {
  try {
    const value = window.localStorage.getItem(
      localStorageInstallationCredentialKey
    );
    return isOpaqueCredential(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStoredInstallationCredential(credential: string) {
  try {
    window.localStorage.setItem(
      localStorageInstallationCredentialKey,
      credential
    );
  } catch {
    // A volatile credential still supports this page lifecycle.
  }
}

function clearStoredInstallationCredential() {
  try {
    window.localStorage.removeItem(localStorageInstallationCredentialKey);
  } catch {
    // The next registration can still rotate a volatile credential.
  }
}

function isOpaqueCredential(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[A-Za-z0-9_-]{20,200}$/.test(value)
  );
}

type PairingResponse = {
  deviceToken?: string;
  expiresAt?: string;
  error?: PlayerManifestProblem["error"];
  live?: boolean;
  pairingCode?: string;
  retryAfterSeconds?: number;
};

function readOrCreatePlayerInstanceId() {
  if (volatilePlayerInstanceId) return volatilePlayerInstanceId;
  try {
    const stored = window.localStorage.getItem(localStoragePlayerInstanceKey);
    if (stored && /^[a-f0-9-]{20,80}$/i.test(stored)) {
      volatilePlayerInstanceId = stored.toLowerCase();
      return volatilePlayerInstanceId;
    }
  } catch {
    // Continue with a volatile identifier in locked-down kiosk contexts.
  }

  const instanceId = createPlayerInstanceId();
  volatilePlayerInstanceId = instanceId;
  try {
    window.localStorage.setItem(localStoragePlayerInstanceKey, instanceId);
  } catch {
    // The volatile identifier still prevents repeated requests in this page session.
  }
  return instanceId;
}

function createPlayerInstanceId() {
  if (typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function createAutomationEventId() {
  if (typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) =>
    value.toString(16).padStart(2, "0")
  ).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20)
  ].join("-");
}

function readOrCreatePairingRequestNonce() {
  try {
    const stored = window.localStorage.getItem(
      localStoragePairingRequestNonceKey
    );
    if (stored && /^[a-f0-9-]{20,80}$/i.test(stored)) {
      return stored.toLowerCase();
    }
  } catch {
    // Continue with a volatile nonce for this request.
  }
  const requestNonce = createPlayerInstanceId();
  try {
    window.localStorage.setItem(
      localStoragePairingRequestNonceKey,
      requestNonce
    );
  } catch {
    // The request remains safe but cannot be coalesced across a reload.
  }
  return requestNonce;
}

function clearPairingRequestNonce() {
  try {
    window.localStorage.removeItem(localStoragePairingRequestNonceKey);
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function readPairingProvisionDelay() {
  try {
    const stored = Number(
      window.localStorage.getItem(localStoragePairingProvisionAfterKey)
    );
    return resolvePersistedPairingDelay(stored);
  } catch {
    return 0;
  }
}

function writePairingProvisionAfter(timestamp: number) {
  try {
    window.localStorage.setItem(
      localStoragePairingProvisionAfterKey,
      String(Math.ceil(timestamp))
    );
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function clearPairingProvisionAfter() {
  try {
    window.localStorage.removeItem(localStoragePairingProvisionAfterKey);
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function pairingRetryDelayMs(
  response: Response,
  body: PairingResponse,
  retryAttempt: number
) {
  if (response.status !== 429) {
    return transientPairingRetryDelayMs(retryAttempt);
  }
  const headerSeconds = Number(response.headers.get("Retry-After"));
  const bodySeconds = Number(body.retryAfterSeconds);
  const seconds = Number.isFinite(headerSeconds) && headerSeconds > 0
    ? headerSeconds
    : Number.isFinite(bodySeconds) && bodySeconds > 0
      ? bodySeconds
      : 600;
  return Math.min(600_000, Math.max(1_000, Math.ceil(seconds * 1_000)));
}

function transientPairingRetryDelayMs(retryAttempt: number) {
  return Math.min(60_000, 5_000 * 2 ** Math.min(4, retryAttempt));
}

function readStoredPairing() {
  try {
    const pairingCode = readAndMigrateStorageValue(
      window.localStorage,
      localStoragePairingCodeKey,
      previousPlayerStorageKey("pairingCode")
    );
    const expiresAt = readAndMigrateStorageValue(
      window.localStorage,
      localStoragePairingExpiryKey,
      previousPlayerStorageKey("pairingExpiresAt")
    );

    return pairingCode && expiresAt ? { expiresAt, pairingCode } : null;
  } catch {
    return null;
  }
}

function writeStoredPairing(pairing: PairingResponse) {
  if (!pairing.deviceToken || !pairing.expiresAt || !pairing.pairingCode) {
    return;
  }

  try {
    window.localStorage.setItem(localStorageDeviceTokenKey, pairing.deviceToken);
    window.localStorage.setItem(localStoragePairingCodeKey, pairing.pairingCode);
    window.localStorage.setItem(localStoragePairingExpiryKey, pairing.expiresAt);
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function clearStoredPairing() {
  try {
    removeCurrentAndPreviousStorageValues(
      window.localStorage,
      localStoragePairingCodeKey,
      previousPlayerStorageKey("pairingCode")
    );
    removeCurrentAndPreviousStorageValues(
      window.localStorage,
      localStoragePairingExpiryKey,
      previousPlayerStorageKey("pairingExpiresAt")
    );
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

function clearStoredPlayerIdentity() {
  try {
    removeCurrentAndPreviousStorageValues(
      window.localStorage,
      localStorageDeviceTokenKey,
      previousPlayerStorageKey("deviceToken")
    );
    clearStoredPairing();
    clearPairingRequestNonce();
  } catch {
    // Storage can be unavailable in locked-down kiosk contexts.
  }
}

async function fetchPlayerOriginWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number
) {
  if (typeof AbortController === "function") {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchPlayerOrigin(input, {
        ...init,
        signal: controller.signal
      });
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return await Promise.race([
    fetchPlayerOrigin(input, init),
    new Promise<Response>((_, reject) => {
      window.setTimeout(
        () => reject(new Error("PLAYER_REQUEST_TIMEOUT")),
        timeoutMs
      );
    })
  ]);
}

async function confirmPairingClaim(deviceToken: string) {
  try {
    const response = await fetchPlayerOrigin("/api/player/heartbeat", {
      body: JSON.stringify({
        activeReleaseId: null,
        desiredReleaseId: null,
        networkState: readPlayerConnectivity() ? "online" : "offline",
        runtimeState: "READY",
        syncPhase: null
      }),
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${deviceToken}`,
        "Content-Type": "application/json"
      },
      method: "POST"
    });
    return response.ok;
  } catch {
    return false;
  }
}

function readReloadTimestamps(now: number) {
  try {
    const parsed = JSON.parse(
      readAndMigrateStorageValue(
        window.localStorage,
        localStorageReloadTimestampsKey,
        previousPlayerStorageKey("reloadTimestamps")
      ) ?? "[]"
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (value): value is number =>
        Number.isFinite(value) &&
        value > now - playerReloadCooldownMs &&
        value <= now
    );
  } catch {
    return [];
  }
}

function writeReloadTimestamps(timestamps: number[]) {
  try {
    window.localStorage.setItem(
      localStorageReloadTimestampsKey,
      JSON.stringify(timestamps)
    );
  } catch {
    // Recovery still degrades safely when kiosk storage is unavailable.
  }
}

async function readStorageEstimate() {
  try {
    return navigator.storage?.estimate
      ? await navigator.storage.estimate()
      : { quota: undefined, usage: undefined };
  } catch {
    return { quota: undefined, usage: undefined };
  }
}
