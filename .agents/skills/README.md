# BlankPage project Skill registry

[PD-006](../../AGENT-GOVERNANCE.md#pd-006--komori-skill-adoption) records the Owner's 12 December 2026 adoption of these **new integrations**. Historical package identity remains unknown. The existing franke-development directory is unchanged. Codex discovery uses the individual SKILL.md files, not this inventory.

| Role | Explicit invocation | Upstream revision and directory | Local instructions |
| --- | --- | --- | --- |
| Komori · UI/UX Pro | `$ui-ux-pro-max` | [Next Level Builder · 24355cfcc5296872bd9ebda9fe523f8b92230075](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/24355cfcc5296872bd9ebda9fe523f8b92230075/.claude/skills/ui-ux-pro-max) | [ui-ux-pro-max](ui-ux-pro-max/SKILL.md) |
| Komori · UI/UX Auditor | `$ui-ux-auditor` | [dannykkh · 8348c582fd8d6738fc8039b5f5333429e96a7d21](https://github.com/dannykkh/skill-olympus/tree/8348c582fd8d6738fc8039b5f5333429e96a7d21/skills/ui-ux-auditor) | [ui-ux-auditor](ui-ux-auditor/SKILL.md) |

## Use from the repository

Start separate Codex requests from the project root. The following review prompts limit the work to the frontend and keep each first pass independent.

- `$ui-ux-pro-max Review BlankPage-Web/frontend only. Query local UX and React guidance. Give Komori recommendations with evidence. Do not persist a design system or change the app.`
- `$ui-ux-auditor Audit BlankPage-Web/frontend only. Inspect source and synthetic desktop and mobile renders. Return a weighted nine-area scorecard and reproduction steps. Stop before fixes.`

The Skills are instruction packages applied by Codex. Neither is a service, autonomous agent, permission grant or backend integration. File visibility follows the executing environment. No new access controls are implied. Keep private data and credentials out of queries, reports and screenshots.

## Dependencies and maintenance

- Pro Max uses Python 3, its local standard-library helpers and data. The upstream test suite and fixtures are excluded. Use the installed Python 3.12 executable if python is absent from PATH. From the root, run `python -B .agents/skills/ui-ux-pro-max/scripts/validate_data.py` to check catalogs. For a focused query use `python -I -B .agents/skills/ui-ux-pro-max/scripts/search.py "focus not obscured" --domain ux -n 2`. No preview, persistence or forced overwrite is needed for review.
- Auditor uses source search, its 99-row CSV, [one shared checklist](frontend-design/references/ai-slop-blacklist.md) and screenshot inspection. The sibling frontend-design path contains **only** that reference to preserve the upstream link. No other Olympus Skill, installer, hook, agent or MCP configuration was installed. The visual pass needs a browser and a capture method. This run reused temporary Node 22.22.0 and Playwright Core 1.56.1 with installed Chrome. Temporary tools may need provisioning on another machine.
- MIT licenses are included beside both manifests. The Auditor CSV credits Next Level Builder. Both checklists and the local CSV are intentionally version-specific. Do not substitute one database for another.
- [Lock record](komori.lock.json) pins upstream paths and SHA-256 for all 54 installed source files. Files were checked against GitHub Git blob IDs before copying. The shared checklist is a local English translation. Its lock entry tracks the translation. The original Korean file had SHA-256 9e4c63c8aa6b4f428a3c5e3f70ba205dac7c0ed4526ad479a588fb00a780d441. The scoped .gitattributes preserves LF. Review any replacement before updating this inventory and lock. To roll back, remove only the two new Skill folders and the listed shared checklist after checking hashes, then retire the corresponding lock and attributes entries and refresh the catalog. Preserve unrelated files and decision history.

[First review and verification](../../docs/ui-audit/README.md)
