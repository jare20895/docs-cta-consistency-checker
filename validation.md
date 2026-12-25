# Validation

Date: 2026-05-25

## Commands

```bash
npm install
npm test
node dist/src/cli.js examples/valid.md --config examples/cta-rules.json
node dist/src/cli.js examples/deprecated.md --config examples/cta-rules.json --format json
node dist/src/cli.js examples/malformed.mdx --config examples/cta-rules.json
git tag --list v0.1.0
```

## Evidence

- `npm install`: added 3 packages, audited 4 packages, 0 vulnerabilities.
- `npm test`: TypeScript build succeeded and Node test runner reported 7 passing tests.
- Valid fixture output: `Files scanned: 1`, `CTAs found: 2`, `Issues: 0`.
- Deprecated fixture output: JSON report contained two `deprecated_wording` issues with suggested replacements for `Start building` and `Contact sales`; command exited `1`.
- Malformed fixture output: text report contained one `malformed_cta_block` issue; command exited `1`.
- `git tag --list v0.1.0`: no local release tag exists, so release tagging is deferred in `backlog.md`.
