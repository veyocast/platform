import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { PlayerManifestEnvelope } from "../../apps/player/app/_lib/player-manifest";

const local = `http://127.0.0.1:${process.env.PLAYER_PORT ?? 3106}`;
const hosted = process.env.VEYOCAST_TEST_STAGING_PLAYER === "1";
const origin = hosted ? "https://staging-player.veyocast.nl" : local;

// Only the application shell comes from staging. Test device requests never leave the browser.
test.beforeEach(async ({ page }) => {
  if (!hosted) return;
  await page.route("**/api/**", route => route.abort());
});
type Report = {
  currentItemId: string;
  activeReleaseId: string;
  runtimeState: string;
  lastPlaybackError?: { action: string; recoveredAt?: string };
  publicationTrace?: { assetsReadyAt: string; firstFrameAt: string; boundaryAt: string };
};

for (const scenario of ["late", "early", "bad-first"]) {
  const readyFirst = scenario === "early";
  const badFirst = scenario === "bad-first";
  test(badFirst ? "T03 failed first item of new publication never proves a visible frame" : readyFirst ? "T02 ready publication survives late video events" : "T01 fault in reload cooldown before verified publication", async ({ page }, info) => {
    test.setTimeout(75_000);
    const bytes = await readFile("apps/player/public/lg-probe/h264-baseline-aac.mp4");
    const baseline = await (await page.request.get(local + "/api/player/manifest?deviceToken=demo-online")).json() as PlayerManifestEnvelope;
    const reports: Report[] = [];
    let version = 1;
    await page.addInitScript(() => {
      localStorage.setItem("veyocast.player.deviceToken", "d".repeat(48));
      localStorage.setItem("veyocast.player.installationCredential", "i".repeat(48));
      localStorage.setItem("veyocast.player.reloadTimestamps", JSON.stringify([Date.now()-4000, Date.now()-2000]));
    });
    await page.route("**/api/player/installation", route => route.fulfill({ json: { ok: true, bound: true, installationCredential: "i".repeat(48) } }));
    await page.route("**/api/player/realtime", route => route.fulfill({ status: 204 }));
    await page.route("**/api/player/commands", route => route.fulfill({ json: { ok: true, commands: [] } }));
    await page.route("**/api/player/heartbeat", route => {
      reports.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    await page.route("**/sample*.mp4", route => route.fulfill({ body: bytes, contentType: "video/mp4" }));
    await page.route("**/api/player/manifest*", route => {
      const releaseId = "release-" + version;
      return route.fulfill({ json: { ...baseline,
        device: { ...baseline.device, desiredReleaseId: releaseId },
        target: { revision: String(version), configRevision: String(version), publicationId: baseline.manifest.playlistId,
          assignmentSource: "default", committedAt: new Date().toISOString() },
        manifest: { ...baseline.manifest, version, releaseId, manifestHash: String(version).repeat(64),
          items: (version === 1 ? ["broken"] : badFirst ? ["damaged", "next", "other"] : ["next", "other"]).map(id => ({
            id, title: id, accessibilityName: id, kind: "video", muted: true, durationSeconds: 10, fitMode: "cover",
            source: { bytes: bytes.length, checksumSha256: createHash("sha256").update(bytes).digest("hex"),
              mimeType: "video/mp4", url: origin + "/sample-" + id + ".mp4" }
          })) } } });
    });
    await page.goto(origin + "/?syncMs=1000");
    await expect.poll(() => reports.some(report => report.activeReleaseId === "release-1"), { timeout: 12_000 }).toBe(true);
    const first = page.getByLabel("broken", { exact: true }).last();
    await first.evaluate((video: HTMLVideoElement) => { video.playbackRate = 0.1; });
    async function publish() {
      version = 2;
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
    }
    const waiting = () => reports.some(report => report.runtimeState === "SWITCH_PENDING");
    if (readyFirst) {
      await publish();
      await expect.poll(waiting).toBe(true);
    }
    const failureAt = Date.now();
    await first.evaluate((video: HTMLVideoElement, lateEvents) => {
      function fail(element: HTMLVideoElement) {
        element.pause();
        element.dispatchEvent(new Event("error"));
      }
      document.addEventListener("loadstart", event => {
        if (event.target instanceof HTMLVideoElement && ["broken", "damaged"].includes(event.target.getAttribute("aria-label") ?? "")) fail(event.target);
      }, true);
      fail(video);
      if (lateEvents) setTimeout(() => {
        video.dispatchEvent(new Event("ended"));
        video.dispatchEvent(new Event("error"));
      }, 500);
    }, readyFirst);
    if (!readyFirst) {
      await expect.poll(() => reports.some(report => report.lastPlaybackError?.action === "REPORT_ERROR_AND_COOLDOWN"), { timeout: 12_000 }).toBe(true);
      await publish();
    }
    const visible = () => reports.find(report => report.activeReleaseId === "release-2" && report.publicationTrace?.firstFrameAt);
    try {
      await expect.poll(visible, { timeout: 30_000 }).toBeTruthy();
    } finally {
      await info.attach("heartbeat-sequence", { body: JSON.stringify(reports), contentType: "application/json" });
    }
    expect(visible()!.currentItemId).toBe("next");
    const trace = visible()!.publicationTrace!;
    expect(trace.boundaryAt).toBeTruthy();
    const elapsed = Date.parse(trace.firstFrameAt) - Math.max(failureAt, Date.parse(trace.assetsReadyAt));
    expect(elapsed).toBeGreaterThanOrEqual(0);
    expect(elapsed).toBeLessThanOrEqual(30_000);
    await info.attach("first-frame-ms", { body: String(elapsed) });
    if (badFirst) return;
    await expect.poll(() => reports.slice(reports.indexOf(visible()!)).map(report => report.currentItemId)
      .filter((id, index, list) => id !== list[index - 1]).slice(0, 5), { timeout: 25_000 })
      .toEqual(["next", "other", "next", "other", "next"]);
  });
}

test("T08 reload once after reconnect, ignore expired and duplicate delivery, prove fresh playback", async ({ page }) => {
  const baseline = await (await page.request.get(local + "/api/player/manifest?deviceToken=demo-online")).json() as PlayerManifestEnvelope;
  const bytes = await readFile("apps/player/public/lg-probe/h264-baseline-aac.mp4");
  const id = "13333333-3333-4333-8333-333333333333";
  let connected = false;
  let checks = 0;
  const phases: string[] = [];
  const evidence: { reloadId?: string; state?: string; frames?: number }[] = [];
  await page.addInitScript(() => {
    sessionStorage.setItem("documentLoads", String(Number(sessionStorage.getItem("documentLoads") ?? "0") + 1));
    if (!sessionStorage.getItem("setup")) {
      localStorage.setItem("veyocast.player.deviceToken", "d".repeat(48));
      localStorage.setItem("veyocast.player.installationCredential", "i".repeat(48));
      localStorage.setItem("veyocast.player.reloadTimestamps", JSON.stringify([Date.now()-4000, Date.now()-2000]));
      sessionStorage.setItem("setup", "1");
    }
  });
  await page.route("**/api/player/installation", route => route.fulfill({ json: { ok: true, bound: true, installationCredential: "i".repeat(48) } }));
  await page.route("**/api/player/realtime", route => route.fulfill({ status: 204 }));
  await page.route("**/api/player/commands", route => {
    if (!connected) return route.abort("internetdisconnected");
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      phases.push(body.phase + ":" + body.commandId);
      if (body.phase === "completed") {
        if (phases.length === 2) return route.abort("connectionreset");
        return route.fulfill({ json: { ok: true, commandType: "RELOAD_PLAYER", alreadyCompleted: true } });
      }
      return route.fulfill({ json: { ok: true, commandType: "RELOAD_PLAYER" } });
    }
    checks++;
    const command = { commandType: "RELOAD_PLAYER", payload: {}, id, nonce: id,
      createdAt: new Date(Date.now() - 3000).toISOString(), expiresAt: new Date(Date.now() + 60000).toISOString() };
    return route.fulfill({ json: { ok: true, serverTime: new Date().toISOString(), commands: [
      { ...command, nonce: "expired", id: "expired", expiresAt: new Date(Date.now() - 1000).toISOString() }, command, command
    ] } });
  });
  await page.route("**/api/player/heartbeat", route => {
    evidence.push(route.request().postDataJSON().playbackProgress ?? {});
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/reload.mp4", route => route.fulfill({ body: bytes, contentType: "video/mp4" }));
  await page.route("**/api/player/manifest*", route => route.fulfill({ json: {
    ...baseline, manifest: { ...baseline.manifest, items: [{ ...baseline.manifest.items[1], id: "reload", source: {
      bytes: bytes.length, checksumSha256: createHash("sha256").update(bytes).digest("hex"),
      mimeType: "video/mp4", url: origin + "/reload.mp4" } }] }
  } }));
  await page.goto(origin);
  await expect(page.getByTestId("player-video").last()).toBeVisible({ timeout: 10000 });
  connected = true;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => evidence.some(report => report.reloadId === id && report.state === "moving" && Number(report.frames) > 1),
    { timeout: 18000 }).toBe(true);
  await expect.poll(() => checks).toBeGreaterThanOrEqual(2);
  expect(phases).toEqual(["acknowledged:" + id, "completed:" + id, "completed:" + id]);
  expect(await page.evaluate(() => sessionStorage.getItem("documentLoads"))).toBe("2");
});

test("T10 three MP4s finish two loops without accumulating video layers", async ({ page }) => {
  test.setTimeout(60_000);
  const baseline = await (await page.request.get(local + "/api/player/manifest?deviceToken=demo-online")).json() as PlayerManifestEnvelope;
  const items = [];
  for (const [index, name] of ["h264-baseline-aac", "h264-main-portrait", "h264-baseline-aac"].entries()) {
    const bytes = await readFile("apps/player/public/lg-probe/" + name + ".mp4");
    const path = "/sequence-" + index + ".mp4";
    await page.route("**" + path, route => route.fulfill({ body: bytes, contentType: "video/mp4" }));
    items.push({ ...baseline.manifest.items[1], id: String(index), accessibilityName: "movie-" + index, source: {
      bytes: bytes.length, checksumSha256: createHash("sha256").update(bytes).digest("hex"), mimeType: "video/mp4", url: origin + path
    } });
  }
  await page.addInitScript(() => {
    document.addEventListener("ended", event => {
      if (!(event.target instanceof HTMLVideoElement)) return;
      document.body.dataset.ended = (document.body.dataset.ended ?? "") + event.target.getAttribute("aria-label") + ",";
    }, true);
    new MutationObserver(() => {
      if (document.querySelectorAll("video").length > 2) document.documentElement.dataset.excess = "true";
    }).observe(document, { childList: true, subtree: true });
  });
  await page.route("**/api/player/manifest*", route => route.fulfill({ json: { ...baseline, manifest: { ...baseline.manifest, items } } }));
  await page.goto(origin + "/?deviceToken=demo-online");
  await expect(page.locator("body")).toHaveAttribute("data-ended", /^movie-0,movie-1,movie-2,movie-0,movie-1,movie-2,/, { timeout: 45000 });
  await expect(page.locator("html")).not.toHaveAttribute("data-excess", "true");
});

for (const allFail of [true, false]) {
  test(allFail ? "T03 all videos fail, neutral view waits and retries autonomously"
    : "T05 a refused foreground resume is reported, then recovers", async ({ page }) => {
    const baseline = await (await page.request.get(local + "/api/player/manifest?deviceToken=demo-online")).json() as PlayerManifestEnvelope;
    const bytes = await readFile("apps/player/public/lg-probe/h264-baseline-aac.mp4");
    const reports: { lastPlaybackError?: { code: string; recoveredAt?: string }; playbackProgress?: { state: string } }[] = [];
    await page.clock.install();
    await page.addInitScript(() => {
      localStorage.setItem("veyocast.player.deviceToken", "d".repeat(48));
    });
    await page.route("**/api/player/heartbeat", route => {
      reports.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    await page.route("**/api/player/realtime", route => route.fulfill({ status: 204 }));
    await page.route("**/fault*.mp4", route => route.fulfill({ body: bytes, contentType: "video/mp4" }));
    const items = ["fault-a", "fault-b"].map(id => ({
      ...baseline.manifest.items[1], id, accessibilityName: id,
      source: { bytes: bytes.length, checksumSha256: createHash("sha256").update(bytes).digest("hex"),
        mimeType: "video/mp4", url: origin + "/" + id + ".mp4" }
    }));
    await page.route("**/api/player/manifest*", route => route.fulfill({ json: {
      ...baseline, manifest: { ...baseline.manifest, items }
    } }));
    await page.goto(origin);
    await expect.poll(() => reports.some(report => report.playbackProgress?.state === "moving"), { timeout: 12_000 }).toBe(true);
    await page.getByTestId("player-video").last().evaluate((element: HTMLVideoElement, all) => {
      element.pause();
      if (all) {
        const fail = (event: Event) => {
          if (event.target instanceof HTMLVideoElement) event.target.dispatchEvent(new Event("error"));
        };
        document.addEventListener("loadstart", fail, true);
        window.addEventListener("test:repair", () => document.removeEventListener("loadstart", fail, true));
        element.dispatchEvent(new Event("error"));
      } else {
        element.play = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
        document.dispatchEvent(new Event("visibilitychange"));
      }
    }, allFail);
    if (allFail) {
      await expect(page.getByTestId("player-video")).toHaveCount(0);
      await page.clock.fastForward(30_000);
      await expect(page.getByTestId("player-video")).toHaveCount(0);
      await page.evaluate(() => window.dispatchEvent(new Event("test:repair")));
      await page.clock.fastForward(31_000);
    } else await expect.poll(() => reports.some(report => report.lastPlaybackError?.code === "VIDEO_PLAY_REJECTED")).toBe(true);
    await expect.poll(() => reports.some(report => report.lastPlaybackError?.recoveredAt && report.playbackProgress?.state === "moving")).toBe(true);
  });
}

test("web player refreshes the manifest unconditionally after five minutes", async ({ page }) => {
  const baseline = await (await page.request.get(local + "/api/player/manifest?deviceToken=demo-online")).json() as PlayerManifestEnvelope;
  const requests: (string | undefined)[] = [];
  await page.clock.install();
  await page.route("**/api/player/manifest*", route => {
    requests.push(route.request().headers()["if-none-match"]);
    return route.fulfill({ headers: { etag: '"unchanged"' }, json: {
      ...baseline, manifest: { ...baseline.manifest, items: [{ ...baseline.manifest.items[0], durationSeconds: 600 }] }
    } });
  });
  await page.goto(origin + "/?deviceToken=demo-online");
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  await page.clock.fastForward(30_000);
  await expect.poll(() => requests.includes('"unchanged"')).toBe(true);
  await page.clock.fastForward(271_000);
  await expect.poll(() => requests.filter(value => !value).length).toBeGreaterThanOrEqual(2);
});
