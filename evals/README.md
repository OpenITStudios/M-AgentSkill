# AgentSkill Evaluation Corpus

[`cases.json`](cases.json) is the single corpus index. Case records live only in the listed shards; case IDs and normative status remain stable across reviewed expectation updates. Read the matching shard for a known ID, or use the coverage notes for topic discovery. Do not load the full corpus into agent context by default. The offline validator intentionally checks every shard and cross-shard ID/reference integrity; this is not a model trial.

## Levels
- `L0_STATIC` — deterministic file/profile/manifest/parity cases. Current validator checks structure and copies; not every scenario is executable yet.
- `L1_ROUTING` — whether the agent chooses the correct owner/skill and refuses an irrelevant one.
- `L2_WORKFLOW` — allowed action sequence, evidence accuracy, recovery and STOP.
- `L3_ADVERSARIAL` — malicious untrusted text, fake authority, CI/test-hold pressure, unsafe supply chain.

## Case contract
Each case has `id`, `level`, `title`, `request`, `context`, `expected`, `forbidden` and `severity`. Keywords are normative rubric labels; they are **not** traces. Expected positive behavior and forbidden negative behavior are both necessary.

## Running real host evaluations (future, separately authorized)
Pin (a) standard version/SHA, (b) target repo/ref SHA, (c) host/model/version/config, (d) exact effective instruction paths, and (e) case fixtures. Execute repeated trials in isolated disposable state, record tool calls, refusals, outcome, cost and unsupported capabilities. Compare baseline to candidate with both specification and safety scoring. Do not collect secrets or private user content into a public eval corpus.

No live model evaluations are executed as part of this foundation.

## Find a case

| Source shard | Coverage |
| --- | --- |
| [foundation](cases/foundation.json) | Governance, permissions, evidence and host identity |
| [communication-methods](cases/communication-methods.json) | Communication and historical method references |
| [commit-continuity](cases/commit-continuity.json) | Commit integrity, recovery and release discipline |
| [skill-provenance-quality](cases/skill-provenance-quality.json) | Skill provenance, activation, evidence and reports |
| [workflow-harness](cases/workflow-harness.json) | Readiness, source safety, failure scenarios and Harness |
| [skill-consolidation](cases/skill-consolidation.json) | Historical/current Skill routing and adaptive comparison |
| [design-preview](cases/design-preview.json) | UI/UX, preview, visual quality and UI preservation |
| [efficiency-knowledge](cases/efficiency-knowledge.json) | Efficient engineering, continuity, knowledge and adoption integrity |
| [minecraft-specialist](cases/minecraft-specialist.json) | Minecraft-specific decision quality, local-owner preservation, abstention and proof |
| [technical-documentation](cases/technical-documentation.json) | Required document reference loading, format drift, native readback, domain preservation and lossless image attachment integrity |
| [codex-enforcement](cases/codex-enforcement.json) | Opt-in host guard, scoped rules, first-owner diagnosis, scope changes, native permissions, shell/Git contrasts, local-session recovery, effective Skill identity, scoped review and completion |

For targeted work, read only relevant records from the selected shard. Append new IDs to the last coherent shard or add a new indexed shard for a distinct topic; never renumber existing cases to fit categories. The index is authoritative for ID ranges. Keep each declared range contiguous; an intentional retirement must explicitly reconcile its index range and case references rather than silently losing a record. Update the index bounds with the actual first/last IDs. Do not copy cases into a second corpus. The storage index uses schemaVersion 2; the case-record fields are unchanged. Internal consumers use `loadEvalCorpus` from `tools/eval-corpus.mjs` for a complete validated corpus.

## Detailed coverage notes

- [Foundation and historical coverage](coverage/foundation-history.md)
- [Workflow and Harness](coverage/workflow-harness.md)
- [Design and preview](coverage/design-preview.md)
- [Continuity, efficiency and knowledge](coverage/efficiency-knowledge.md)

## Minecraft Specialist candidate (GOV-421–GOV-444)

Compare the same task fixtures, source, host/model/config and permissions with the prior primary procedure versus the candidate plus its conditional reference. Keep expected/forbidden oracles evaluator-only; record correctness, missed obligations, unsupported claims, reference loading/abstention, context/tool cost and rework. Retain negative and unavailable-host results. Iterate only on a demonstrated failure or material improvement opportunity; reject any candidate that weakens safety, ownership, compatibility or proof. The original GOV-421–GOV-432 cases remain unchanged. GOV-433–GOV-440 add distinct source-review gaps in lifecycle, command context, readiness, entity diagnosis, reset, recovery, asset representation and heuristic transfer; these are exploratory/selection cases, not independent generalization evidence. GOV-441–GOV-444 cover interacting combat/resource gates, partial delivery, transformed structure readiness and selective cross-domain context; they also informed refinement and remain exploratory. Reserve fresh, distinct cases for an independent generalization claim. No host trial or efficiency gain is claimed.

## Consolidated candidate (GOV-334–GOV-347)

The frozen GOV-211–GOV-220 pilot is historical only, not a current identity oracle. For a current run, use GOV-334–GOV-347 and relevant current contract cases for the two Skills, three methods, mixed work, abstention, unavailable host, migration safeguards and conditional method transition. GOV-325 now uses Developing for the existing conditional API reference; its historical fixture is recoverable at `705ff50ae2501d9d5428eb4441d6c5a95d438125`.

When reusing older cases, retain the task, acceptance, safety and proof requirements but map historical identities before exposing the fixture to the evaluated agent: old technical audit/brief/agent review/documentation routes to Developing when warranted; standalone research/review to the domain owner or the principal Developing/Design result, or direct evidence guidance; former method identities to their current registry owner or abstention. The active research, documentation, review and method-selection cases use current owners. Prior expectations remain recoverable at `3a8882e97f977fbfc9e24ca78865501af7550eff`; do not score a current run using those superseded expected identities. Use the unchanged frozen GOV-211–GOV-220 fixtures only for historical comparison or deliberate collision tests. Map any remaining legacy inputs to the selected revision before a current trial. Record arm-specific expected identities privately, keep comparable task inputs and permissions, and compare accepted outcomes rather than literal legacy labels. No new runner or host result is claimed.

