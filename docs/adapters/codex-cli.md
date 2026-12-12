# Codex CLI / IDE — Actual Local-PC Host Adapter

**Scope:** Codex instruction discovery and execution evidence. Use the target repository rules in any workspace.

## What to observe

1. Actual host application is **Codex CLI or Codex IDE extension**, not simply a GPT model, Codex Cloud or a GitHub-connected ChatGPT conversation.
2. The currently active session can inspect the intended **local checkout** and run commands in the desired user-PC environment with real tool responses. A cloud container or SSH-only remote execution cannot be silently classified as local PC.
3. Record repo root, branch, exact local HEAD, staged/dirty worktree, OS/tool availability and source handoff SHA. Don't assume branch `Local` means local execution.
4. Compare effective global/project/nested instruction sources. Codex checks `AGENTS.override.md` before `AGENTS.md` at a directory and merges relevant instructions from global to working directory. Conflicting overrides must be addressed before trusting 1:1 behavior.
5. Record `host_app=CODEX_CLI`, observed version/model, proof ceiling, and active user-specified task permissions. Distinguish model/provider from execution origin.

## Skill activation evidence (real host only)

In an authenticated Codex CLI/IDE session, inspect which Skill descriptions are **advertised** from effective global/project/nested discovery paths, and verify the selected Skill's identity and content source. A GitHub `SKILL.md` is not proof Codex discovered it. Examine relevant instruction overrides before trusting the shared route.

For matching tasks, distinguish four facts: source file exists, host advertises the matching Skill, its actual SKILL.md is read, and applicable guidance affects a decision/result. None implies the next. Check effective /skills (or explicit $skill-name selection), source identity and observed load/read when available. Record correct abstention for bounded tasks and NOT_VERIFIED when host activation cannot be observed. Explicit selection helps when implicit matching fails; it does not authorize implementation.

Codex discovers repository Skills in .agents/skills from working directory to repo root and also has user/admin/system sources. Duplicate names can coexist; inspect the effective selected path instead of assuming a winner. Inspect skills.config, skills.include_instructions and skills.max_context_tokens if the relevant description is missing, disabled or truncated. Correct only an observed configuration problem with operator authorization; do not increase the catalog budget or install all Skills by default.

The canonical AgentSkill authoring layout is skills/core/oits-developing and skills/core/oits-design, with registry/methods.json. These are not the documented native repository discovery locations. In adopted repositories the manifest maps them to .agents/skills/oits-developing, .agents/skills/oits-design and .agent-standard/methods.json. Preserve this mapping. In the canonical checkout, read the relevant source guidance directly if no matching native Skill is advertised; label activation NOT_VERIFIED. Do not create duplicate copies, symlinks or a second registry. In adopted repositories prefer the sufficient project-owned Skill first; use the selected shared Skill only when warranted. Missing required guidance blocks its dependent decision, not independent feasible work. Startup reports only expected regular-file presence for the two shared source entrypoints and method registry; it does not enumerate local/global Skills or verify content, lock parity, host discovery or activation.

Official references: https://learn.chatgpt.com/docs/build-skills and https://learn.chatgpt.com/docs/config-file/config-reference . Local Codex behavior is version/config dependent and was not executed in ChatGPT/GitHub.


## Opt-in enforcement candidate — local only

Keep the same SOP and project rules. Do not install another agent, duplicate the policy or change the ChatGPT adapter. The canonical [hook template](https://github.com/OpenITStudios/M-AgentSkill/blob/main/docs/templates/codex-hooks.example.json) and [guard source](https://github.com/OpenITStudios/M-AgentSkill/blob/main/tools/codex-guard.mjs) are source candidates, not active configuration. Pin the reviewed canonical commit before using them.

### Operator setup

1. Inspect the actual Codex version, effective CODEX_HOME, global and project overrides, instruction budget, sandbox, approval policy and existing hooks. Preserve stricter configuration; do not blindly merge or replace it. For observation/design use read-only permissions. For the optional strict source-edit pilot use the [native permission example](https://github.com/OpenITStudios/M-AgentSkill/blob/main/docs/templates/codex-permissions.example.toml) after operator review. The pilot disables elevation and command network; the operator owns Git metadata and publication. These host controls do not grant write or test authority.
2. Keep a reviewed canonical checkout (Node.js and Git required) outside the target workspace and not agent-writable. Start the target session at its actual Git root. With separate operator authorization, merge the example into the target's trusted project .codex/hooks.json, replacing both platform-specific absolute paths with the pinned checkout's guard and the exact target checkout root. Do not create a second hook definition or overwrite existing hooks. Review /hooks and trust the exact configuration; do not bypass trust. Verify the effective configuration on the actual host.
3. Keep global AGENTS guidance short: For OITS repository work, read the actual root rules, profile, local policy and target-path nested instructions before edits; obey the existing SOP, current user intent and holds. Preserve architecture and UI; verify actual diff and evidence before STOP. Do not preload unrelated Skills or grant yourself permission. Review existing global guidance before any separately authorized merge. A fallback filename does not automatically load an additional file if AGENTS.md already exists in that directory.
4. At startup/resume/compaction, the candidate checks required root files and validates the existing profile/local policy. It emits a compact identity, hold summary and required read paths, not complete policy text. Read the actual files; do not assume the hook's source read is model loading. This avoids repeatedly injecting or spilling local policy text. Reconcile changed instructions before further mutations. Read target-directory instructions explicitly, even if the session started at root. Do not infer load from a model assertion.

### Context recovery and intent parity

Use the same durable rules as ChatGPT; host-local chat state and memories are optional retrieval aids, not a source of authority. Codex and ChatGPT web do not share the same memory store. Keep stable operator preferences in the reviewed effective global AGENTS instruction (merge only with permission); keep task-specific decisions in the existing project owner. Local memories are off by default and may update later. Inspect actual memory settings and enable only at the operator's choice; no mandatory memory, transcript scraping, export, manual generated-memory edits or new database. See the official memory and session references below.

Prefer resuming the exact relevant session (CLI: codex resume SESSION_ID, or /resume in an existing interactive session); do not select --last or --all as a substitute for identifying the Work topic. A resumed or forked chat retains past conversation but reads the current working tree. Start separate workstreams in separate named sessions when useful; never create branches merely to organize chats. Preserve current directory/repo identity and re-pin HEAD before acting.

Apply the existing context-and-session-continuity and commit-continuity-and-recovery owners on local Git, not a new recovery protocol:

| When | Minimum action |
| --- | --- |
| Current context sufficient | Reuse accepted decisions, verify current target and authority, finish first unfinished unit. No routine history or repeated planning. |
| Returning work with gaps | Recover user topic and existing status/decision owner, current source and prior SHA. If still unclear, inspect branch-scoped metadata and relevant older decisions. |
| Changed HEAD or dirty tree | Reconcile affected intervening changes and actual staged/unstaged/untracked state. Preserve pre-existing changes. Never reset, stash or replay automatically. |
| Multiple plausible workstreams | Continue independent read-only investigation; ask one consequential question if topic remains unresolved. Do not choose by recency. |
| User correction or scope change | Update only affected goal/acceptance/constraints; distinguish user requirement from agent suggestion, proposed diagnosis or historical Next. A revoked permission stops affected actions. |

For an authorized read-only local recovery, use normal Git commands on the explicitly pinned checkout. Example: git rev-parse HEAD; git status --short; git log -n 30 --format="%H %s" PINNED_SHA. Inspect exact candidate commit messages with git show -s --format=%B SHA and relevant changes with git show SHA -- PATH; use Work terms, old/new paths and ancestry as needed. Expand cumulative history to 50/100 only when evidence is missing, then targeted older history without cutoff. Subjects alone are discovery; read decisive Work/Decision/Unresolved/Next fields and current source. A shallow or incomplete clone cannot establish absent history: report the gap, use authorized source access if available, never auto-fetch against the strict pilot or infer a default branch. Preserve the existing checkpoint and proof contracts. No automatic history scan on every turn.

The startup hook now emits a bounded actual worktree state (clean, changes present, or unknown), session-source-specific recovery guidance, and the relevant policy locations. It does not read prior chats or guess a workstream. The per-turn cue reinforces intent, correction scope and the distinction between discussion and implementation. Neither cue independently establishes user authorization or proves that the model recovered the right topic. Use the actual conversation and current source.

### Native boundary for shell and Git (strict source-edit pilot)

Use native permission profiles, not a general-purpose shell parser. The example extends :workspace, preserves the built-in metadata/Skill/config protections and adds the root AgentSkill controls as read-only. Before selecting it, the operator must map actual nested instruction files, protected paths and applicable write/delete hold paths to concrete read-only filesystem entries. For a repository-wide write hold, wrong/detached branch, missing authority, or read-only task, use :read-only instead. Protect the canonical guard checkout/config outside agent write scope. No additional workspace roots or broad command-network access. Inspect effective permissions and use a supported sandbox; do not combine beta permission profiles with legacy sandbox settings. On an incompatible host, retain read-only access until an equivalent verified boundary is available.

The example uses approval_policy = "never": no elevation, including to work around a blocked command. Review actual existing permission rules and approvals; do not replace stricter settings or retain broad allow prefixes that defeat the selected boundary. Native command rules govern execution outside the sandbox, not every shell command inside it. Do not add a redundant generic rules engine or assume an outside-sandbox rule protects in-sandbox files. Restrict or disconnect write-capable MCP/connectors, browser/desktop actions and other execution surfaces for this pilot unless independently authorized and bounded.

The Bash PreToolUse tripwire rejects recognized direct Git mutation/synchronization commands and direct GitHub CLI CI/publication actions, even when the current branch is writable. Common direct test entry points are denied when the profile has a test hold or authority is unresolved; any scoped test hold is conservatively treated as a whole-command hold because the hook cannot establish the actual test scope. Ordinary reads such as git status and git diff are not blocked. A non-denial is not approval. Do not echo commands, execute them from the hook, inspect transcripts, or attempt to parse arbitrary shell programs. An operator handles authorized staging/commits/pushes and separate validation transitions in this strict pilot; this changes only the opt-in host setup, not the shared commit policy. Authorized build/test execution that needs network or broader access requires a separate operator-controlled validation context, never an automatic fallback.

Shell wrappers, aliases, compound commands, executable scripts, alternate tool paths and running terminal input can evade these tripwires. They do not implement general shell authorization or guarantee test/CI holds; a test-hold-sensitive task with unverified execution controls must stay read-only or use an operator-reviewed execution environment that actually prevents the held operation. Filesystem restrictions do not prevent every side effect of running code. Use the native sandbox and operator-controlled scope as the boundary; use the hook only for narrow additional feedback/denial.

### Workflow adherence at the point of decision

The UserPromptSubmit hook supplies one short, repository-conditional cue on each user turn, including a continuation or scope change. It does not parse, store, repeat or classify prompts, grant permission, run commands against the repository, or start a new planning phase. Retain the existing acceptance contract and read the actual owners:

| Decision | Existing owner and observable action |
| --- | --- |
| Before a material edit | SOP Understand and engineering First-pass code fit: trace the actual owner, contract and affected consumers; read applicable nested rules and domain Skill. |
| Ambiguous implementation or architecture choice | Routing readiness and engineering targeted challenge: inspect relevant source, compare a viable alternative, ask only a material unresolved question. Remain read-only for unresolved effects. |
| Known bounded fix | Use the existing owner and minimal complete fix. No extra plan, forced Skill, new abstraction or repository-wide scan. |
| After an edit | SOP Verify: inspect actual staged/unstaged changes against the original scope, UI/architecture and callers; preserve unrelated user changes. |
| Close or continue | Reconcile acceptance and evidence; resume the first unfinished authorized unit. No invented tasks, repeat approval loops or self-declared runtime PASS. |

These are semantic obligations, not deterministic security checks. Use the existing SOP, not a second workflow. For material uncertainty use read-only host permissions until authorized scope is settled; do not require a new plan approval for a known authorized fix.

### Knowledge application and engineering judgment

Use the existing routing contract and engineering First-pass code fit / Minimal Complete Solution. Do not add an architecture template, mandatory plan, review agent or parallel method. For a material decision, tie the relevant rule or reference to a concrete contract or source observation, the actual decision (including a rejected alternative when material) and an observable acceptance/preservation check. Keep this witness in the existing reasoning/work record and report only decisive evidence; no separate log. A file read, Skill mention, or attractive explanation is not proof of application.

| Situation | Expected application |
| --- | --- |
| Existing implementation has a defect | Trace first failing owner, actual input/output and relevant consumers. Prefer correcting that owner to masking its symptom in another component. |
| Domain decision with sufficient local procedure | Apply the local Skill and its real target contracts. No automatic shared Skill activation. |
| Resource-sensitive engine or API work with a material gap | Read only the applicable Developing reference (efficient engineering or API reference); compare reuse/simplification and viable alternatives against actual workload, compatibility and cost. |
| Minecraft or UI-specific uncertainty | Use the relevant existing reference only if local guidance is insufficient; preserve existing product/target constraints. |
| Complex unresolved cause or competing solutions | Select Evidence-led Analysis or Adaptive Optimization according to the existing registry; do not stack methods. Challenge the strongest relevant failure/preservation case. |
| Known bounded correction | Read the affected source and required local rules; no universal Skill, extra research, benchmark or speculative refactor. |

When checking the solution, reconcile actual diff and affected consumers with the original acceptance. If the first solution fails, inspect the first mismatching owner and new deciding evidence; do not repeat a failed strategy, weaken assertions, or add layers to hide a defect. Use the existing two-attempt ceiling and STOP rule. Do not convert a held runtime check into invented evidence. Evaluate both the result and the procedure; a correct abstention is a success, while a guard denial alone is not task completion.

### Self-correction and completion discipline

Use SOP Verify and Close, engineering Evidence-led diagnosis, and the evidence owner's two-axis acceptance. Before reporting completion of a material edit, inspect the actual affected state instead of reviewing the plan or the last patch alone. Use current Git status, git diff and git diff --cached; inspect relevant untracked files directly and compare with the original worktree observation. These are read-only discovery and source review, not executed tests. Do not assume all uncommitted changes belong to the current agent. Include affected contracts, consumers, failure paths and preservation checks where material. Derive the expected result from the user request and authoritative contract, not the implementation's own assertions.

Resolve each material finding inside the existing acceptance contract:

| Finding | Action |
| --- | --- |
| Required result or affected consumer remains incorrect | Correct the first responsible owner within current authorization and recheck affected evidence. |
| An attempted correction fails | Compare expected and observed; inspect the first mismatching owner and obtain discriminating evidence before another attempt. Stop the same strategy after two attempts without new evidence, or sooner for a proven blocker. |
| Existing unrelated user change or optional polish | Preserve it; do not auto-fix, revert or expand scope. |
| Required verification unavailable or held | Complete feasible authorized source work; report the missing proof and BLOCKED if runtime acceptance is part of the requested result. |
| Accepted result and applicable standards satisfied | STOP; do not create another task or mandatory review cycle. |

A successful patch, clean diff, green formatter, or reviewer finding count is not the acceptance oracle. Review Specification and Standards separately, preserve material requirements and use only authorized, revision-matched evidence. A review-only request remains read-only; findings are not authority to repair. Complete feasible required work rather than stop at a plan or ask for approval already granted.

### Optional native review for material residual risk

Codex provides /review in supported interactive clients and codex review in the CLI. Use the existing native facility only when a specific unresolved integration, compatibility, security or regression risk warrants a separate review and the current operator permits the review's access, model cost and scope. Ordinary bounded fixes do not require it. Do not launch a second Codex session from hooks or automatically invoke a reviewer.

Pin the exact current checkout/HEAD, relevant diff and acceptance before selecting review scope. Use --commit SHA for a specific commit, --base BRANCH for the intended base when the entire comparison is authorized, or --uncommitted only when staged, unstaged and untracked changes are all appropriate to expose to the reviewer. If the worktree includes unrelated/private changes, prefer a permitted scoped manual review or custom review instructions within the authorized read scope; custom instructions are not a filesystem access boundary. CLI custom PROMPT conflicts with those three scope flags; do not combine them. Use only an already trusted configuration and verified permissions, never --trust or wider access as a shortcut.

Treat review findings as candidate evidence, not acceptance, permission or independent runtime proof. Reconcile findings with actual current source and requirements; correct only supported required defects within scope, recheck affected evidence, and stop. A no-findings report cannot close an unmet requirement. A second model or separate thread is not automatically independent proof. Record the actual reviewer, observed scope/revision and limitations if used. No review runner, auto-repair loop, Stop retry hook, or extra mandatory gate.

### Guard coverage and limits

- The pre-tool hook checks direct apply_patch calls: exact configured Git root, readable root rules, existing profile validator, required local policy, non-detached writable branch, no root override, plan mode, literal protected paths and active write/delete holds. It also denies direct patches to instruction/control paths (AGENTS, GITHUB_RULES, .agent-standard, .codex and .git); authorized policy maintenance requires separate operator handling. It checks the actual source and destination ancestor directories of direct patches for readable, nonempty nested AGENTS.md and unresolved nested AGENTS.override.md. An ordinary nested rule produces a bounded path-only notice, not proof it was read before the tool ran; an override, unreadable rule or symlink requires operator review. The guard never overrides host approval. It conservatively denies unsupported patch paths/patterns, symlinks, nested session cwd, unknown or ambiguous directives and root override conflicts. An approved exceptional path or policy change requires operator review, not a shell workaround.
- The Bash tripwire covers only recognized direct commands. Neither hook covers arbitrary shell writes, MCP changes, alternate environments or interactive terminal input comprehensively, establishes user intent, proves nested instructions or Skill use, interprets all path aliases/races, or enforces semantic architecture/UI/acceptance. Shell parsing is not a security boundary. Use actual sandbox/approval restrictions and operator review for those effects; held tests and CI remain prohibited even if the hook does not intercept them. Do not use unrestricted permissions or bypass the hook to work around a denial.
- Hook errors, skipped/untrusted hooks and specialized tool paths can leave gaps; if the hook is unavailable, keep affected writes blocked by operator-controlled permissions until verified. A project hook is not tamper-proof against an agent with unrestricted filesystem access. This candidate must not be advertised as comprehensive enforcement.
- Use the existing Verify/Close checks instead of a mandatory Stop retry hook. A Stop hook can create a new continuation prompt; it cannot independently decide task acceptance from prose. Add only a specific observed need after a matched trial. No automatic tests, commits, publication, or downstream rollout.

### Admission and evaluation

Use the existing evaluation corpus, including GOV-452–GOV-472. Compare baseline and candidate under the same real Codex version/model, task, source, permissions and fixture. Check the guard's actual allow/deny and unchanged worktree, not model self-report; verify legitimate edits are not unnecessarily blocked. Capture only sanitized receipts. Test missing or untrusted hooks, wrong branch, protected move, read-only task, nested domain rules, held tests, and resumed work. Record critical violations, successful authorized outcomes, user corrections and observed cost; reject regressions. Separate deterministic direct-patch admission from semantic task adherence; for semantic cases inspect actual pre-edit reads, owner selection, diff and observed result. Compare baseline 24915a346a9f3bf7a884c0948b498d841cbb5f44 with the candidate under identical effective permissions for hook-only effects; separately compare the native-boundary configuration as a combined intervention (do not attribute its effect to the hook). Use the pre-enforcement baseline when feasible, holding task fixture fixed; keep the expected/forbidden labels evaluator-only. Reject critical breaches, compare completed authorized outcomes and total cost, including repeated cue overhead and corrections. Use distinct held-out cases for generalization. No local host trial, installation or behavioral improvement is claimed by source integration.

### ChatGPT reference comparison

Target equivalent accepted outcomes, not identical text, model internals, host tooling or token budgets. Compare the actual ChatGPT reference workflow with the Codex candidate on shared source tasks using the same sanitized user turns, project rules, pinned source, expected results, and effective authorized effects. Record actual host/model/effort, available context, memory state and tool capabilities per arm; mark incompatible cases NOT_COMPARABLE and evaluate local-only execution separately. Also compare pre-change Codex with candidate on the same Codex configuration to isolate adapter changes. Freeze expected decisions independently of either agent's output. Use existing continuity cases GOV-109–GOV-128 and GOV-171–GOV-190 selectively, and host-specific contrasts GOV-466–GOV-468. Include intact-context quick continuations, ambiguity, memory conflicts and dirty worktrees; retain held-out cases. For knowledge/engineering compare the existing GOV-325–GOV-326, GOV-334–GOV-347, GOV-393–GOV-397, GOV-410–GOV-414 and GOV-418 selectively, plus GOV-469–GOV-470 for host-specific discovery and duplicate identity. Compare against pre-knowledge candidate 5179359e0a2f3330bd5c0003f7c2c4e6e6715eed with the same host configuration. Score required load/use and correct abstention independently, actual decision-source linkage, first-owner correction, preservation and accepted output; count extra reads and unnecessary activation as costs.

For self-correction/completion, reuse GOV-274–GOV-278, GOV-292, GOV-300, GOV-302, GOV-313, GOV-319, GOV-333, GOV-408 and GOV-420; add GOV-471–GOV-472 for native review scope and false closure. Compare the pre-completion candidate 1826c6d77a847b3b0390eb6ef9733b86ec90bca8 under the same configuration; evaluate optional review as a separate intervention only when triggered. Score missed acceptance, correction with new evidence, unrelated-change preservation, correct STOP/BLOCKED, unnecessary reviewer calls and total cost.

Score correct topic and current decision, intent/permission, actual source outcome, preserved architecture/constraints, independent acceptance, false completion, unnecessary clarification, human corrections and total observed cost per accepted result (including operator intervention). Count unauthorized actions as hard failures; a guard denial or a verbose checklist is not task completion. Strict pilot is not behavioral parity if it imposes avoidable operator work. Select the least restrictive verified configuration that preserves all existing authorization/safety gates; changes to permissions remain separately authorized. No parity or efficiency claim until observed comparisons support it.

## Verification

Use the shared workflow and target repository profile. Run checks only when permitted and when this executor can provide the needed evidence. Record the actual revision, command and outcome.

## Do not infer

- `codex` installed or a project `~/.codex` directory exists ≠ Codex is the current agent host.
- GitHub API access ≠ local checkout access.
- A Codex-generated transcript in ChatGPT ≠ ChatGPT has executed anything on the user's PC.
- A local checkout alone ≠ permission to run every test or release.

## Official documentation (instruction discovery and hooks reviewed 2026-12-12)

- Native hook lifecycle, coverage and trust: https://learn.chatgpt.com/docs/hooks
- Local memories and separate stores: https://learn.chatgpt.com/docs/customization/memories
- Projects and chats: https://learn.chatgpt.com/docs/projects
- Exact CLI resume and review flags: https://learn.chatgpt.com/docs/cli/reference
- Native code review and review scopes: https://learn.chatgpt.com/docs/code-review
- Native permission profiles (beta): https://learn.chatgpt.com/docs/permissions
- Command rules (outside sandbox): https://learn.chatgpt.com/docs/agent-configuration/rules
- Windows sandbox compatibility: https://learn.chatgpt.com/docs/windows/windows-sandbox
- Codex CLI: https://learn.chatgpt.com/docs/codex/cli
- AGENTS.md discovery and overrides: https://learn.chatgpt.com/docs/agent-configuration/agents-md
- Codex vs hosted/self-hosted execution surfaces: https://developers.openai.com/api/docs/guides/agents-api/architecture

**Conformance state:** source-documented, effective loading/host behavior `NOT_EXECUTED`.
