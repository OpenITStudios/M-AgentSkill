# OpenITStudios AgentSkill

AgentSkill provides shared agent instructions, reusable Skills, operating policies, and static conformance cases for OpenITStudios repositories. It helps keep engineering practices consistent without replacing project-specific tools, rules, or approvals.

**Status:** `0.1.0-draft`, source-only standards. This repository provides neither an installed multi-agent runtime nor an automatic downstream installer. A [dated GitHub source audit](docs/research/m-repository-agentskill-source-audit-2026-11-14.md) records manual file adoption across 11 authorized `M-` repositories. It does not prove effective host instruction loading, agent behavior or local/native tests.

## Start here

Choose the path for your task. Reading these files does not authorize changes to another repository.

| Your task | Start with |
| --- | --- |
| Understand shared agent governance | [Agent rules](AGENTS.md) and [policy index](.agent-standard/core/INDEX.md) |
| Work on AgentSkill source | [GitHub rules](GITHUB_RULES.md) and [repository profile](.agent-standard/profile.json) |
| Review possible adoption by a project | [Controlled adoption guide](docs/adoption.md), then that project's current rules |
| Inspect changes and historical decisions | [Changelog](CHANGELOG.md) and [decision record](docs/decisions.md) |
| Improve a repository README | [README quality standard](docs/standards/repository-readme.md) |
| Preview an implemented UI within ChatGPT | [UI/UX Preview](skills/core/oits-design/references/ui-ux-preview.md), with the target UI owner |
| Resolve a Minecraft-specific decision not covered by a local procedure | [Minecraft Specialist](skills/core/oits-developing/references/minecraft-specialist.md), conditional supporting reference; not a new Skill |
| Connect an agent host | [Codex CLI](docs/adapters/codex-cli.md), [Claude Code](docs/adapters/claude-code.md), [OpenCode](docs/adapters/opencode.md), or the [optional ChatGPT adapter](docs/templates/chatgpt-project-workspace-instructions.md) |
| Browse OpenITStudios projects | [Public repository inventory](docs/repository-inventory.md) (three categories; private identities excluded) |

Use one adaptive workflow: **Understand → Solve → Verify → Close**. No task or effort classifier is required. For source work, identify the selected repository, branch, exact HEAD, and requested outcome. Read the applicable rules and only the relevant owner documents. A GitHub URL or Skill source file does not prove that an agent host loaded those instructions.

The [universal scope](.agent-standard/core/execution-sop.md#universal-scope) covers source development, domain production, research, review and validation without imposing one product's tools or technical procedures on another. The [quality loop](.agent-standard/core/evaluation-and-improvement.md) is conditional; use ordinary direct work when it suffices.

In T3, use the selected agent workspace and confirm it points to the intended repository and revision. Follow the same repository instructions from that workspace.

## Continue development in a new ChatGPT chat

Standalone ChatGPT can use the selected repository as durable context without Projects or Memory. Follow [checkpoint rules](.agent-standard/core/context-and-session-continuity.md) during work and [verified recovery](.agent-standard/core/commit-continuity-and-recovery.md#unexpected-chatgpt-chat-limit-recovery) on return. Use the repository/branch link and ask to continue the active workstream; name the topic if ambiguous. Check the reported persisted receipt before deleting the old chat. Unsaved information cannot be guaranteed recoverable. See [practical examples](docs/examples/commit-continuity.md#unexpected-chat-limit-recovery--source-grounded-example).

## Example: review AgentSkill source

From Codex, Claude Code, T3 or another host with access to the target source, submit this **read-only** request:

> Review OpenITStudios/M-AgentSkill on branch `main`. Pin the current HEAD and inspect `AGENTS.md`, `GITHUB_RULES.md`, `.agent-standard/profile.json`, `README.md`, and `package.json`. Check whether the commands described in the README match the source. Do not modify files, invoke tests, or dispatch CI. Report observed source facts, anything not verified, and a clear STOP decision.

**Expected result:** a report identifying the observed branch/commit, relevant source findings, and honest limits such as `NOT_EXECUTED` for unrun tests. This prompt does not guarantee that a GitHub connection is installed, that a test passed, or that the model loaded repository rules automatically. For README changes, see the [source review workflow](docs/standards/repository-readme.md#review-workflow).

## What this repository contains

- **Portable rules:** `AGENTS.md`, `GITHUB_RULES.md`, and `.agent-standard/core/` define shared governance and source-work boundaries.
- **Skills and methods:** [Developing](skills/core/oits-developing/SKILL.md) and [Design](skills/core/oits-design/SKILL.md) are the two complementary universal Skills. Use one principal owner per acceptance unit, with existing domain procedures taking precedence; abstain when direct work suffices. The [activation table](.agent-standard/core/decision-routing-and-ownership.md#activation-decision-table) and [three methods](docs/methods/README.md) support one adaptive workflow: Minimal Complete Solution, Evidence-led Analysis and Adaptive Optimization. Research, review, documentation, tool lifecycle and experience guidance live inside existing owners; API, [Efficient Engineering](skills/core/oits-developing/references/efficient-engineering.md), [UI/UX design judgment](skills/core/oits-design/references/ui-ux-design.md) and [source-grounded UI preview](skills/core/oits-design/references/ui-ux-preview.md) reference loading is conditional; Developing can consult the same Design-owned UI guidance without a second primary Skill. Eight method-registry source pins remain provenance only; additional engineering and design research references are recorded in the decision history.
- **Distribution contracts:** `registry/standard.manifest.json`, `registry/methods.json`, and `schemas/` define the canonical package's structure and metadata.
- **Review source:** `tools/`, `tests/`, and `evals/` contain static validation, authored regression tests, and normative evaluation cases. The [evaluation guide](evals/README.md) routes to focused case shards; the offline validator checks their complete corpus. Normative cases are **not executed model results**.

The optional [Codex enforcement candidate](docs/adapters/codex-cli.md#opt-in-enforcement-candidate--local-only) adds local startup, direct-patch and narrow shell tripwires plus a strict native permission example, not an installed runtime. It requires separate operator setup and real host verification.

The optional [local context checker](tools/local-context-check.mjs) observes local Git metadata against a separately obtained live remote SHA and inventories a supplied review interval, including paths hidden by its final net diff. Run it from a reviewed canonical checkout with `node tools/local-context-check.mjs CHECKOUT_ROOT BRANCH REMOTE_SHA [REVIEW_BASE_SHA]`. It does not fetch, synchronize, authenticate the supplied SHA or establish semantic review. See [cross-surface freshness](.agent-standard/core/context-and-session-continuity.md) for the required recovery decisions. The tool is not automatically installed or a host-level enforcement gate.

AgentSkill is a standards source, not an IDE, Blockbench or Minecraft runtime, native test runner, or production deployment service.

## Adoption and execution boundaries

Use the same workflow from any agent. Available tools and the repository profile determine which actions are permitted. Source inspection proves source facts. Runtime and native results need observed evidence from a suitable executor.

Adoption requires an independently authorized, source-pinned review of the **target repository**. Staging a bundle is not installation; offline parity checks local bytes, not remote commit provenance or effective host instruction loading. Current draft distribution is deferred until separate maintainer approval. Preserve project Skills, privacy restrictions, branch policy, and test holds. See [controlled adoption](docs/adoption.md).

## Verification and evidence

The [AgentSkill profile](.agent-standard/profile.json) disables CI and holds executable tests. PC-local pilot and validation require a separate explicit operator transition and profile reconciliation. Inspect source now; group necessary tests at authorized integration. See the [verification policy](.agent-standard/core/execution-sop.md#verify).

After the hold is explicitly lifted, use a suitable authorized PC-local Node.js environment for integration evidence. Choose the static validator or authored suites according to the evidence needed. Report the checks actually run.

```bash
npm run check
npm test
```

The [evidence policy](.agent-standard/core/evidence-and-recovery.md) distinguishes reviewed source, committed source, authored-but-unrun tests, and native verification. For historical source-adoption evidence, consult the [dated aggregate source check](docs/research/m-repository-agentskill-source-audit-2026-11-14.md); the [2026-11-13 readiness inventory](docs/research/adoption-readiness-source-audit-2026-11-13.md) remains historical, not an active count.

## Documentation map

| Topic | Canonical owner |
| --- | --- |
| Policy and Skill routing | [Core index](.agent-standard/core/INDEX.md) |
| Clear, evidence-grounded communication | [Communication standard](.agent-standard/core/user-facing-communication.md) |
| Workstream recovery and commit evidence | [Commit continuity](.agent-standard/core/commit-continuity-and-recovery.md) |
| Repository root placement | [Root layout standard](docs/standards/repository-root-layout.md) |
| Accurate README content and maintenance | [README quality standard](docs/standards/repository-readme.md) |
| Technical documents, HTML reports and Google Docs | [Technical Document Standard](.agent-standard/core/technical-documentation.md); [Google Docs formatting](.agent-standard/core/google-docs-formatting.md) |
| English repository artifacts; conversation follows user language | [Technical English convention](docs/standards/technical-english-convention.md) |
| Architecture and decisions | [Decision record](docs/decisions.md) |
| Later local-PC acceptance handoff | [Source-to-local handoff](docs/templates/source-to-local-handoff.md) |

Use linked owners for detailed procedures rather than copying them into the README.

## Maintenance and licensing

**Maintainer:** [OpenITStudios](https://github.com/OpenITStudios). Changes follow the [GitHub operating rules](GITHUB_RULES.md) and selected repository permissions. Meaningful pending changes remain in `CHANGELOG.md` under **[Unreleased]**; publishing and version changes require separate approval.

**License:** No root `LICENSE` file is present in this source revision. Public visibility alone does not grant reuse rights; do not assume licensing or contribution permissions that have not been stated.
