import assert from "node:assert/strict";
import { test } from "node:test";
import { visibleWidth } from "@earendil-works/pi-tui";
import { fit } from "../src/status.ts";

test("an item goes only when the line is really too narrow, the least important first", () => {
  const left = [{ keep: 5, text: "model" }, { keep: 2, text: "level" }];
  const right = [{ keep: 4, text: "jobs" }, { keep: 3, text: "subagents" }, { keep: 1, text: "branch" }, { keep: 6, text: "12%" }];
  const shown = (width: number) => fit(left, right, " · ", width).split(/[\s·]+/).filter(Boolean).join(" "), seen: string[] = [];
  for (let width = 60; width >= 0; width--) {
    assert.equal(visibleWidth(fit(left, right, " · ", width)), width);
    if (shown(width) !== seen.at(-1)?.slice(3)) seen.push(`${String(width).padStart(2)} ${shown(width)}`);
  }
  assert.deepEqual(seen, [
    "60 model level jobs subagents branch 12%", "46 model level jobs subagents 12%", "37 model jobs subagents 12%",
    "29 model jobs 12%", "17 model 12%", "10 12%", " 2 ",
  ]);
});
