import assert from "node:assert/strict";
import test from "node:test";
import { ConfigError, parseConfig } from "../src/index.js";

test("parses a valid CTA rules config", () => {
  const config = parseConfig({
    rules: [{ id: "start", text: "Start building", url: "/docs/get-started" }],
  });

  assert.equal(config.rules[0]?.id, "start");
});

test("rejects duplicate rule ids", () => {
  assert.throws(
    () =>
      parseConfig({
        rules: [
          { id: "start", text: "Start building", url: "/docs/get-started" },
          { id: "start", text: "Contact sales", url: "/contact" },
        ],
      }),
    ConfigError,
  );
});
