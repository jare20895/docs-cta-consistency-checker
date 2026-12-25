import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";
import { tmpdir } from "node:os";

const execFileAsync = promisify(execFile);

test("CLI emits JSON report and non-zero status for CTA issues", async () => {
  const dir = join(tmpdir(), `docs-cta-cli-${process.pid}`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const configPath = join(dir, "rules.json");
  const docPath = join(dir, "page.md");
  await writeFile(
    configPath,
    JSON.stringify({ rules: [{ id: "start", text: "Start building", url: "/docs/get-started" }] }),
    "utf8",
  );
  await writeFile(docPath, "[Start building](/wrong)\n", "utf8");

  await assert.rejects(
    execFileAsync("node", ["dist/src/cli.js", docPath, "--config", configPath, "--format", "json"], {
      cwd: process.cwd(),
    }),
    (error: unknown) => {
      const failed = error as { stdout?: string; code?: number };
      assert.equal(failed.code, 1);
      const report = JSON.parse(failed.stdout ?? "{}") as { issues: Array<{ code: string }> };
      assert.equal(report.issues[0]?.code, "invalid_destination");
      return true;
    },
  );
});
