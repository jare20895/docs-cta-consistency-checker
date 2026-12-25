export type ReportFormat = "json" | "text";

export type CtaRule = {
  id: string;
  text: string;
  url: string;
  deprecatedText?: string[];
  allowedUrls?: string[];
};

export type CheckerConfig = {
  rules: CtaRule[];
  urlAllowlist?: string[];
};

export type CtaOccurrence = {
  file: string;
  line: number;
  text: string;
  url: string;
  source: "markdown-link" | "cta-block";
};

export type CtaIssue = {
  code:
    | "deprecated_wording"
    | "unapproved_wording"
    | "invalid_destination"
    | "malformed_cta_block";
  severity: "error";
  file: string;
  line: number;
  message: string;
  text?: string;
  url?: string;
  suggestion?: {
    text: string;
    url: string;
  };
};

export type CheckReport = {
  filesScanned: number;
  ctasFound: number;
  issues: CtaIssue[];
};
