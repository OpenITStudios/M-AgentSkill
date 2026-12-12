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

1. Inspect the actual Codex version, effective CODEX_HOME, global and project overrides, instruction budget, sandbox, approval policy and existing hooks. Preserve stricter configuration; do not blindly merge or replace it. For observation/design use read-only permissions. For the optional strict source-edit pilot use the [native permission example](https://github.com/OpenITStudios/M-AgentSkill/blob/main/docs/templates/codex-permissions.example.toml) after operator review. The example defaults to read-only; select oits-source explicitly only for an authorized editing session after checking effective roots and restrictions. The strict pilot disables elevation and command network; the operator owns Git metadata and publication. These host controls do not grant write or test authority.
2. Keep a reviewed canonical checkout (Node.js and Git required) outside the target workspace and not agent-writable. Start the target session at its actual Git root. With separate operator authorization, merge the example into the target's trusted project .codex/hooks.json, replacing both platform-specific absolute paths with the pinned checkout's guard and the exact target checkout root. Inventory active global/project hooks.json, inline config.toml hooks, and plugin hook definitions before adding anything. Matching hooks are additive, not overridden by higher precedence; do not install the same OITS handler in multiple layers or duplicate its responsibilities. Preserve unrelated existing hooks and reconcile conflicting continuation/Stop hooks with the operator rather than disabling them automatically. Review /hooks and trust the exact configuration; do not bypass trust. Verify the effective configuration on the actual host.
3. Keep global AGENTS guidance short: Prefer sufficient authorized file, CLI, API or MCP tools; use Computer Use/GUI automation only when a required interaction or observation has no practical authorized alternative. Obtain approval before taking over the desktop unless already specifically authorized. For OITS repository work, read the actual root rules, profile, local policy and target-path nested instructions before edits; obey the existing SOP, current user intent and holds. Preserve architecture and UI; verify actual diff and evidence before STOP. Do not preload unrelated Skills or grant yourself permission. Review existing global guidance before any separately authorized merge. A fallback filename does not automatically load an additional file if AGENTS.md already exists in that directory.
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

The existing startup hook emits actual worktree state, branch/HEAD, a root-authority fingerprint, session-source recovery guidance and relevant policy locations. Startup and compatible per-turn cues point to the current Codex adapter (canonical docs/adapters/codex-cli.md or adopted .agent-standard/adapters/codex-cli.md). Read only the relevant section for a native control decision; verify the file rather than assume a pointer means loaded instructions. Use the core INDEX for shared owners. Recovery describes context reconciliation, not a separate execution command: an ineligible startup has no normal execution reminder. The per-turn reminder does not observe current branch/HEAD; recheck the selected target and authority before action. A later cue cannot supersede an unresolved restriction. Codex builds its native AGENTS.md chain at launch; refreshing these observations is not a native instruction reload. The existing SessionStart matcher includes compact: supported root-session automatic/manual compaction invokes it before the immediate next model request. Do not add a duplicate PostCompact hook, force compaction, block normal compaction or restart sessions routinely.

For same-root user turns, read the current required root files and validate the profile/local policy using the same guard inspection. Report a SHA-256 fingerprint of the actual bytes of AGENTS.md, GITHUB_RULES.md, profile.json, INDEX.md and the optional local project policy, without injecting their text. Compare with the previous observed fingerprint when available; if different, missing, or relevant source was lost, reread affected actual authority before continuing. The fingerprint is a stateless comparison aid, not automatic detection against persisted session state, proof of model loading, or coverage of nested/global rules, Skills, source modules or branch changes. Per-turn checks do not invoke Git or scan history. Branch/HEAD and target path rules still require current action-level reconciliation. Missing/invalid root authority or a root override suppresses the normal execution cue; startup likewise suppresses it for a non-writable branch, nested cwd or incompatible mode. These cues are advisory; existing action checks and native permissions remain required.

After compaction, resume or changed instructions: recover the latest user correction, active hold, non-goals, unresolved unit and proof ceiling from current conversation or the existing checkpoint; distinguish accepted decisions from suggestions. Reread lost applicable source or changed rules even when a prior hash matches; keep unaffected verified facts. If a changed global/nested instruction, fallback or stale native chain conflicts with current authority, keep affected actions read-only until reconciled. Use a fresh session only when necessary to rebuild the effective native instruction chain; preserve the existing work checkpoint and reconcile actual source. No automatic session restart, transcript reading or new store.

### Correction handling — steer, queue or interrupt

Use the existing context and permission owners; native delivery controls do not grant authority. Distinguish the user's current correction from a later independent task, a status question, or cancellation.

| User intent | Native control and agent response |
| --- | --- |
| Change an active approach or constraint | Steer the current turn when supported. Once received, invalidate only affected decisions and pending actions; preserve confirmed requirements and recheck affected source before the next side effect. |
| Add an independent task for later | Queue only if the user wants it deferred. Recheck its actual authority and context when it becomes active; do not let a queued message revive superseded work. |
| Revoke permission, stop or pause an unsafe approach | Use the host interruption/stop control rather than rely on a queued message. For an active Goal also reconcile its pause/clear state. Stop affected actions as soon as revocation is received; do not automatically resume. |
| Ask for status or explanation | Answer the actual question with observed results and limits, not a new plan. A status question alone neither grants nor revokes authority. If the user narrows scope to read-only, honor that change. |

For supported IDE versions, the documented editor setting chatgpt.followUpQueueMode defaults to queue; steer changes the active run instead. Ctrl+Shift+Enter (Cmd+Shift+Enter on macOS) inverts that behavior for one message. Prefer the one-message steer control for a correction; consider a persistent steer preference only at the operator's explicit choice, not by changing settings here. Check actual installed version and client behavior. Supported CLI/desktop clients also provide native steering and interruption; use their actual controls rather than assume identical keyboard shortcuts.

In an existing App Server integration, turn/steer must target the active thread and expectedTurnId; a successful acknowledgment accepts the input, not proof that the next action obeyed it. It cannot override cwd, model or sandbox policy for an in-flight turn. Use turn/interrupt for cancellation and observe the matching interrupted terminal state. If delivery fails, is queued, or becomes ambiguous, reconcile the actual turn and accepted input before retrying; do not duplicate it or redirect it to another thread. This is a host contract reference, not an instruction to implement or install an App Server client.

**After a correction is received:** stop dispatching superseded or revoked effects before further material action. Compare the new instruction with the existing acceptance contract, preserve unaffected decisions, and reconcile any dispatched operation using actual state, receipts and the current worktree. Interrupting a turn does not roll back completed writes or external effects. Inspect any still-running commands, pending approvals or delegated work relevant to the change; do not assume everything has stopped or been undone. Cancel only affected pending work through supported authorized controls; do not automatically reset, revert, kill unrelated processes, or apply a speculative compensating change. If the effect remains unknown, continue only independent safe work. Record the material correction in the existing checkpoint/commit when authorized, not in a new log. Once the corrected task is ready, execute it directly; no repeated plan or duplicate approval.

The existing per-turn cue is advisory and does not parse prompts or intercept every mid-turn delivery. Do not infer that UserPromptSubmit runs on every steering path or native Goal continuation, that it cancels already-dispatched tools, or that an Interrupt hook can enforce rollback or restart. Native controls and actual tool receipts remain necessary. No new interrupt hook, prompt classifier, cancellation service or automatic configuration change.

### Native Goal management — conditional, not a second workflow

Codex Goal mode maintains a durable objective on the current thread and can continue across turns within host limits. It does not establish user intent, grant new permissions, guarantee correct completion, or replace the SOP's acceptance and STOP decisions. See the official Goal documentation below; check actual host support and feature state. If unavailable or disabled, use the normal same-turn SOP and existing checkpoint. Do not install, upgrade, enable features, or set/resume a persistent Goal automatically.

**Choose the smallest sufficient mechanism.** A normal prompt is the default for a clear bounded fix, direct answer, review, discussion, or design choice. Use native Goal only with current explicit user authorization for sustained work toward one settled, verifiable result when several dependent iterations or turns are genuinely useful. A vague request to improve everything, a routine "continue", or a historical Next is not authorization to start persistent execution. If acceptance or scope is unsettled, resolve it first; do not force a plan or a new approval for work already authorized in the normal turn. Do not start a Goal merely to avoid the required STOP.

**One acceptance contract.** Express the existing SOP contract in the native objective: specific Work topic, exact checkout/ref, required result, acceptance evidence, authorized effects, non-goals/preservation, holds/proof ceiling, and conditions for stopping. Use current source and the existing checkpoint for details; do not duplicate the full policy or create a new goal file. Set a bounded operator-approved budget where the host supports it; do not choose an arbitrary duration or enlarge a budget without authorization. Pin/reconcile actual HEAD when acting, rather than treating the starting SHA as a write lease. A bounded source-only task can finish at source proof if that is the requested result; never redefine explicitly required runtime acceptance as source acceptance.

Example objective shape for an already authorized source-only task (placeholders are not commands to run):

> /goal Complete [one approved source correction] in [selected checkout/ref], verified by [actual affected source/diff and consumer checks]. Preserve [existing contracts, UI, unrelated changes and holds]. Use only [authorized effects]; localtest/CI/publication remain held unless separately authorized. Continue only while a required in-scope action or deciding observation is feasible. Stop on accepted source result, revoked authority, unresolved material blocker, or budget limit. Report only new results and the actual proof ceiling.

**Lifecycle and boundaries.** On supported CLI builds, /goal displays the current objective; /goal edit, /goal pause, /goal resume and /goal clear are native user controls. Use the equivalent UI controls where available. A resumed or forked thread can retain old state: reconcile the actual active objective with the current user's instruction, workstream, checkout/HEAD, source and permissions before any affected action. Do not transfer a Goal's authority between threads or repositories. Apply corrections only to the named dimension; when the user changes or cancels scope, stop affected actions immediately, reconcile unknown effects, and have the operator revise, pause or clear the old Goal as appropriate. Do not assume a message, a final report or an interruption necessarily changed the native lifecycle state; inspect it when relevant and possible.

**Avoid persistent loops and false closure.** Keep the existing execution-first and anti-loop rules: each substantive continuation must perform an authorized required action or obtain a material deciding observation. Reuse verified results, apply the existing retry ceiling, and do not start optional work, repeat summaries, or rerun held tests to keep a Goal active. At acceptance, complete the native Goal only with matching evidence; at an unresolved blocker or budget exhaustion, report the exact missing prerequisite and actual partial result, not DONE. If native controls require user action, request only the necessary pause/clear at that boundary; do not restart, increase budget, manufacture completion, or schedule further work. A native Goal's continuation and budget controls do not themselves prove that the agent made meaningful progress. No custom loop, automatic Stop hook, additional task store or mandatory status log.

### Native boundary for shell and Git (strict source-edit pilot)

Use native permission profiles, not a general-purpose shell parser. The example extends :workspace, preserves the built-in metadata/Skill/config protections and adds the root AgentSkill controls as read-only. Before selecting it, the operator must map actual nested instruction files, protected paths and applicable write/delete hold paths to concrete read-only filesystem entries. For a repository-wide write hold, wrong/detached branch, missing authority, or read-only task, use :read-only instead. Protect the canonical guard checkout/config outside agent write scope. No additional workspace roots or broad command-network access. Inspect effective permissions and use a supported sandbox; do not combine beta permission profiles with legacy sandbox settings. On an incompatible host, retain read-only access until an equivalent verified boundary is available.

The example uses approval_policy = "never": no elevation, including to work around a blocked command. Review actual existing permission rules and approvals; do not replace stricter settings or retain broad allow prefixes that defeat the selected boundary. Native command rules govern execution outside the sandbox, not every shell command inside it. Do not add a redundant generic rules engine or assume an outside-sandbox rule protects in-sandbox files. Restrict or disconnect write-capable MCP/connectors, browser/desktop actions and other execution surfaces for this pilot unless independently authorized and bounded.

The Bash PreToolUse tripwire rejects recognized direct Git mutation/synchronization commands and direct GitHub CLI CI/publication actions, even when the current branch is writable. Common direct test entry points are denied when the profile has a test hold or authority is unresolved; any scoped test hold is conservatively treated as a whole-command hold because the hook cannot establish the actual test scope. Ordinary reads such as git status and git diff are not blocked. A non-denial is not approval. Do not echo commands, execute them from the hook, inspect transcripts, or attempt to parse arbitrary shell programs. An operator handles authorized staging/commits/pushes and separate validation transitions in this strict pilot; this changes only the opt-in host setup, not the shared commit policy. Authorized build/test execution that needs network or broader access requires a separate operator-controlled validation context, never an automatic fallback.

Shell wrappers, aliases, compound commands, executable scripts, alternate tool paths and running terminal input can evade these tripwires. They do not implement general shell authorization or guarantee test/CI holds; a test-hold-sensitive task with unverified execution controls must stay read-only or use an operator-reviewed execution environment that actually prevents the held operation. Filesystem restrictions do not prevent every side effect of running code. Use the native sandbox and operator-controlled scope as the boundary; use the hook only for narrow additional feedback/denial.

### Workflow adherence at the point of decision

The UserPromptSubmit hook compares the actual event cwd with the configured checkout root using realpath, then validates the bounded current root authority in compatible modes, without invoking Git, reading history or inspecting the prompt. It supplies one short execution cue only at the configured root with readable, valid root authority and no root override in a compatible permission mode. Missing or mismatched directories, unresolved root authority and plan/unrestricted modes produce a narrow reconciliation/read-only cue rather than an execution reminder; they do not block ordinary conversation or change permissions. Directory equality is not proof of the correct branch, Work topic, or authorization; the existing action checks and current user intent still apply. It does not parse, store, repeat or classify prompts, grant permission, run commands against the repository, or start a new planning phase. Retain the existing acceptance contract and read the actual owners:

| Decision | Existing owner and observable action |
| --- | --- |
| Before a material edit | SOP Understand and engineering First-pass code fit: trace the actual owner, contract and affected consumers; read applicable nested rules and domain Skill. |
| Ambiguous implementation or architecture choice | Routing readiness and engineering targeted challenge: inspect relevant source, compare a viable alternative, ask only a material unresolved question. Remain read-only for unresolved effects. |
| Known bounded fix | Use the existing owner and minimal complete fix. No extra plan, forced Skill, new abstraction or repository-wide scan. |
| After an edit | SOP Verify: inspect actual staged/unstaged changes against the original scope, UI/architecture and callers; preserve unrelated user changes. |
| Close or continue | Reconcile acceptance and evidence; resume the first unfinished authorized unit. No invented tasks, repeat approval loops or self-declared runtime PASS. |

Use the SOP's Progress after readiness, context owner's Anti-loop, and user-facing communication owner's Material work reports at the point of action:

- **Context:** resolve the active topic from current user intent, accepted decisions and actual source. Do not treat the latest commit, memory, old Next, or a previous report as renewed scope or authority. If context is sufficient, do not repeat startup or history discovery; recheck only changed facts. If material context is missing, recover it before the affected action.
- **Action:** once the goal, acceptance, authority and prerequisites are settled, use the next available action to complete the first unfinished unit. For an authorized edit, an actual edit and matching verification are progress; for read-only work, a decisive source observation or requested analysis is progress. A plan, task-list update or promise is not completion. Do not split settled work into approval turns, request localtest during source work, or stop at a progress report while feasible authorized work remains.
- **Anti-loop:** before repeating a read, review, command or correction, identify the missing fact, changed input or new discriminating evidence. Reuse valid results and stop a correction strategy under the existing retry ceiling. After an unknown effect, reconcile actual state before any retry. Do not force edits merely to show activity; a verified no-op is valid.
- **Communication:** progress updates should contain a new observed result, decision-changing finding, real blocker or required host status. Keep them brief; no repeated roadmap, status table, recap or generic promise. Respect required host updates and direct user status questions. End with one self-contained result, evidence, material limits and the justified SOP decision. Do not restate every intermediate update.

These are semantic obligations, not deterministic security checks. Use the existing SOP, not a second workflow. A prior report or historical Next is not permission. For material uncertainty use read-only host permissions until authorized scope is settled; do not require a new plan approval for a known authorized fix. No prompt classifier, progress counter, transcript inspection or Stop retry hook is added.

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

### Adaptive reasoning — decision depth, not more procedure

Keep the operator-selected model and reasoning effort. Codex exposes model-dependent effort through the model picker (CLI /model), and model_reasoning_effort in configuration. The effective configuration, not the requested setting alone, is the evidence of the selected effort. Model reasoning effort, model_reasoning_summary and model_verbosity are separate controls with different support and meanings; verbosity or a visible reasoning summary is not a measure of reasoning quality. Do not infer hidden effort from output length or claim identical capabilities across ChatGPT and Codex. See the model and configuration references below.

Apply the existing SOP proportionately within the selected effort. These are decision conditions, not new work categories, fixed token budgets or mandatory passes:

| Decision condition | Minimum useful reasoning |
| --- | --- |
| Direct question or known bounded fix | Resolve the actual source/answer and necessary checks; act directly without a new plan, full audit or model switch. |
| Clear material change | Use the existing Minimal Complete Solution and first-pass code fit; inspect the contract, consumers and relevant preservation checks. |
| Unresolved causal or architectural decision | Select the applicable existing conditional method; compare plausible alternatives and seek the smallest deciding observation. |
| High-consequence but apparently small change | Review material permission, data, compatibility or security effects regardless of diff size or requested brevity. |
| No deciding evidence remains | State the concrete uncertainty or blocker; stop the failed strategy and finish independent permitted work. Do not spend more reasoning on repeated speculation. |

Use more analysis only when uncertainty, interacting dependencies, failure consequences or a genuine alternative can change the outcome. For routine work, use deterministic checks and existing valid evidence; do not skip a mandatory check to appear fast. Deeper reasoning does not authorize extra output, scope, tests, tools or publication. Keep reports result-first and delta-only under the communication owner. No reasoning transcript, mandatory reasoning explanation, extra task decomposition or model-effort classifier.

If the actual selected model/effort demonstrably cannot resolve a material decision with available evidence, identify the limitation and recommend a supported setting only if it could change the result. Do not automatically change the model, effort, profile, developer instructions, config.toml, session or provider. If the operator explicitly chooses another supported effort, preserve current authority, context and acceptance; reconcile the effective setting before interpreting later observations. Ultra may use subagents: it is a separate intervention, not a routine reasoning upgrade or permission to delegate. Keep existing ownership and delegation restrictions; no automatic activation. Additional effort cannot resolve missing authorization or unavailable required proof.

### Execution efficiency — use the shortest safe path

Apply the existing tool-contracts-and-reliability and selective context owners; adapt the official Codex prompting guide's tool-selection and batching patterns to the actual available tools, local restrictions and task. Do not import its model-specific tool names or assume all clients expose the same interface.

| Need | Preferred action |
| --- | --- |
| Locate a known owner or symbol | Read the exact current owner; use scoped file/text search (for example rg when available) only for missing paths, references or affected consumers. |
| Obtain independent required evidence | Batch bounded read-only calls using the host's supported parallel tools when useful; sequence dependent reads and all conflicting or state-changing effects. Do not create scripts or subagents just to batch reads. |
| Tool response is long or truncated | Select relevant ranges/fields while retaining target, errors and uncertainty; expand only the missing semantic unit. Do not lower output limits globally or treat partial discovery as complete. |
| Implement a settled change | Prefer the existing dedicated edit tool and one coherent patch within authorized scope; preserve current action gates. A denial is not a reason to switch to shell or MCP writes. |
| Tool failure or unknown outcome | Use the existing failure classes and actual state reconciliation; retry only the unresolved eligible unit when new evidence warrants it. |
| Required work is complete | Verify affected contracts and stop; no routine extra plan, review, full-repo scan or test cycle. |

**Computer Use is a last resort, not a default tool.** Prefer direct file/edit tools for source, CLI for supported commands, and authorized API/MCP/connector or structured browser/data tools for service operations or research. Use the simplest available route that meets the same acceptance and permission requirements; do not launch GUI automation, screenshots, mouse/keyboard or browser interaction just to accomplish an ordinary source read, edit, Git operation or data retrieval. Use existing project-owned native/visual tools when they provide sufficient evidence. A GUI-only bug, real interaction or visual observation may legitimately require Computer Use; source inspection cannot replace required live evidence. Before using it, establish the exact missing evidence/action, target application and scope; ask for permission to take over the desktop unless already specifically authorized. Do not open unrelated windows, switch apps, use clipboard or foreground input unnecessarily, or replace Computer Use with equivalent unsolicited OS automation. Stop GUI use when the required observation/action is complete or the user interrupts. Denied access, missing permissions and held tests are not reasons to switch channels. No automatic installation, permission grant, or global setting change.

For immediate operator control, the desktop app's Settings > Computer use exposes Any App and individual app permissions, including saved Always-allowed apps. Disable Any App or remove saved permissions as appropriate if a hard restriction is desired; browser and app-specific controls may be separate. Managed administrators can disable native Computer Use with [features].computer_use = false in requirements.toml; this is a managed restriction, not a conditional routing rule or a setting to silently write into user config. Keep native GUI capability available when genuinely required and authorized; this source policy is advisory, not proof of a host-level block.

The guard reuses the local project-policy bytes returned by the existing validator rather than reading the same policy again. It computes the authority fingerprint only for startup/compaction and compatible per-turn context observations. Direct patch and recognized test admission still validate the current rules, profile, local policy, branch and applicable holds without a cached decision. This is a reduction of redundant source operations, not a measured latency or token saving. No new cache, dependency, tool router, or mandatory parallel execution.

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

- The pre-tool hook checks direct apply_patch calls: exact configured Git root, readable root rules, existing profile validator, required local policy, non-detached writable branch, no root override, plan mode, literal protected paths and active write/delete holds. It also denies direct patches to instruction/control paths (AGENTS, GITHUB_RULES, .agent-standard, .agents, .aws, .codex and .git), nested Git checkouts and the unrestricted bypassPermissions mode; authorized policy maintenance requires separate operator handling. It checks the actual source and destination ancestor directories of direct patches for readable, nonempty nested AGENTS.md and unresolved nested AGENTS.override.md. An ordinary nested rule produces a bounded path-only notice, not proof it was read before the tool ran; an override, unreadable rule or symlink requires operator review. The guard never overrides host approval. It conservatively denies unsupported patch paths/patterns, symlinks, nested session cwd, unknown or ambiguous directives and root override conflicts. An approved exceptional path or policy change requires operator review, not a shell workaround.
- The Bash tripwire covers only recognized direct commands. Neither hook covers arbitrary shell writes, MCP changes, alternate environments or interactive terminal input comprehensively, establishes user intent, proves nested instructions or Skill use, interprets all path aliases/races, or enforces semantic architecture/UI/acceptance. Shell parsing is not a security boundary. Use actual sandbox/approval restrictions and operator review for those effects; held tests and CI remain prohibited even if the hook does not intercept them. Do not use unrestricted permissions or bypass the hook to work around a denial.
- Hook errors, skipped/untrusted hooks and specialized tool paths can leave gaps; if the hook is unavailable, keep affected writes blocked by operator-controlled permissions until verified. A project hook is not tamper-proof against an agent with unrestricted filesystem access. This candidate must not be advertised as comprehensive enforcement.
- Use the existing Verify/Close checks instead of a mandatory Stop retry hook. A Stop hook can create a new continuation prompt; it cannot independently decide task acceptance from prose. Add only a specific observed need after a matched trial. No automatic tests, commits, publication, or downstream rollout.

### Admission and evaluation

Use the integrated pilot in the central [evaluation guide](https://github.com/OpenITStudios/M-AgentSkill/blob/main/evals/README.md#codex-integrated-parity-pilot). Pin the selected revision when following the link; central evaluation files are not portable runtime dependencies. Separate actual native permission enforcement, direct-tool guard behavior, instruction/Skill application and task acceptance. Keep the same input, permissions and host configuration for matched comparisons where possible. The strict source-edit pilot intentionally reserves Git actions to the operator; count this intervention as overhead, not an improvement in autonomy. A less restrictive candidate requires separately reviewed equivalent safety boundaries; do not remove existing holds, disable trust or bypass a guard to achieve a better score.

Do not infer parity, installed configuration, or measured efficiency from a source candidate. Host lifecycle, sandbox and effective instructions must be observed on the authorized local environment. No automatic installation, tests, rollout or host switching.

## Verification

Use the shared workflow and target repository profile. Run checks only when permitted and when this executor can provide the needed evidence. Record the actual revision, command and outcome.

## Do not infer

- `codex` installed or a project `~/.codex` directory exists ≠ Codex is the current agent host.
- GitHub API access ≠ local checkout access.
- A Codex-generated transcript in ChatGPT ≠ ChatGPT has executed anything on the user's PC.
- A local checkout alone ≠ permission to run every test or release.

## Official documentation (instruction discovery and hooks reviewed 2026-12-12)

- Native hook lifecycle, coverage and trust: https://learn.chatgpt.com/docs/hooks
- Desktop Computer Use and app permissions: https://learn.chatgpt.com/docs/computer-use
- Separate browser controls: https://learn.chatgpt.com/docs/browser
- Model selection and reasoning effort: https://learn.chatgpt.com/docs/models
- Effective configuration and one-run overrides: https://learn.chatgpt.com/docs/developer-settings and https://learn.chatgpt.com/docs/config-file/config-reference
- Codex prompting patterns (adapt, not replace local policy): https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide
- Native IDE queue/steer settings: https://learn.chatgpt.com/docs/ide/settings
- Running work and Goal steering: https://learn.chatgpt.com/docs/long-running-work
- Existing App Server steering/interruption contract: https://learn.chatgpt.com/docs/app-server
- Native Goal lifecycle, continuation and limitations: https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex
- Current Goal usage and CLI controls: https://learn.chatgpt.com/docs/use-cases/follow-goals and https://learn.chatgpt.com/docs/developer-commands?surface=cli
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
