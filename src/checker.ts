import type { CheckerConfig, CheckReport, CtaIssue, CtaOccurrence, CtaRule } from "./types.js";

export function checkOccurrences(
  filesScanned: number,
  occurrences: CtaOccurrence[],
  scanIssues: CtaIssue[],
  config: CheckerConfig,
): CheckReport {
  const ctaOccurrences = occurrences.filter((occurrence) => isLikelyCta(occurrence, config));
  const issues = [...scanIssues];

  for (const occurrence of ctaOccurrences) {
    const approvedRule = config.rules.find((rule) => equalText(rule.text, occurrence.text));
    if (approvedRule) {
      if (!urlAllowed(occurrence.url, approvedRule, config.urlAllowlist)) {
        issues.push(destinationIssue(occurrence, approvedRule));
      }
      continue;
    }

    const deprecatedRule = config.rules.find((rule) =>
      (rule.deprecatedText ?? []).some((deprecated) => equalText(deprecated, occurrence.text)),
    );
    if (deprecatedRule) {
      issues.push({
        code: "deprecated_wording",
        severity: "error",
        file: occurrence.file,
        line: occurrence.line,
        text: occurrence.text,
        url: occurrence.url,
        message: `Deprecated CTA wording "${occurrence.text}" should be "${deprecatedRule.text}".`,
        suggestion: { text: deprecatedRule.text, url: deprecatedRule.url },
      });
      continue;
    }

    const destinationRule = config.rules.find((rule) => urlAllowed(occurrence.url, rule, config.urlAllowlist));
    if (destinationRule) {
      issues.push({
        code: "unapproved_wording",
        severity: "error",
        file: occurrence.file,
        line: occurrence.line,
        text: occurrence.text,
        url: occurrence.url,
        message: `CTA destination matches rule "${destinationRule.id}" but wording is not approved.`,
        suggestion: { text: destinationRule.text, url: destinationRule.url },
      });
    }
  }

  return { filesScanned, ctasFound: ctaOccurrences.length, issues };
}

function isLikelyCta(occurrence: CtaOccurrence, config: CheckerConfig): boolean {
  if (occurrence.source === "cta-block") {
    return true;
  }
  return config.rules.some((rule) => {
    const deprecated = rule.deprecatedText ?? [];
    return (
      equalText(rule.text, occurrence.text) ||
      deprecated.some((text) => equalText(text, occurrence.text)) ||
      urlAllowed(occurrence.url, rule, config.urlAllowlist)
    );
  });
}

function destinationIssue(occurrence: CtaOccurrence, rule: CtaRule): CtaIssue {
  return {
    code: "invalid_destination",
    severity: "error",
    file: occurrence.file,
    line: occurrence.line,
    text: occurrence.text,
    url: occurrence.url,
    message: `CTA "${occurrence.text}" points to "${occurrence.url}" but expected "${rule.url}".`,
    suggestion: { text: rule.text, url: rule.url },
  };
}

function equalText(left: string, right: string): boolean {
  return left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();
}

function urlAllowed(url: string, rule: CtaRule, globalAllowlist: string[] = []): boolean {
  const patterns = [rule.url, ...(rule.allowedUrls ?? []), ...globalAllowlist];
  return patterns.some((pattern) => matchUrlPattern(url, pattern));
}

function matchUrlPattern(url: string, pattern: string): boolean {
  if (pattern.endsWith("*")) {
    return url.startsWith(pattern.slice(0, -1));
  }
  return url === pattern;
}
