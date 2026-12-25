import assert from "node:assert/strict";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { tmpdir } from "node:os";
import { checkOccurrences, scanPath, type CheckerConfig } from "../src/index.js";

const config: CheckerConfig = {
  rules: [
    {
      id: "start",
      text: "Start building",
      url: "/docs/get-started",
      deprecatedText: ["Get started"],
    },
  ],
};

test("approved CTA text and destination pass cleanly", async () => {
  const dir = await fixtureDir("valid");
  await writeFile(join(dir, "page.md"), "[Start building](/docs/get-started)\n", "utf8");

  const scan = await scanPath(dir);
  const report = checkOccurrences(scan.filesScanned, scan.occurrences, scan.issues, config);

  assert.equal(report.filesScanned, 1);
  assert.equal(report.ctasFound, 1);
  assert.deepEqual(report.issues, []);
});

test("deprecated wording returns replacement suggestion", async () => {
  const dir = await fixtureDir("deprecated");
  await writeFile(join(dir, "page.md"), "[Get started](/docs/get-started)\n", "utf8");

  const scan = await scanPath(dir);
  const report = checkOccurrences(scan.filesScanned, scan.occurrences, scan.issues, config);

  assert.equal(report.issues[0]?.code, "deprecated_wording");
  assert.equal(report.issues[0]?.suggestion?.text, "Start building");
});

test("approved wording with wrong destination is flagged", async () => {
  const dir = await fixtureDir("bad-url");
  await writeFile(join(dir, "page.mdx"), "[Start building](/docs/old-start)\n", "utf8");

  const scan = await scanPath(dir);
  const report = checkOccurrences(scan.filesScanned, scan.occurrences, scan.issues, config);

  assert.equal(report.issues[0]?.code, "invalid_destination");
});

test("malformed CTA blocks are reported", async () => {
  const dir = await fixtureDir("malformed");
  await writeFile(join(dir, "page.md"), "<!-- cta:start -->\nStart building\n<!-- cta:end -->\n", "utf8");

  const scan = await scanPath(dir);
  const report = checkOccurrences(scan.filesScanned, scan.occurrences, scan.issues, config);

  assert.equal(report.issues[0]?.code, "malformed_cta_block");
});

async function fixtureDir(name: string): Promise<string> {
  const dir = join(tmpdir(), `docs-cta-check-${process.pid}-${name}`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  return dir;
}
