# docs-cta-consistency-checker

`docs-cta-consistency-checker` scans Markdown and MDX files for documentation calls to action, verifies approved wording, checks expected destinations, and reports suggested replacements for deprecated CTAs.

## Install

```bash
npm install
npm run build
```

## Usage

```bash
npm exec docs-cta-check -- examples/valid.md --config examples/cta-rules.json
npm exec docs-cta-check -- examples/deprecated.md --config examples/cta-rules.json --format json
```

The CLI exits with:

- `0` when all discovered CTAs pass
- `1` when CTA consistency issues are found
- `2` when config or runtime errors prevent a scan

## Rules

Rules are local JSON so content teams can review changes in pull requests.

```json
{
  "rules": [
    {
      "id": "start-building",
      "text": "Start building",
      "url": "/docs/get-started",
      "deprecatedText": ["Get started"],
      "allowedUrls": ["/docs/get-started?ref=docs"]
    }
  ],
  "urlAllowlist": ["https://example.com/docs/*"]
}
```

## CTA Discovery

The checker scans `.md` and `.mdx` files recursively. It checks:

- Markdown links whose text or URL matches configured CTA rules
- Explicit CTA blocks wrapped with `<!-- cta:start -->` and `<!-- cta:end -->`

CTA blocks must contain exactly one Markdown link.

## Output

Text output is intended for local runs. JSON output is intended for CI.

```bash
npm exec docs-cta-check -- examples/deprecated.md --config examples/cta-rules.json --format json
```

## Updating Approved CTAs

Update `examples/cta-rules.json` or your repo-specific rules file in a dedicated pull request. Prefer adding deprecated wording with a suggested replacement before removing old language so existing docs produce actionable reports.
