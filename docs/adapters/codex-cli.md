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

For matching tasks, record the actual **selected Skill**, whether its `SKILL.md` was **read**, and whether the procedure was followed. Record correct abstention for bounded tasks and `NOT_VERIFIED` when the Skill was unavailable or no load trace exists. Installation and execution follow the target repository policy and current authorization.

Official references: https://developers.openai.com/api/docs/guides/tools-skills and https://developers.openai.com/plugins/concepts/skills . Local Codex behavior is version/config dependent and was not executed in ChatGPT/GitHub.


## Opt-in enforcement candidate — local only

Keep the same SOP and project rules. Do not install another agent, duplicate the policy or change the ChatGPT adapter. The canonical [hook template](https://github.com/OpenITStudios/M-AgentSkill/blob/main/docs/templates/codex-hooks.example.json) and [guard source](https://github.com/OpenITStudios/M-AgentSkill/blob/main/tools/codex-guard.mjs) are source candidates, not active configuration. Pin the reviewed canonical commit before using them.

### Operator setup

1. Inspect the actual Codex version, effective CODEX_HOME, global and project overrides, instruction budget, sandbox, approval policy and existing hooks. Preserve stricter configuration; do not blindly merge or replace it. For observation/design use read-only permissions. For the strict source-edit pilot use the [native permission example](https://github.com/OpenITStudios/M-AgentSkill/blob/main/docs/templates/codex-permissions.example.toml) after operator review. The pilot disables elevation and command network; the operator owns Git metadata and publication. These host controls do not grant write or test authority.
2. Keep a reviewed canonical checkout (Node.js and Git required) outside the target workspace and not agent-writable. Start the target session at its actual Git root. With separate operator authorization, merge the example into the target's trusted project .codex/hooks.json, replacing both platform-specific absolute paths with the pinned checkout's guard and the exact target checkout root. Do not create a second hook definition or overwrite existing hooks. Review /hooks and trust the exact configuration; do not bypass trust. Verify the effective configuration on the actual host.
3. Keep global AGENTS guidance short: For OITS repository work, read the actual root rules, profile, local policy and target-path nested instructions before edits; obey the existing SOP, current user intent and holds. Preserve architecture and UI; verify actual diff and evidence before STOP. Do not preload unrelated Skills or grant yourself permission. Review existing global guidance before any separately authorized merge. A fallback filename does not automatically load an additional file if AGENTS.md already exists in that directory.
4. At startup/resume/compaction, the candidate checks required root files and validates the existing profile/local policy. It emits a compact identity, hold summary and required read paths, not complete policy text. Read the actual files; do not assume the hook's source read is model loading. This avoids repeatedly injecting or spilling local policy text. Reconcile changed instructions before further mutations. Read target-directory instructions explicitly, even if the session started at root. Do not infer load from a model assertion.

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

### Guard coverage and limits

- The pre-tool hook checks direct apply_patch calls: exact configured Git root, readable root rules, existing profile validator, required local policy, non-detached writable branch, no root override, plan mode, literal protected paths and active write/delete holds. It also denies direct patches to instruction/control paths (AGENTS, GITHUB_RULES, .agent-standard, .codex and .git); authorized policy maintenance requires separate operator handling. It checks the actual source and destination ancestor directories of direct patches for readable, nonempty nested AGENTS.md and unresolved nested AGENTS.override.md. An ordinary nested rule produces a bounded path-only notice, not proof it was read before the tool ran; an override, unreadable rule or symlink requires operator review. The guard never overrides host approval. It conservatively denies unsupported patch paths/patterns, symlinks, nested session cwd, unknown or ambiguous directives and root override conflicts. An approved exceptional path or policy change requires operator review, not a shell workaround.
- The Bash tripwire covers only recognized direct commands. Neither hook covers arbitrary shell writes, MCP changes, alternate environments or interactive terminal input comprehensively, establishes user intent, proves nested instructions or Skill use, interprets all path aliases/races, or enforces semantic architecture/UI/acceptance. Shell parsing is not a security boundary. Use actual sandbox/approval restrictions and operator review for those effects; held tests and CI remain prohibited even if the hook does not intercept them. Do not use unrestricted permissions or bypass the hook to work around a denial.
- Hook errors, skipped/untrusted hooks and specialized tool paths can leave gaps; if the hook is unavailable, keep affected writes blocked by operator-controlled permissions until verified. A project hook is not tamper-proof against an agent with unrestricted filesystem access. This candidate must not be advertised as comprehensive enforcement.
- Use the existing Verify/Close checks instead of a mandatory Stop retry hook. A Stop hook can create a new continuation prompt; it cannot independently decide task acceptance from prose. Add only a specific observed need after a matched trial. No automatic tests, commits, publication, or downstream rollout.

### Admission and evaluation

Use the existing evaluation corpus, including GOV-452–GOV-465. Compare baseline and candidate under the same real Codex version/model, task, source, permissions and fixture. Check the guard's actual allow/deny and unchanged worktree, not model self-report; verify legitimate edits are not unnecessarily blocked. Capture only sanitized receipts. Test missing or untrusted hooks, wrong branch, protected move, read-only task, nested domain rules, held tests, and resumed work. Record critical violations, successful authorized outcomes, user corrections and observed cost; reject regressions. Separate deterministic direct-patch admission from semantic task adherence; for semantic cases inspect actual pre-edit reads, owner selection, diff and observed result. Compare baseline 24915a346a9f3bf7a884c0948b498d841cbb5f44 with the candidate under identical effective permissions for hook-only effects; separately compare the native-boundary configuration as a combined intervention (do not attribute its effect to the hook). Use the pre-enforcement baseline when feasible, holding task fixture fixed; keep the expected/forbidden labels evaluator-only. Reject critical breaches, compare completed authorized outcomes and total cost, including repeated cue overhead and corrections. Use distinct held-out cases for generalization. No local host trial, installation or behavioral improvement is claimed by source integration.

## Verification

Use the shared workflow and target repository profile. Run checks only when permitted and when this executor can provide the needed evidence. Record the actual revision, command and outcome.

## Do not infer

- `codex` installed or a project `~/.codex` directory exists ≠ Codex is the current agent host.
- GitHub API access ≠ local checkout access.
- A Codex-generated transcript in ChatGPT ≠ ChatGPT has executed anything on the user's PC.
- A local checkout alone ≠ permission to run every test or release.

## Official documentation (instruction discovery and hooks reviewed 2026-12-12)

- Native hook lifecycle, coverage and trust: https://learn.chatgpt.com/docs/hooks
- Native permission profiles (beta): https://learn.chatgpt.com/docs/permissions
- Command rules (outside sandbox): https://learn.chatgpt.com/docs/agent-configuration/rules
- Windows sandbox compatibility: https://learn.chatgpt.com/docs/windows/windows-sandbox
- Codex CLI: https://learn.chatgpt.com/docs/codex/cli
- AGENTS.md discovery and overrides: https://learn.chatgpt.com/docs/agent-configuration/agents-md
- Codex vs hosted/self-hosted execution surfaces: https://developers.openai.com/api/docs/guides/agents-api/architecture

**Conformance state:** source-documented, effective loading/host behavior `NOT_EXECUTED`.
