# License Policy

## Project code

Nixifer is licensed under the **Apache License, Version 2.0** — see the
[`LICENSE`](LICENSE) file at the repository root.

## Third-party code policy

| License | Status | Conditions |
| --- | --- | --- |
| MIT, ISC, BSD-2/3-Clause, Apache-2.0, 0BSD, Unlicense | Allowed | Retain license text and copyright attribution (LICENSE notices, package metadata); never strip attribution |
| PolyForm-Noncommercial (any variant) | **Forbidden** | Explicitly banned by project constraints; do not vendor, copy, or adapt such code |
| GPL / AGPL / LGPL or other strong copyleft | Requires human approval | Must be approved in an ADR before any code is introduced |
| Unknown / no license | Forbidden | Treat as all-rights-reserved |

## Attribution requirements

- MIT-licensed reference projects (for example `discount-hunter`, used as a
  request-shape reference for Digikala Jet) may inform implementations only if
  their copyright and license notices are preserved wherever their code or
  substantial adaptations of it are committed.
- Recorded API fixtures must be sanitized (no tokens, sessions, or personal
  data) and are used solely for interoperability testing within this
  project's compliance rules.
