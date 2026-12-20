import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

test("the package exposes both Gruvbox themes under their automatic pair names", () => {
  const { themes } = read("package.json").pi;
  for (const appearance of ["light", "dark"]) {
    const name = `gruvbox-${appearance}`;
    const file = `./themes/${name}.json`;
    assert.ok(themes.includes(file), `missing ${file} in package.json`);
    const theme = read(file);
    assert.equal(theme.name, name);
    assert.equal(theme.appearance, appearance);
  }
});
