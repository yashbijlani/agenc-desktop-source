import { act, createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { buttonNamed, installMiniDom, MiniEvent } from "./helpers/mini-dom.js";
import { JobRating } from "../src/renderer/src/components/market/JobRating.js";

// The remaining-character count for the public review, mounted in a minimal DOM with a mocked handler: only typing, never a real submission.
const cleanup: Array<() => Promise<void>> = [];
afterEach(async () => { for (const close of cleanup.splice(0).reverse()) await close(); vi.unstubAllGlobals(); });

async function mount(onReview: (stars: number, text: string) => void) {
  const dom = installMiniDom();
  vi.stubGlobal("getComputedStyle", () => ({ width: "0px", height: "0px" }));
  const { createRoot } = await import("react-dom/client");
  const container = dom.document.createElement("div");
  dom.document.body.appendChild(container);
  const root = createRoot(container as unknown as Element);
  cleanup.push(async () => { await act(async () => root.unmount()); });
  await act(async () => root.render(createElement(JobRating, { onReview })));
  await act(async () => { buttonNamed(dom, "Leave a review")!.dispatchEvent(new MiniEvent("click")); });
  const box = () => container.querySelector("textarea")!;
  const type = async (value: string) => { await act(async () => { box().value = value; box().dispatchEvent(new MiniEvent("input")); }); };
  const countEl = () => container.querySelector('[id="job-review-remaining"]')!;
  const count = () => countEl().textContent;
  return { container, box, type, count, countEl };
}

it("shows 2000 remaining for empty text, associated with the textarea but not announced per keystroke", async () => {
  const onReview = vi.fn();
  const row = await mount(onReview);
  expect(row.count()).toBe("2000 characters remaining");
  expect(row.box().getAttribute("aria-describedby")).toBe("job-review-remaining");
  expect(row.countEl().getAttribute("aria-live")).toBe("off");
});

it("counts a pasted multiline review in full, newlines and whitespace included", async () => {
  const onReview = vi.fn();
  const row = await mount(onReview);
  const pasted = "  Clear and\n\nquick.  ";
  await row.type(pasted);
  expect(row.box().value).toBe(pasted);
  expect(row.count()).toBe(`${2000 - pasted.length} characters remaining`);
  expect(onReview).not.toHaveBeenCalled();
});

it("counts an emoji as the textarea's 2000-unit limit does", async () => {
  const row = await mount(vi.fn());
  await row.type("😀");
  expect("😀".length).toBe(2);
  expect(row.count()).toBe("1998 characters remaining");
});

it("reaches zero at the exact limit and counts back up when editing below it", async () => {
  const row = await mount(vi.fn());
  await row.type("a".repeat(2000));
  expect(row.count()).toBe("0 characters remaining");
  await row.type("a".repeat(1999));
  expect(row.count()).toBe("1 character remaining");
});
