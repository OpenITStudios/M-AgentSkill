// Optional Codex local-host hook. Run from a separately reviewed canonical checkout.
import { execFileSync } from 'node:child_process';
import { readFile, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensure, ensureRegularPortableFile, pathExists } from './standard-common.mjs';
import { validateProfile, validateLocalProjectPolicy } from './standard-profile.mjs';

const profilePath = '.agent-standard/profile.json';
const policyPath = '.agent-standard/project-policy.md';
const required = ['AGENTS.md', 'GITHUB_RULES.md', profilePath, '.agent-standard/core/INDEX.md'];
const deny = reason => ({ hookSpecificOutput: { hookEventName: 'PreToolUse',
  permissionDecision: 'deny', permissionDecisionReason: reason } });
const context = (hookEventName, additionalContext) => ({ hookSpecificOutput: {
  hookEventName, additionalContext } });

// A small per-turn cue, not a task classifier or a second SOP.
const turnCue = 'For repository work only: recover the current user goal and authority; reuse the existing acceptance contract and first responsible owner. Before edits read applicable current rules, nested instructions, owning source and affected consumers. Inspect/design remains read-only; ambiguous material decisions need clarification. Prefer the smallest compatible change; preserve architecture, UI and local holds. Verify actual diff and proof, finish feasible authorized work, then STOP. A continuation or old Next is not new permission. For unrelated questions answer directly.';

function git(cwd, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')));
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', timeout: 3000,
    stdio: ['ignore', 'pipe', 'pipe'] }).trim();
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
  const files = {};
  for (const path of required) {
    await ensureRegularPortableFile(root, path);
    files[path] = await readFile(join(root, path), 'utf8');
    ensure(files[path].trim(), 'Required instruction file is empty: ' + path);
  }
  const profile = JSON.parse(files[profilePath]);
  validateProfile(profile);
  await validateLocalProjectPolicy(root, profile);
  const localPolicy = Boolean(await pathExists(join(root, policyPath)));
  // Reject shadowed root at the guarded edit boundary, rather than guessing override authority.
  const override = await pathExists(join(root, 'AGENTS.override.md'));
  return { root, cwd, head, branch, profile, localPolicy, override: Boolean(override) };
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
      // Reject symlinks in existing ancestors, including the target itself.
      let cursor = root;
      for (const part of name.split('/')) {
        cursor = join(cursor, part);
        const state = await pathExists(cursor);
        if (!state) break;
        ensure(!state.isSymbolicLink(), 'Symlinked patch path requires operator review.');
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
      const override = dir + '/AGENTS.override.md';
      ensure(!(await pathExists(join(root, override))), 'Nested AGENTS.override.md requires operator review: ' + override);
      const rule = dir + '/AGENTS.md';
      if (!(await pathExists(join(root, rule)))) continue;
      await ensureRegularPortableFile(root, rule);
      ensure((await readFile(join(root, rule), 'utf8')).trim(), 'Empty scoped instruction: ' + rule);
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
    ensure(event.permission_mode !== 'plan', 'Plan mode does not authorize tests.');
    ensure(p.executionPolicy.tests !== 'on_hold' && !p.holds.some(h => h.blockedActions.includes('test')),
      'Active test hold: direct test entry point denied.');
    return context('PreToolUse', 'Recognized test command: verify explicit task authority, actual target/cwd and applicable test policy before running. No permission is granted by this notice.');
  } catch (error) {
    return deny('OITS Codex guard: ' + (error?.message || 'test admission failed'));
  }
}

export async function evaluateHook(event, expectedRoot) {
  if (event?.hook_event_name === 'PreToolUse' && event.tool_name === 'Bash') return shellTripwire(event, expectedRoot);
  // Do not inspect, classify, echo or retain the user's prompt.
  if (event?.hook_event_name === 'UserPromptSubmit') return context('UserPromptSubmit', turnCue);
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
        turnCue,
        'On resume/compaction re-pin current source and reconcile unfinished work, dirty/staged changes, and current permissions; reuse settled decisions. Do not repeat the full workflow or invent a new checkpoint.'
      ].filter(Boolean).join('\n\n'));
    }
    ensure(!s.override, 'Root AGENTS.override.md requires operator review.');
    ensure(s.branch !== 'HEAD' && p.branchPolicy.writableBranches.includes(s.branch), 'Current branch is not writable.');
    ensure(event.permission_mode !== 'plan', 'Plan mode is read-only.');
    // Cwd in the hook payload is the session cwd; do not guess nested patch bases.
    ensure(s.cwd === s.root, 'Guarded direct patches require a session opened at the configured repository root.');
    const targets = await patchTargets(event.tool_input?.command, s.root);
    const protectedPaths = p.protectedPaths.map(assertLiteralPath);
    for (const target of targets) {
      // The model may not modify the controls that determine its own admission.
      ensure(!target.key.split('/').some(part => ['.git', '.codex', '.agent-standard', 'agents.md', 'agents.override.md', 'github_rules.md'].includes(part)),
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
    // An invalid payload
    // cannot reliably identify the event; the host may fail open. Do not claim coverage.
    process.stderr.write('OITS Codex guard: invalid hook input or handler failure.\n');
    process.exitCode = 2;
  }
}
