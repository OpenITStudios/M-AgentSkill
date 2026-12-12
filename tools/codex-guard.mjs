// Optional Codex local-host hook. Run from a separately reviewed canonical checkout.
import { execFileSync } from 'node:child_process';
import { readFile, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensure, ensureRegularPortableFile, pathExists, sha256, decodeUtf8 } from './standard-common.mjs';
import { validateProfile, validateLocalProjectPolicy } from './standard-profile.mjs';

const profilePath = '.agent-standard/profile.json';
const policyPath = '.agent-standard/project-policy.md';
const required = ['AGENTS.md', 'GITHUB_RULES.md', profilePath, '.agent-standard/core/INDEX.md'];
const deny = reason => ({ hookSpecificOutput: { hookEventName: 'PreToolUse',
  permissionDecision: 'deny', permissionDecisionReason: reason } });
// GUI interaction is a last resort on every Codex task, including non-repo work.
const computerUseCue = 'Prefer sufficient authorized file, CLI, API or MCP tools. Use Computer Use or GUI automation only for a required interaction or observation without a practical authorized alternative; obtain approval before taking over the desktop unless already specifically authorized. Never bypass denied access or held tests.';
const context = (hookEventName, additionalContext) => ({ hookSpecificOutput: {
  hookEventName, additionalContext: ['SessionStart', 'UserPromptSubmit'].includes(hookEventName)
    ? computerUseCue + '\n\n' + additionalContext : additionalContext } });

// A small per-turn cue, not a task classifier or a second SOP.
const turnCue = 'Repository work: recover topic, goal, acceptance and current authority. For a new/resumed local continuation without current freshness evidence, after external work or a cross-surface handoff, verify the live selected remote ref, local HEAD/worktree and full relevant change coverage using the core context/commit owners before affected continuation; cached refs are not current proof. Matched metadata does not establish context readiness; apply the core readiness decision before affected work. Apply latest received corrections before the next affected action; preserve unchanged decisions and reconcile unknown effects. Read applicable rules, first responsible owner, contracts and consumers; use relevant Skill or abstain. Once ready, execute the first unfinished authorized unit now; no duplicate approval. Every action advances acceptance or resolves a gap; repeat checks only for a changed fact or unresolved gap. Report new results or real blockers, not repeated plans. Discussion stays read-only. Preserve architecture/UI/holds and unrelated edits; prefer reuse. Verify Specification and Standards; correct required defects with evidence. Finish feasible work; held proof is not PASS. STOP at accepted scope. Historical Next or persistent Goal is not permission. Do not auto-start or resume goals; stop revoked or blocked actions. interruption is not rollback. Other questions: answer directly.';

function git(cwd, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')));
  env.GIT_OPTIONAL_LOCKS = '0';
  return execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd, env, encoding: 'utf8', timeout: 3000,
    stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// Startup-only observation; never expose filenames, file contents, or transcript data.
// A failed/large status read is UNKNOWN, never a clean worktree.
function worktreeState(root) {
  try {
    return git(root, 'status', '--porcelain=v1', '-z', '--untracked-files=normal', '--ignore-submodules=none')
      ? 'CHANGES_PRESENT' : 'CLEAN';
  } catch {
    return 'UNKNOWN';
  }
}

function recoveryCue(source) {
  if (source === 'resume' || source === 'compact' || source === 'fork') {
    return 'Resume/fork/compaction: recover Work topic, acceptance, latest user corrections, non-goals, holds, unresolved unit and proof ceiling from current conversation/checkpoint. Compare prior HEAD and actual worktree; reconcile changed source and unknown effects. Reread lost required source, not just its hash. Reuse valid facts; use branch-scoped history only for material gaps. Never replay writes from a summary.';
  }
  return 'New/cleared/unknown session: do not assume the latest commit or another session identifies the requested topic. Resolve it from the user request and current context. For missing decisions, read existing status/source and the recovery policy; ask only if consequential ambiguity remains.';
}

function canonicalLayout(profile) {
  return ['OpenITStudios/M-AgentSkill', 'OpenITStudios/AgentSkill'].includes(profile.repository);
}

function hostAdapterCue(profile) {
  const path = canonicalLayout(profile) ? 'docs/adapters/codex-cli.md' : '.agent-standard/adapters/codex-cli.md';
  return 'Codex-specific controls (Goal, steering, effort, tool recovery): read only the relevant section of ' + path + ' when needed; verify it exists. No automatic activation or full adapter reload.';
}

// Report expected source locations once at startup, not a Skill inventory or router.
// A regular file's existence is not content validity, host advertisement or activation.
async function knowledgeCue(root, profile) {
  const canonical = canonicalLayout(profile);
  const prefix = canonical ? 'skills/core' : '.agents/skills';
  const registry = canonical ? 'registry/methods.json' : '.agent-standard/methods.json';
  const paths = [prefix + '/oits-developing/SKILL.md', prefix + '/oits-design/SKILL.md', registry];
  const labels = await Promise.all(paths.map(async path => {
    try {
      await ensureRegularPortableFile(root, path);
      return path + ' (present)';
    } catch {
      return path + ' (not verified)';
    }
  }));
  return 'Knowledge source paths, not host activation: ' + labels.join('; ') +
    '. Select only relevant owner/reference; check effective Skill identity. ' +
    (canonical ? 'Canonical skills/core is source guidance, not native repository Skill discovery. ' : '') +
    'Do not install or substitute an unavailable Skill automatically.';
}

// Compare actual working-tree authority bytes across observations, not cached
// model context. No session storage; a digest is not a read/authorization receipt.
async function readAuthority(root, includeDigest = false) {
  // Independent read-only checks may overlap; retain the declared path order
  // for the fingerprint and require every check to succeed before admission.
  const files = Object.fromEntries(await Promise.all(required.map(async path => {
    await ensureRegularPortableFile(root, path);
    const bytes = await readFile(join(root, path));
    ensure(decodeUtf8(bytes, path).trim(), 'Required instruction file is empty: ' + path);
    return [path, bytes];
  })));
  let profile;
  try { profile = JSON.parse(decodeUtf8(files[profilePath], profilePath)); }
  catch { throw new Error('Invalid JSON: ' + profilePath); }
  validateProfile(profile);
  const localPolicyBytes = await validateLocalProjectPolicy(root, profile);
  const localPolicy = localPolicyBytes !== null;
  const override = Boolean(await pathExists(join(root, 'AGENTS.override.md')));
  // Action admission still validates current bytes, but only context events
  // consume a digest. Never cache an earlier decision or reread the policy.
  let authorityDigest;
  if (includeDigest) {
    if (localPolicy) files[policyPath] = localPolicyBytes;
    authorityDigest = sha256(JSON.stringify(Object.entries(files).map(([path, bytes]) => [path, sha256(bytes)])));
  }
  return { profile, localPolicy, override, authorityDigest };
}

function authorityCue(s) {
  return 'Root authority SHA-256: ' + s.authorityDigest +
    '. Compare the previous observation; reread changed or lost required rules. Equality does not prove loading or unchanged nested/global rules, core owners or Skills. Verify the selected branch and current authority before each affected action.';
}

function startupExecutionCue(s, mode) {
  if (s.override || s.cwd !== s.root || s.branch === 'HEAD' ||
      !s.profile.branchPolicy.writableBranches.includes(s.branch) ||
      mode === 'plan' || mode === 'bypassPermissions') {
    return 'Current checkout/branch, override or mode is not eligible for guarded edits. Reconcile the exact affected authority; keep affected actions read-only. No mode change or workaround.';
  }
  return turnCue;
}

async function inspect(event, expectedRoot) {
  ensure(typeof event.cwd === 'string' && typeof expectedRoot === 'string' && expectedRoot.length > 0,
    'Explicit project root and event cwd required.');
  const cwd = await realpath(event.cwd);
  const root = await realpath(git(cwd, 'rev-parse', '--show-toplevel'));
  ensure(root === await realpath(expectedRoot), 'Session is not the explicitly configured checkout.');
  const head = git(root, 'rev-parse', '--verify', 'HEAD');
  // Detached HEAD is inspectable but never eligible for direct patches.
  const branch = git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  return { root, cwd, head, branch, ...await readAuthority(root, event.hook_event_name === 'SessionStart') };
}

function assertLiteralPath(path) {
  // Deliberately small subset: no patterns, drive paths, traversal, aliases or ambiguous whitespace.
  ensure(typeof path === 'string' && path === path.trim() &&
    /^[A-Za-z0-9_. /-]+$/.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..' &&
      part === part.trim() && !part.endsWith('.')), 'Unsupported patch/policy path; operator review required.');
  return path.toLowerCase();
}

function intersects(left, right) {
  return left === right || left.startsWith(right + '/') || right.startsWith(left + '/');
}

async function patchTargets(command, root) {
  ensure(typeof command === 'string', 'Missing direct patch command.');
  const lines = command.trimEnd().split(/\r?\n/);
  ensure(lines.shift() === '*** Begin Patch' && lines.pop() === '*** End Patch',
    'Unsupported patch envelope.');
  const targets = [];
  let operation;
  for (const line of lines) {
    ensure(!line.startsWith(' ') || !line.trimStart().startsWith('*** '), 'Ambiguous patch marker.');
    const header = /^\*\*\* (Add File|Update File|Delete File|Move to): (.+)$/.exec(line);
    if (header) {
      const [, action, name] = header;
      if (action === 'Move to') ensure(operation === 'Update File' && targets.length && !targets.at(-1).deletion, 'Unexpected move header.');
      else operation = action;
      const key = assertLiteralPath(name);
      // Direct-patch endpoints are files, not overlapping paths or a sequence
      // of operations on the same path. Reject ambiguous/colliding batches.
      ensure(!targets.some(target => intersects(target.key, key)), 'Overlapping patch endpoints require operator review.');
      const parts = name.split('/');
      let cursor = root, endpoint = null;
      for (let i = 0; i < parts.length; i++) {
        cursor = join(cursor, parts[i]);
        const state = await pathExists(cursor);
        if (!state) break;
        ensure(!state.isSymbolicLink(), 'Symlinked patch path requires operator review.');
        if (i === parts.length - 1) endpoint = state;
        else ensure(state.isDirectory(), 'Invalid patch ancestor; operator review required.');
      }
      if (action === 'Add File' || action === 'Move to') {
        ensure(!endpoint, 'Patch destination already exists; operator review required.');
      } else {
        ensure(endpoint && endpoint.isFile(), 'Existing regular patch source required.');
        ensure(endpoint.nlink === 1, 'Shared hard-linked patch source requires operator review.');
      }
      targets.push({ name, key, deletion: action === 'Delete File' });
      if (action === 'Move to') { targets.at(-2).deletion = true; operation = 'Move to'; }
    } else {
      ensure(operation && (line === '*** End of File' || line.startsWith('@@') ||
        /^[ +-]/.test(line) || line === ''), 'Unsupported patch directive.');
    }
  }
  ensure(targets.length > 0, 'No direct patch targets identified.');
  return targets;
}

// Check only ancestors of actual patch endpoints (including both ends of moves).
// Presence/readability is not model loading or semantic compliance.
async function scopedInstructions(root, targets) {
  const visited = new Set(), rules = [];
  for (const { name } of targets) {
    const parts = name.split('/').slice(0, -1);
    for (let depth = 1; depth <= parts.length; depth++) {
      const dir = parts.slice(0, depth).join('/');
      if (visited.has(dir)) continue;
      visited.add(dir);
      const state = await pathExists(join(root, dir));
      if (!state) break;
      ensure(state.isDirectory() && !state.isSymbolicLink(), 'Invalid patch ancestor; operator review required.');
      ensure(!(await pathExists(join(root, dir, '.git'))), 'Nested Git checkout; separate operator review required.');
      const override = dir + '/AGENTS.override.md';
      ensure(!(await pathExists(join(root, override))), 'Nested AGENTS.override.md requires operator review: ' + override);
      const rule = dir + '/AGENTS.md';
      if (!(await pathExists(join(root, rule)))) continue;
      await ensureRegularPortableFile(root, rule);
      ensure(decodeUtf8(await readFile(join(root, rule)), rule).trim(), 'Empty scoped instruction: ' + rule);
      rules.push(rule);
    }
  }
  return rules;
}

// Targeted direct-command tripwires, not a shell parser or a command allowlist.
// Never execute, rewrite, log, or interpolate the supplied command.
async function shellTripwire(event, expectedRoot) {
  const command = event.tool_input?.command;
  if (typeof command !== 'string') return deny('OITS Codex guard: unknown Bash command input; operator review required.');
  const text = command.trimStart();
  // Exact read-only forms for repository identity/config inspection.
  if (/^git(?:\.exe)?[ \t]+(?:remote(?:[ \t]+-v)?|config[ \t]+(?:--get|--get-all)[ \t]+[A-Za-z0-9_.-]+|tag[ \t]+--list|worktree[ \t]+list|stash[ \t]+list)[ \t]*$/i.test(text.trimEnd())) return {};
  // Strict source-edit pilot: Git metadata/publication is operator-owned.
  if (/^git(?:\.exe)?[ \t]+(?:add|commit|push|switch|checkout|merge|rebase|reset|clean|restore|tag|update-ref|symbolic-ref|worktree|stash|cherry-pick|revert|am|apply|config|remote|fetch|pull|gc|prune)(?=\s|$)/i.test(text) ||
      /^git(?:\.exe)?[ \t]+branch[ \t]+(?!--(?:show-current|list|all|remotes)(?:\s|$)|-[alr](?:\s|$))\S/i.test(text)) {
    return deny('OITS source-edit pilot: Git mutation or synchronization requires separate operator handling.');
  }
  if (/^gh(?:\.exe)?[ \t]+(?:workflow[ \t]+(?:run|enable|disable)|run[ \t]+(?:rerun|cancel|delete)|release[ \t]+(?:create|edit|delete|upload)|pr[ \t]+(?:create|merge|close))(?=\s|$)/i.test(text)) {
    return deny('OITS source-edit pilot: CI, release or publication action requires separate operator handling.');
  }
  // Only recognized test entry points. A wrapper, script, alias or other runner can escape detection.
  if (!/^(?:(?:npm|pnpm|yarn|bun|cargo|go|dotnet|mvn|gradle)(?:\.cmd|\.exe)?[ \t]+(?:test|(?:run[ \t]+test(?:[:_-][\w-]+)?))(?=\s|$)|(?:pytest|ctest|vitest|jest)(?:\.exe)?(?=\s|$)|(?:node(?:\.exe)?[ \t]+--test|python(?:3|\.exe)?[ \t]+-m[ \t]+(?:pytest|unittest))(?=\s|$))/i.test(text)) return {};
  try {
    const s = await inspect(event, expectedRoot);
    const p = s.profile;
    ensure(!s.override && s.branch !== 'HEAD' && p.branchPolicy.writableBranches.includes(s.branch),
      'Test target or instruction authority unresolved.');
    ensure(event.permission_mode !== 'plan' && event.permission_mode !== 'bypassPermissions', 'Plan or unrestricted mode does not authorize guarded tests.');
    ensure(p.executionPolicy.tests !== 'on_hold' && !p.holds.some(h => h.blockedActions.includes('test')),
      'Active test hold: direct test entry point denied.');
    return context('PreToolUse', 'Recognized test command: verify explicit task authority, actual target/cwd and applicable test policy before running. No permission is granted by this notice.');
  } catch (error) {
    return deny('OITS Codex guard: ' + (error?.message || 'test admission failed'));
  }
}

// Bind the per-turn cue to its configured checkout without scanning Git history or
// reading the prompt. Directory equality is a context hint, not branch/authority proof.
async function promptContext(event, expectedRoot) {
  let verifiedRoot;
  try {
    if (typeof event.cwd === 'string' && event.cwd.length &&
        typeof expectedRoot === 'string' && expectedRoot.length) {
      const cwd = await realpath(event.cwd);
      const configuredRoot = await realpath(expectedRoot);
      if (cwd === configuredRoot) verifiedRoot = configuredRoot;
    }
  } catch {
    // An unavailable path cannot establish continuity.
  }
  if (!verifiedRoot) return context('UserPromptSubmit',
    'OITS context: session directory is not the verified configured checkout root. For repository work, resolve the intended target, current branch and rules before acting; do not carry over write authority or bypass the guard. Other questions: answer directly.');
  if (event.permission_mode === 'plan' || event.permission_mode === 'bypassPermissions') {
    return context('UserPromptSubmit',
      'OITS context: plan or unrestricted mode is not eligible for guarded edits or tests. Keep affected actions read-only; resolve the current topic, acceptance and authority, use relevant evidence and report only new results or real blockers. No automatic mode change or escalation.');
  }
  try {
    // Read the same canonical directory that passed the comparison.
    const s = await readAuthority(verifiedRoot, true);
    if (s.override) return context('UserPromptSubmit',
      'OITS context: root AGENTS.override.md requires operator review. Keep affected actions read-only; other questions: answer directly.');
    return context('UserPromptSubmit', [authorityCue(s), turnCue, hostAdapterCue(s.profile)].join('\n\n'));
  } catch {
    return context('UserPromptSubmit',
      'OITS context: required root authority could not be verified. Read-only diagnosis for affected repository work; resolve the current rules before edits or tests. Other questions: answer directly.');
  }
}

export async function evaluateHook(event, expectedRoot) {
  if (event?.hook_event_name === 'PreToolUse' && event.tool_name === 'Bash') return shellTripwire(event, expectedRoot);
  // Do not inspect, classify, echo or retain the user's prompt.
  if (event?.hook_event_name === 'UserPromptSubmit') return promptContext(event, expectedRoot);
  if (event?.hook_event_name !== 'SessionStart' &&
      !(event?.hook_event_name === 'PreToolUse' && event.tool_name === 'apply_patch')) return {};
  const patch = event.hook_event_name === 'PreToolUse';
  try {
    const s = await inspect(event, expectedRoot);
    const p = s.profile;
    if (!patch) {
      return context('SessionStart', [
        'OITS Codex startup (source snapshot, not permission or proof): ' + p.repository +
          ' / ' + s.branch + ' / ' + s.head,
        'Required root files were readable. Read actual AGENTS.md, GITHUB_RULES.md, ' + profilePath +
          ', .agent-standard/core/INDEX.md' + (s.localPolicy ? ', and ' + policyPath : '') +
          '. Read target-path rules and relevant owner contracts; do not infer model loading from this snapshot.',
        'CI=' + p.executionPolicy.ci + '; tests=' + p.executionPolicy.tests +
          '; active hold count=' + p.holds.length + '; protected path count=' + p.protectedPaths.length +
          '. Read actual profile for all restrictions.',
        s.override ? 'Root AGENTS.override.md exists: direct patch is blocked pending operator review.' : '',
        event.permission_mode === 'bypassPermissions' ? 'Unrestricted mode is incompatible with this guarded pilot; use operator-controlled permissions before editing.' : '',
        'Worktree snapshot: ' + worktreeState(s.root) + '. Local snapshot only; live remote freshness NOT_CHECKED. After external work, reconcile the current remote ref and local state before affected continuation. Inspect actual staged/unstaged/untracked changes when relevant; never attribute existing changes to yourself or revert them without authority.',
        authorityCue(s),
        startupExecutionCue(s, event.permission_mode),
        recoveryCue(event.source),
        hostAdapterCue(p),
        await knowledgeCue(s.root, p)
      ].filter(Boolean).join('\n\n'));
    }
    ensure(!s.override, 'Root AGENTS.override.md requires operator review.');
    ensure(s.branch !== 'HEAD' && p.branchPolicy.writableBranches.includes(s.branch), 'Current branch is not writable.');
    ensure(event.permission_mode !== 'plan' && event.permission_mode !== 'bypassPermissions', 'Plan or unrestricted mode does not authorize guarded patches.');
    // Cwd in the hook payload is the session cwd; do not guess nested patch bases.
    ensure(s.cwd === s.root, 'Guarded direct patches require a session opened at the configured repository root.');
    const targets = await patchTargets(event.tool_input?.command, s.root);
    const protectedPaths = p.protectedPaths.map(assertLiteralPath);
    for (const target of targets) {
      // The model may not modify the controls that determine its own admission.
      ensure(!target.key.split('/').some(part => ['.git', '.agents', '.aws', '.codex', '.agent-standard', 'agents.md', 'agents.override.md', 'github_rules.md'].includes(part)),
        'Instruction/control path: separate operator review required.');
      ensure(!protectedPaths.some(path => intersects(path, target.key)), 'Protected path: direct patch denied.');
      for (const hold of p.holds) {
        if (!hold.blockedActions.includes('write') && !(target.deletion && hold.blockedActions.includes('delete'))) continue;
        const paths = hold.paths.map(assertLiteralPath);
        ensure(paths.length && !paths.some(path => intersects(path, target.key)), 'Active write/delete hold: direct patch denied.');
      }
    }
    const rules = await scopedInstructions(s.root, targets);
    // No allow override: the host must still apply its own permission and sandbox checks.
    // Additional context is feedback, not proof of a read before this pending patch.
    return rules.length ? context('PreToolUse',
      'Scoped rules exist for this patch: ' + rules.slice(0, 12).join(', ') +
      (rules.length > 12 ? ' (additional scoped paths exist; inspect target ancestors)' : '') +
      '. Confirm actual instructions were read and applied; review affected diff before further changes or completion. This notice is not a read receipt.') : {};
  } catch (error) {
    const reason = 'OITS Codex guard: ' + (error?.message || 'inspection failed');
    return patch ? deny(reason) : context('SessionStart', reason + '. Read-only diagnosis only; do not work around missing authority.');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let event;
  try {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    event = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    process.stdout.write(JSON.stringify(await evaluateHook(event, process.argv[2])) + '\n');
  } catch {
    // Invalid input cannot reliably identify the event; exit 2 blocks supported
    // PreToolUse calls, but other failures or unsupported paths may fail open.
    process.stderr.write('OITS Codex guard: invalid hook input or handler failure.\n');
    process.exitCode = 2;
  }
}
