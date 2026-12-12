# Controlled Adoption and Host Conformance

**State:** current draft improvements are under central source review; downstream distribution is deferred until the maintainer separately approves a selected candidate. Controlled manual source adoption was observed in 11 authorized `M-` repositories on 2026-11-14. A [dated aggregate source audit](research/m-repository-agentskill-source-audit-2026-11-14.md) records byte-identical portable file checks, exact prior-root preservation and project-Skill retention. **Source adoption is not evidence that a ChatGPT, Codex, Claude Code or OpenCode host actually loaded, followed or tested these rules.** Future migrations must still preserve every target repository's stricter restrictions and require its own user authorization.

## Mandatory project-policy loading after source adoption

The portable root must explicitly direct each adopted host to read `.agent-standard/profile.json` **and the actual `.agent-standard/project-policy.md` when present or required by the profile** before routing or writing. The profile note and source lock are pointers/evidence, not proof that the local document was loaded. If required local policy is unavailable, source inspection can continue safely but the affected mutation is blocked. Archived original roots are not a substitute active policy. Host-effective instruction loading remains unverified until observed in a real supported client.

Use the optional boolean `projectPolicyRequired: true` in a target-local profile when the fixed local policy is mandatory. A legacy note naming `.agent-standard/project-policy.md` also requires it; `false` or an absent field cannot waive that reference or an existing policy. The offline validator checks required presence and readable nonempty regular-file content (rejecting symlinks), not semantic completeness or actual host loading. Leave profiles without a required or existing local policy valid; do not create a placeholder to pass. For an authorized migration reconcile old profile identity, data classification and restrictions against the actual target before adopting; an incompatible or renamed profile is a review finding, not authority to weaken restrictions.

## Shared methods in adoption

The consolidated candidate uses three active methods in the single byte-identical `.agent-standard/methods.json`, with eight historical source pins mapped to their method, Design or tool policy owner. Existing adopted repositories remain at their pinned standard until separately authorized migration. Preserve local project skill taxonomy, source owner, workstream holds and actual tool permissions. Remove duplicated generic method blocks from older AGENTS only **after** their restrictions are mapped and adoption is explicitly authorized. Do not change existing project repositories as a side effect of maintaining AgentSkill.

For a future authorized migration, identify the six retired central IDs and their exact previously adopted hashes using the target's authenticated prior lock and source revision. Reconcile all references and narrower domain rules first. Prepare the new two-Skill bundle separately; only remove or relocate old central copies if explicitly authorized and proven to be the old shared bytes, never a project-owned/modified Skill. Do not leave old shared IDs active alongside the new bundle. Offline verification rejects retired IDs at known host paths; it does not remove them or prove host discovery. Historical locks remain valid only against their original standard; the current schema/manifest is intentionally not a compatibility loader. No rollout is authorized by this source change.

## Original upstream Skill acceptance (not automatic adoption)

Distinguish centrally adapted method references from original installed Skills and effective host use. A `registry/methods.json` upstream URL/commit is **source provenance only**. To claim an original REA, UI UX Pro Max or other external Skill is installed in an authorized project, inspect the **actual target** Skill location, verify its content and required references/scripts/data against publisher-owned Git source or a reviewed publisher-owned installer manifest, preserve the license, and check host-specific selection precedence. To claim it ran, collect real host loaded-path/tool-call evidence at the selected revision. A GitHub-only inspection cannot satisfy these host steps.

Do not copy a single original `SKILL.md` and call the full bundle installed when original operation requires additional assets or MCP tools. Preserve every already installed Skill/agent, nested AGENTS instructions, profile holds and existing data. Any installation/update is a **separate explicit per-repository action**; this central source audit authorizes none. Never execute a third-party installer to establish authenticity during ChatGPT/GitHub source review.

## GitHub continuity and context recovery adoption

Distribute `.agent-standard/core/commit-continuity-and-recovery.md` byte-identically. Use its current NORMAL/CRITICAL field requirements and preserve any stricter current project or user requirement to record `Surface`. The portable format accepts unrecorded execution identity but must never infer it. A TRIVIAL subject-only exception requires an actual reviewed safe single-word documentation diff without material metadata changes. Do not rewrite old history.

Each repository retains its own branch, active status owner, holds, domain skills, privacy controls and native test policy. For ChatGPT recovery, start with **user topic → exact branch/HEAD → current owner/status/source → targeted history only when decisions or continuity remain uncertain → reconcile proof and permission**. When needed, expand branch-wide metadata through 30 → 50/100 and targeted older Work/path/decision evidence without cutoff. Prior Next is never a grant. No CI/cloud/localtest workaround, automatic rollout or new status database is part of adoption.

## Staging destination integrity

Use a fresh, operator-controlled output directory outside the canonical repository. The packager creates parent directories if needed, rechecks their resolved location and claims the final directory exclusively; a competing attempt must fail rather than share the destination. It rechecks source-file regularity before copying and retains exclusive file creation. On failure, treat any partial destination as incomplete and use a separately chosen fresh location after inspection; do not automatically delete or overwrite it. These checks are not a sandbox or protection against malicious concurrent filesystem changes. Keep the source checkout and destination under operator control.

## Live source identity versus offline fixtures

For any future adoption, pin actual target branch/HEAD, then read **Get Commit** for material changed-file and parent evidence. A locally supplied JSON snapshot or format-check result alone is not source authentication. Preserve the existing status owner, authorization and the two work surfaces; do not install snapshot tools, enable CI, force tests or rewrite old project histories. For the concrete read-only source pilot see `docs/research/continuity-readonly-pilot-2026-11-13.md` in AgentSkill.

## Root layout review — non-destructive by default

For proposed root-level file or directory changes, consult [Repository Root Layout Standard](standards/repository-root-layout.md) and its [read-only evidence review](research/repository-root-layout-audit-2026-11-13.md). This standard is **conditional** and does not automatically reclassify current project root entries as errors.

At the selected authorized branch/HEAD, inspect actual root consumers, framework/toolchain discovery requirements, README, local layout policy, relevant `.gitignore` and nested/domain ownership. Classify root entries as `KEEP_ROOT`, `DOMAIN_OWNED`, `LOCAL_OR_GENERATED` or `REVIEW_EXCEPTION`. A root move must preserve imports, scripts, README links, installers, GitHub workflows, user data and existing Skills/agents. Respect local names and stricter rules. An audit or adoption discussion does **not** authorize migration or deletion.

## README quality review — read-only by default

Use the [Repository README Quality Standard](standards/repository-readme.md) to assess the selected project's actual purpose, supported onboarding, limitations, current evidence, licensing, and canonical documentation links. Check claims against its **selected branch/HEAD**, manifests, commands, relevant consumers, and existing project-specific instructions. Do not invent a contribution policy or remove valid domain content.

This review does **not** authorize updates to another repository. AgentSkill's own README is the initial source example, not a template that must be copied. Source-level links or commands do not prove runtime, host instruction loading, or product behavior. Only a separate project-specific permission can authorize adoption or changes.

## Classification before migration
For every source repository pin the **user-selected working branch and HEAD**; read root/nearest AGENTS, GitHub rules, local skills, permission files, live branch restrictions, test/CI holds, privacy rules and workstream pauses. Classify each directive:
- `CORE` — belongs in AgentSkill shared policy, identical for all.
- `PROFILE` — branch, CI/test restrictions, protected paths, data classification and holds remain local.
- `DOMAIN` — capability-specific instructions and acceptance remain in domain skill/docs.
- `HISTORY` — superseded evidence; never use as current authorization.
- `CONFLICT` — unresolved authority or permission; stop before copying.

Write a **read-only migration assessment** mapping directive → destination owner → preservation check → conflict. Never delete old restrictions as a side effect of parity.

## Upgrade an existing adoption

For an explicitly requested adoption review, pin canonical source and target branch HEAD. Compare manifest source/target Git blobs using complete tree metadata; read content only for differences, missing entries, or unresolved preservation decisions. A truncated inventory cannot establish absence or parity.

Use the existing target lock and its pinned canonical revision as the prior baseline, verifying its provenance against actual source. For each portable path:

- Current target equals new canonical: leave unchanged.
- Target equals verified prior canonical but differs from new canonical: eligible for an authorized upgrade.
- Target differs from both, or prior baseline is unavailable: inspect the difference and preserve local restrictions; resolve ownership before replacement. Do not assume local edits are obsolete.
- Missing target: distinguish a newly introduced portable file from an intentional local removal or incomplete adoption before restoring it.

Read actual local policy, profile, nested instructions and affected domain Skills; reconcile references and stricter restrictions without duplicating shared rules. A portable `skill_reference` is an ordinary file within its owning Skill's bundle, not another Skill ID. Compare and preserve the complete declared Skill plus reference set and its lock digests; do not assume a matching `SKILL.md` proves its dependencies match. Keep project-owned paths outside the portable update. Report the delta and any unresolved conflicts; a read-only comparison grants no write authority.

For an authorized upgrade, prepare one coherent portable change with the existing lock updated to the exact canonical revision and digests. Guard target HEAD, verify actual changed paths and final manifest parity, and confirm protected local files remain unchanged. If a conflict prevents coherent adoption, block the affected upgrade rather than publish a mixed standard. No automatic rollout, new installer, or test activation.

## Staging, never blind copying
1. Pin approved AgentSkill standard commit SHA and candidate target branch HEAD.
2. Prepare immutable staging package via `node tools/standard.mjs package /path/to/new-bundle`; confirm file digests and unique core skill names.
3. Review target profile and user authorization, then separately decide whether to adopt. Package creation does not grant repo mutation.
4. A permitted installer must use expected-head guarded updates and preserve all domain files/holds. No installer is provided in v0.1.0.
5. Audit exact-byte parity and link lock/version to pinned source commit; then separately test Codex and OpenCode effective instruction discovery.
6. Behavioral evaluations and native product tests require real available hosts and explicit authorization. Do not interpret static success as agent PASS.

## Codex / OpenCode

The optional Codex guard and hook template are central source candidates, not installed by the portable bundle. See the [Codex adapter](adapters/codex-cli.md) for explicit per-checkout setup, trust, limitations and matched host evaluation. Preserve existing local hook/config files; do not auto-enable or bypass trust.
Codex and OpenCode can consume root `AGENTS.md` and portable skills under `.agents/skills/`, but resolution, precedence, token limits, permissions and name shadowing differ. For Claude Code and other hosts, verify the actual supported instruction and Skill discovery paths; use the [Claude Code adapter](adapters/claude-code.md) where applicable. Do not copy one host's hooks or settings into another. Record **effective loaded file paths, host version, active permissions, selected skill, resulting actions** in a conformance receipt. Verify duplicate IDs in any host-specific skill directories; identify unsupported behavior rather than assuming 1:1 model outputs. The shared SOP and core tool-selection, context, engineering and evidence owners define required outcomes; host adapters supply native capability, not another workflow or a substitute for actual behavioral evidence.

## Rollback
Keep exact pre-adoption ref and blob authority, create no ad hoc branches for transport, and revert only within explicit target permissions and safe concurrency checks. Document preserved local restrictions and affected consumers. STOP when parity, source receipt and authorized acceptance are complete.


## Execution during adoption

Use the shared workflow on any host. Preserve the destination repository profile, including holds and required execution targets. Static adoption verifies file identity. Verify actual instruction loading and runtime behavior separately in the applicable environment. Existing profiles with a legacy `workflowPolicy` can retain it during adoption. Review and authorize any change to their local restrictions separately.

## Staging vs real adoption status

A generated `STAGED_NOT_INSTALLED` lock is **not** evidence that a host has adopted or loaded the rules. The offline verifier distinguishes this state from `ADOPTED`. An `ADOPTED` lock declares a source commit and requires a syntactically valid 40-character SHA, recognized canonical repository identity (including the historical name), a complete destination-specific `.agent-standard/profile.json` that passes policy validation, all canonical hashes, a readable nonempty regular local policy when required or present, and no detected alternate-host core skill shadow. After valid root/lock/profile admission, the offline verifier accumulates independent portable path, lock-digest and known Skill-shadow findings in one read-only pass. A missing or invalid digest does not suppress a known canonical/target byte difference; independently observed lock differences are also reported if one file cannot be read. A target matching its declared lock but differing from the current canonical file is a candidate for historical-baseline review, not proof of stale or safely replaceable content. A missing, unsafe or unreadable path is an incomplete observation, not an empty file. Invalid lock shape or required local authority still blocks admission. Offline verification compares local bytes and lock fields; it **cannot authenticate the declared source commit**, prove the correct target branch or establish actual adoption. Report `ADOPTION DECLARED` until the source commit, manifest and selected target Git objects are independently reconciled through the authorized source connection. Host loading and behavioral compliance require separate real observations. No automatic installer, GitHub Actions or remote test runner is supplied.


## Mandatory communication contract during migration

Preserve the portable `AGENTS.md` statement and `.agent-standard/core/user-facing-communication.md` file unchanged. Each host may render diagrams differently, so the response policy allows a short arrow diagram or compact table where visual output is unavailable; do not install an image engine just for formatting. Evaluation cases `GOV-067`–`GOV-084` must remain normative until actually tested against host outputs and users. A shorter response is not acceptable if it drops proof limits, relevant caveats, source attribution or requested technical depth.
