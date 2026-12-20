/** A job inbox reminder keeps its localized deadline and adds the exact due time in ISO UTC. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import type { JobAction } from "../src/vendor/agenc-wallet/business.js";
import { JobInbox } from "../src/renderer/src/components/market/JobInbox.js";

const dueAt = Date.parse("2026-12-23T17:36:18.000Z");
const row = (patch: Partial<JobAction>): JobAction => ({
  id: "inbox_1", agentId: "agent_1", jobId: "job_1", role: "buying", event: "review",
  title: "Logo ideas", dueAt, stage: "soon", ...patch,
});
const html = (action: JobAction): string => renderToStaticMarkup(createElement(JobInbox, {
  actions: [action], open: () => {}, refresh: () => {},
}));
const originalTz = process.env.TZ;
afterEach(() => { if (originalTz === undefined) delete process.env.TZ; else process.env.TZ = originalTz; });

describe("exact UTC due time in a job inbox reminder", () => {
  it("keeps the localized deadline and urgency label and adds an ISO UTC time element", () => {
    const rendered = html(row({}));
    expect(rendered).toContain(new Date(dueAt).toLocaleString());
    expect(rendered).toContain("Due within an hour");
    expect(rendered).toContain('<time dateTime="2026-12-23T17:36:18.000Z" tabindex="0" title="Exact due time 2026-12-23T17:36:18.000Z UTC" aria-label="Exact due time 2026-12-23T17:36:18.000Z UTC">2026-12-23T17:36:18.000Z UTC</time>');
  });

  it("changes the localized deadline between time zones while the ISO UTC value stays exact", () => {
    process.env.TZ = "America/New_York";
    const newYork = html(row({}));
    const newYorkLocal = new Date(dueAt).toLocaleString();
    process.env.TZ = "Asia/Tokyo";
    const tokyo = html(row({}));
    const tokyoLocal = new Date(dueAt).toLocaleString();
    expect(newYorkLocal).not.toBe(tokyoLocal);
    expect(newYork).toContain(newYorkLocal);
    expect(tokyo).toContain(tokyoLocal);
    expect(newYork).not.toBe(tokyo);
    for (const rendered of [newYork, tokyo]) {
      expect(rendered).toContain('dateTime="2026-12-23T17:36:18.000Z"');
    }
  });

  it.each([
    ["an absent time", row({ dueAt: null })],
    ["an invalid time", row({ dueAt: Number.NaN })],
  ])("omits the exact-time detail for %s", (_label, action) => {
    const rendered = html(action);
    expect(rendered).not.toContain("<time");
    expect(rendered).not.toContain("Invalid Date");
    expect(rendered).toContain("Review delivery");
    expect(rendered).toContain("Due within an hour");
  });
});
