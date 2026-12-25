#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { checkOccurrences, ConfigError, loadConfig, renderJson, renderText, scanPath } from "./index.js";
import type { ReportFormat } from "./types.js";

type CliOptions = {
  input?: string;
  config?: string;
  format: ReportFormat;
  output?: string;
};

async function main(argv: string[]): Promise<number> {
  const options = parseArgs(argv);
  if (!options.input || !options.config) {
    process.stderr.write(usage());
    return 2;
  }

  try {
    const config = await loadConfig(options.config);
    const scanResult = await scanPath(options.input);
    const report = checkOccurrences(scanResult.filesScanned, scanResult.occurrences, scanResult.issues, config);
    const rendered = options.format === "json" ? renderJson(report) : renderText(report);

    if (options.output) {
      await writeFile(options.output, rendered, "utf8");
    } else {
      process.stdout.write(rendered);
    }

    return report.issues.length > 0 ? 1 : 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = error instanceof ConfigError ? "config_error" : "runtime_error";
    process.stderr.write(`${JSON.stringify({ error: code, message })}\n`);
    return 2;
  }
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { format: "text" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--config") {
      options.config = argv[++index];
    } else if (arg === "--format") {
      const format = argv[++index];
      if (format !== "json" && format !== "text") {
        throw new ConfigError("--format must be json or text.");
      }
      options.format = format;
    } else if (arg === "--output") {
      options.output = argv[++index];
    } else if (arg === "--help" || arg === "-h") {
      process.stdout.write(usage());
      process.exit(0);
    } else if (!options.input) {
      options.input = arg;
    } else {
      throw new ConfigError(`Unexpected argument: ${arg}`);
    }
  }
  return options;
}

function usage(): string {
  return [
    "Usage: docs-cta-check <path> --config <rules.json> [--format text|json] [--output report.json]",
    "",
    "Scans Markdown/MDX docs for approved CTA wording and destination links.",
    "",
  ].join("\n");
}

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
