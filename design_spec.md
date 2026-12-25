# Design Spec: docs-cta-consistency-checker

## Goal
Create a checker that finds calls to action in docs, validates their wording against approved patterns, and verifies destination links.

## Primary User
A content operations owner responsible for keeping product docs aligned with current conversion language and destinations.

## V1 Scope
- Scan Markdown or MDX files for CTA blocks or links
- Match CTA text against an approved phrase list or regex rules
- Validate destination URLs against an allowlist or mapping table
- Flag deprecated wording and broken destination patterns
- Emit text and JSON reports

## Key Decisions
- Support repo-specific CTA conventions instead of assuming one markup pattern
- Keep external link health checks out of v1
- Prioritize deterministic pattern matching over fuzzy language detection

## Acceptance Criteria
- Approved CTAs pass cleanly
- Deprecated wording is flagged with suggested replacements
- Output is usable in pre-commit or CI
