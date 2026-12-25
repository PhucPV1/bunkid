import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  NOT_READY_TEXT,
  pushSupport,
  subscriptionBody,
  urlBase64ToUint8Array,
} from "./support";

const full = {
  standalone: true,
  isIOS: true,
  hasServiceWorker: true,
  hasPushManager: true,
  hasNotification: true,
};

describe("push support", () => {
  it("asks iPhone users to install the app first", () => {
    expect(
      pushSupport({ ...full, standalone: false, hasPushManager: false }),
    ).toBe("needs-install");
    expect(pushSupport(full)).toBe("ok");
  });

  it("reports browsers without the push APIs", () => {
    expect(pushSupport({ ...full, isIOS: false, hasPushManager: false })).toBe(
      "unsupported",
    );
    expect(pushSupport({ ...full, isIOS: false, standalone: false })).toBe(
      "ok",
    );
  });

  it("urlBase64ToUint8Array decodes URL-safe base64 without padding", () => {
    expect([...urlBase64ToUint8Array("AQID-_8")]).toEqual([1, 2, 3, 251, 255]);
  });

  it("subscriptionBody keeps only the endpoint and both keys", () => {
    expect(
      subscriptionBody({
        endpoint: "https://web.push.apple.com/x",
        keys: { p256dh: "p", auth: "a" },
      }),
    ).toEqual({
      endpoint: "https://web.push.apple.com/x",
      keys: { p256dh: "p", auth: "a" },
    });
    expect(
      subscriptionBody({ endpoint: "https://x", keys: { p256dh: "p" } }),
    ).toBeNull();
  });
});

// Spec 2026-12-24 (lần 2) R45: what the settings page shows when the app
// cannot take notifications yet, in words a parent knows.
describe("NOT_READY_TEXT", () => {
  it("does not name the service worker", () => {
    expect(NOT_READY_TEXT).toBe(
      "App chưa sẵn sàng nhận thông báo. Mở lại app.",
    );
  });

  // browser.ts runs in a browser only, so its source is read: the error it
  // throws while the service worker is not ready carries this sentence.
  it("is the sentence the browser code throws", () => {
    const source = readFileSync("lib/push/browser.ts", "utf8");
    expect(source).toContain("new Error(NOT_READY_TEXT)");
    expect(source).not.toContain("Service worker chưa sẵn sàng");
  });
});
