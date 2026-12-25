import type { CheckReport } from "./types.js";

export function renderJson(report: CheckReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function renderText(report: CheckReport): string {
  const lines = [
    `Files scanned: ${report.filesScanned}`,
    `CTAs found: ${report.ctasFound}`,
    `Issues: ${report.issues.length}`,
  ];

  for (const issue of report.issues) {
    lines.push("");
    lines.push(`${issue.file}:${issue.line} ${issue.code}`);
    lines.push(`  ${issue.message}`);
    if (issue.suggestion) {
      lines.push(`  Suggestion: [${issue.suggestion.text}](${issue.suggestion.url})`);
    }
  }

  return `${lines.join("\n")}\n`;
}
