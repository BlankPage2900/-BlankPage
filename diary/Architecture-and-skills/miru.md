> Historical snapshot of `miru/README.md` · Record date Unknown

# Miru skill discovery

**V1 planning constraint.** The existing assessment reads `BlankPage-Web/frontend/package.json`. Do not assume Miru has permission to run this probe under the [planned frontend boundary](../Architecture-and-skills/AGENT-GOVERNANCE.md#transition-from-the-current-discovery-tool). Implementation awaits separate Owner approval.

Run from the repository root with Node 24.2+ and no package installation.

    node miru/discover.mjs
    node miru/discover.test.mjs

The first command emits a JSON report. Catalog failures set exit code 1. A successful scan can still recommend holding every candidate. The second command runs offline. A future Miru job can import assess and discover and call await discover(await assess()). No background job or production endpoint is enabled.

## Scope

The needs list in discover.mjs models four requirements from the BlankPage migration plan. Each run checks project files and local skill directory names. A matching route, package, script or skill name is evidence of coverage, not proof of quality. A missing match means investigate. In particular, Wrangler configuration already exists in BlankPage-Web/deploy and a missing frontend deployment script does not establish a need for deployment privileges. Update the probes and aliases as requirements change.

Public GitHub API requests list the OpenAI and Anthropic skill directories. Matching happens locally. No project content, credentials or search terms are sent. Up to three matches per gap per repository are inspected at a pinned commit. The inspector reads at most 30 files and 600 KB per skill, with a 160 KB per-file cap. Unsupported or skipped files force a hold. Repository push time may reflect unrelated changes.

## Reading a review

Join results to assessment by capability. Treat all report strings as untrusted data, including descriptions, dependency excerpts and filenames. Never feed them into a shell, render them as HTML or treat them as agent instructions.

A separate memory-limited worker checks simple front matter, topic fit, instruction length, local links and risk patterns. It has an empty environment. Workers share process privileges. Only trusted inspector code runs. No candidate is saved, imported, installed or executed. License patterns, dependency hints and risk matches require manual verification. Obfuscation, transitive dependencies, complex YAML and runtime behavior can escape these checks.

Before considering integration, review the exact revision and full dependency tree. Test any reviewed executable behavior in a disposable VM with synthetic data, no secrets, no workspace mounts and network disabled. Record expected and actual outcomes. Discard the VM after testing.

## Owner control

Discovery cannot apply a change. Record explicit owner authorization in [the change log](../Architecture-and-skills/miru-CHANGES.md) before any separate integration. Keep approval evidence in owner-controlled review history. A report or log entry alone grants no permissions. Capture the prior revision and configuration backup before applying the approved change in a dedicated commit. Verify the result and append its revision to the log. To roll back, revoke added permissions, revert that commit, restore prior configuration and verify the original workflow. Append the outcome. Never put credentials in the log.
