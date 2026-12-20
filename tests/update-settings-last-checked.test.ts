/** Settings > General > Updates shows the last valid check time as a machine-readable time. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AppUpdateState } from "../src/shared/appUpdates.js";
import { UpdateSettings } from "../src/renderer/src/components/UpdateSettings.js";

const base: AppUpdateState = {
  revision: 1, status: "current", currentVersion: "0.1.30", availableVersion: null,
  releaseNotes: null, releaseDate: null, checkedAt: "2026-12-20T12:34:56.000Z", progress: null,
  message: null, canCheck: true, canDownload: false, canInstall: false, installMode: "in-app",
};

describe("last update check time", () => {
  it("shows the local date and time with an ISO time value, without triggering actions", () => {
    const onCheck = vi.fn(), onDownload = vi.fn(), onInstall = vi.fn();
    const html = renderToStaticMarkup(createElement(UpdateSettings, {
      state: base, busy: null, error: null, appVersion: "0.1.30", hasActiveWork: false,
      onCheck, onDownload, onInstall,
    }));
    expect(html).toContain('dateTime="2026-12-20T12:34:56.000Z"');
    expect(html).toContain(`Last checked <time dateTime="2026-12-20T12:34:56.000Z">${new Date(base.checkedAt!).toLocaleString()}</time>`);
    expect(onCheck).not.toHaveBeenCalled();
    expect(onDownload).not.toHaveBeenCalled();
    expect(onInstall).not.toHaveBeenCalled();
  });

  it.each([null, "not-a-date"])("omits the line when checkedAt is %s", (checkedAt) => {
    const html = renderToStaticMarkup(createElement(UpdateSettings, {
      state: { ...base, checkedAt }, busy: null, error: null, appVersion: "0.1.30", hasActiveWork: false,
      onCheck: () => {}, onDownload: () => {}, onInstall: () => {},
    }));
    expect(html).not.toContain("Last checked");
    expect(html).not.toContain("<time");
  });
});
