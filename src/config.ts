import { readFile } from "node:fs/promises";
import type { CheckerConfig, CtaRule } from "./types.js";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export async function loadConfig(path: string): Promise<CheckerConfig> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Unable to read config: ${message}`);
  }

  return parseConfig(parsed);
}

export function parseConfig(value: unknown): CheckerConfig {
  if (!isRecord(value)) {
    throw new ConfigError("Config must be a JSON object.");
  }
  if (!Array.isArray(value.rules) || value.rules.length === 0) {
    throw new ConfigError("Config must include a non-empty rules array.");
  }

  const seen = new Set<string>();
  const rules = value.rules.map((rule, index) => parseRule(rule, index, seen));
  const urlAllowlist = parseOptionalStringArray(value.urlAllowlist, "urlAllowlist");
  return { rules, ...(urlAllowlist ? { urlAllowlist } : {}) };
}

function parseRule(value: unknown, index: number, seen: Set<string>): CtaRule {
  if (!isRecord(value)) {
    throw new ConfigError(`rules[${index}] must be an object.`);
  }

  const id = requiredString(value.id, `rules[${index}].id`);
  if (seen.has(id)) {
    throw new ConfigError(`Duplicate rule id: ${id}.`);
  }
  seen.add(id);

  return {
    id,
    text: requiredString(value.text, `rules[${index}].text`),
    url: requiredString(value.url, `rules[${index}].url`),
    deprecatedText: parseOptionalStringArray(value.deprecatedText, `rules[${index}].deprecatedText`),
    allowedUrls: parseOptionalStringArray(value.allowedUrls, `rules[${index}].allowedUrls`),
  };
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ConfigError(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function parseOptionalStringArray(value: unknown, field: string): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string" || entry.trim() === "")) {
    throw new ConfigError(`${field} must be an array of non-empty strings.`);
  }
  return value.map((entry) => entry.trim());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
