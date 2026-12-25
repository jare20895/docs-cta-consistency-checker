import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import type { CtaIssue, CtaOccurrence } from "./types.js";

const MARKDOWN_EXTENSIONS = new Set([".md", ".mdx"]);
const LINK_PATTERN = /(?<!!)\[([^\]\n]+)]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const CTA_BLOCK_PATTERN = /<!--\s*cta:start\s*-->([\s\S]*?)<!--\s*cta:end\s*-->/gi;

export type ScanResult = {
  filesScanned: number;
  occurrences: CtaOccurrence[];
  issues: CtaIssue[];
};

export async function scanPath(inputPath: string): Promise<ScanResult> {
  const files = await collectMarkdownFiles(inputPath);
  const occurrences: CtaOccurrence[] = [];
  const issues: CtaIssue[] = [];

  for (const file of files) {
    const content = await readFile(file, "utf8");
    const displayPath = relative(process.cwd(), file) || file;
    const ctaBlockRanges = scanCtaBlocks(content, displayPath, occurrences, issues);
    scanMarkdownLinks(content, displayPath, occurrences, ctaBlockRanges);
  }

  return { filesScanned: files.length, occurrences, issues };
}

async function collectMarkdownFiles(inputPath: string): Promise<string[]> {
  const info = await stat(inputPath);
  if (info.isFile()) {
    return MARKDOWN_EXTENSIONS.has(extname(inputPath)) ? [inputPath] : [];
  }

  const files: string[] = [];
  const entries = await readdir(inputPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) {
      continue;
    }
    const childPath = join(inputPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectMarkdownFiles(childPath)));
    } else if (entry.isFile() && MARKDOWN_EXTENSIONS.has(extname(entry.name))) {
      files.push(childPath);
    }
  }
  return files.sort((left, right) => left.localeCompare(right));
}

function scanCtaBlocks(
  content: string,
  file: string,
  occurrences: CtaOccurrence[],
  issues: CtaIssue[],
): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const match of content.matchAll(CTA_BLOCK_PATTERN)) {
    const block = match[1] ?? "";
    const start = match.index ?? 0;
    ranges.push([start, start + match[0].length]);
    const links = [...block.matchAll(LINK_PATTERN)];
    if (links.length !== 1) {
      issues.push({
        code: "malformed_cta_block",
        severity: "error",
        file,
        line: lineForOffset(content, start),
        message: "CTA block must contain exactly one Markdown link.",
      });
      continue;
    }
    const link = links[0];
    occurrences.push({
      file,
      line: lineForOffset(content, start + (link.index ?? 0)),
      text: normalizeText(link[1] ?? ""),
      url: link[2] ?? "",
      source: "cta-block",
    });
  }
  return ranges;
}

function scanMarkdownLinks(
  content: string,
  file: string,
  occurrences: CtaOccurrence[],
  ignoredRanges: Array<[number, number]>,
): void {
  for (const match of content.matchAll(LINK_PATTERN)) {
    const offset = match.index ?? 0;
    if (ignoredRanges.some(([start, end]) => offset >= start && offset < end)) {
      continue;
    }
    occurrences.push({
      file,
      line: lineForOffset(content, offset),
      text: normalizeText(match[1] ?? ""),
      url: match[2] ?? "",
      source: "markdown-link",
    });
  }
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function lineForOffset(content: string, offset: number): number {
  return content.slice(0, offset).split("\n").length;
}
