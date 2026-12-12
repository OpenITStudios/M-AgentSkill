import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile, link } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { evaluateHook } from '../tools/codex-guard.mjs';

test('direct patch guard distinguishes authorized branch/path from denied conditions', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oits-codex-guard-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  const profile = { schemaVersion: 1, repository: 'Example/Fixture', activeBranch: 'Local',
    branchPolicy: { writableBranches: ['Local'], allowAutoBranch: false, allowAutoPromotion: false },
    executionPolicy: { ci: 'disabled', tests: 'on_hold', nativeProof: 'required_when_claimed' },
    permissions: { crossRepoWrites: false, mutatingActionsRequireUserIntent: true, releaseRequiresExplicitApproval: true },
    protectedPaths: ['protected'], holds: [], dataPolicy: 'public-standards-only' };
  const save = () => writeFile(join(root, '.agent-standard/profile.json'), JSON.stringify(profile));
  const event = command => ({ cwd: root, hook_event_name: 'PreToolUse', tool_name: 'apply_patch',
    permission_mode: 'default', tool_input: { command } });
  const allowed = '*** Begin Patch\n*** Add File: src/ok.txt\n+ok\n*** End Patch';
  const blocked = result => assert.equal(result.hookSpecificOutput?.permissionDecision, 'deny');
  try {
    git('init', '-b', 'Local'); git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-m', 'fixture');
    await mkdir(join(root, '.agent-standard/core'), { recursive: true });
    for (const path of ['AGENTS.md', 'GITHUB_RULES.md', '.agent-standard/core/INDEX.md']) await writeFile(join(root, path), 'fixture rule');
    await save();
    const bash = command => ({ ...event(command), tool_name: 'Bash' });
    for (const command of ['git status --short', 'git diff', 'git branch --show-current', 'git remote -v', 'git config --get remote.origin.url', 'rg "git push" README.md', 'Get-Content AGENTS.md']) {
      assert.deepEqual(await evaluateHook(bash(command), root), {}, command);
    }
    for (const command of ['git push origin Local', 'git switch main', 'git commit -m fixture', 'git branch new', 'gh workflow run ci.yml', 'gh release create v1', 'npm test', 'cargo test', 'python -m pytest']) {
      blocked(await evaluateHook(bash(command), root));
    }
    blocked(await evaluateHook({ ...bash('git status'), tool_input: {} }, root));
    profile.executionPolicy.tests = 'allowed_when_available';
    await save();
    const testNotice = await evaluateHook(bash('npm test'), root);
    assert.equal(testNotice.hookSpecificOutput.permissionDecision, undefined);
    blocked(await evaluateHook({ ...bash('npm test'), permission_mode: 'bypassPermissions' }, root));
    assert.match(testNotice.hookSpecificOutput.additionalContext, /No permission/);
    profile.holds = [{ id: 'scoped-test', reason: 'fixture', paths: ['src'], blockedActions: ['test'], until: 'approval' }];
    await save(); blocked(await evaluateHook(bash('npm test'), root));
    profile.holds = []; profile.executionPolicy.tests = 'on_hold';
    await save();
    assert.deepEqual(await evaluateHook(event(allowed), root), {});
    // Commit only synthetic fixture instructions; exercise clean and dirty snapshots.
    git('add', 'AGENTS.md', 'GITHUB_RULES.md', '.agent-standard');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'fixture instructions');
    const start = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart', source: 'startup' }, root);
    assert.match(start.hookSpecificOutput.additionalContext, /Worktree snapshot: CLEAN/);
    assert.match(start.hookSpecificOutput.additionalContext, /live remote freshness NOT_CHECKED/);
    const digest = output => output.hookSpecificOutput.additionalContext.match(/Root authority SHA-256: ([a-f0-9]{64})/)?.[1];
    assert.ok(digest(start));
    // Independently derive the existing ordered digest from known fixture bytes.
    // Parallel read completion order must not affect the result.
    const hash = bytes => createHash('sha256').update(bytes).digest('hex');
    const rootBytes = [
      ['AGENTS.md', 'fixture rule'],
      ['GITHUB_RULES.md', 'fixture rule'],
      ['.agent-standard/profile.json', JSON.stringify(profile)],
      ['.agent-standard/core/INDEX.md', 'fixture rule']
    ];
    assert.equal(digest(start), hash(JSON.stringify(rootBytes.map(([path, bytes]) => [path, hash(bytes)]))));
    const promptEvent = { hook_event_name: 'UserPromptSubmit', cwd: root, permission_mode: 'default' };
    assert.equal(digest(await evaluateHook(promptEvent, root)), digest(start));
    // Same HEAD, changed working-tree policy: detect byte drift without history or transcript access.
    await writeFile(join(root, 'AGENTS.md'), 'fixture changed PRIVATE_RULE_MARKER');
    const changedRule = await evaluateHook(promptEvent, root);
    assert.ok(digest(changedRule));
    assert.notEqual(digest(changedRule), digest(start));
    assert.doesNotMatch(changedRule.hookSpecificOutput.additionalContext, /PRIVATE_RULE_MARKER/);
    const compact = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart', source: 'compact' }, root);
    assert.equal(digest(compact), digest(changedRule));
    assert.match(compact.hookSpecificOutput.additionalContext, /latest user corrections/);
    assert.match(compact.hookSpecificOutput.additionalContext, /first unfinished authorized unit/);
    assert.match(compact.hookSpecificOutput.additionalContext, /\.agent-standard\/adapters\/codex-cli\.md/);
    await writeFile(join(root, 'AGENTS.md'), 'fixture rule');
    assert.equal(digest(await evaluateHook(promptEvent, root)), digest(start));
    await writeFile(join(root, '.agent-standard/project-policy.md'), 'fixture optional local policy');
    const withPolicy = await evaluateHook(promptEvent, root);
    assert.ok(digest(withPolicy));
    assert.notEqual(digest(withPolicy), digest(start));
    // Fingerprint and action admission must agree on the policy just validated.
    await writeFile(join(root, '.agent-standard/project-policy.md'), 'changed fixture local policy');
    const changedPolicy = await evaluateHook(promptEvent, root);
    assert.ok(digest(changedPolicy));
    assert.notEqual(digest(changedPolicy), digest(withPolicy));
    assert.deepEqual(await evaluateHook(event(allowed), root), {});
    await writeFile(join(root, '.agent-standard/project-policy.md'), '  \n');
    const invalidPolicy = await evaluateHook(promptEvent, root);
    assert.match(invalidPolicy.hookSpecificOutput.additionalContext, /required root authority could not be verified/);
    blocked(await evaluateHook(event(allowed), root));
    await rm(join(root, '.agent-standard/project-policy.md'));
    await rm(join(root, 'AGENTS.md'));
    const missingRule = await evaluateHook(promptEvent, root);
    assert.match(missingRule.hookSpecificOutput.additionalContext, /required root authority could not be verified/);
    assert.doesNotMatch(missingRule.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
    await writeFile(join(root, 'AGENTS.md'), 'fixture rule');
    // Every required independent read remains a gate, including the last path.
    await writeFile(join(root, '.agent-standard/core/INDEX.md'), '  ');
    const emptyIndex = await evaluateHook(promptEvent, root);
    assert.match(emptyIndex.hookSpecificOutput.additionalContext, /required root authority could not be verified/);
    assert.doesNotMatch(emptyIndex.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
    blocked(await evaluateHook(event(allowed), root));
    await writeFile(join(root, '.agent-standard/core/INDEX.md'), 'fixture rule');
    assert.equal(digest(await evaluateHook(promptEvent, root)), digest(start));
    // Invalid bytes must not become a readable rule through replacement decoding.
    // Keep the same HEAD and restore the exact original bytes after each case.
    for (const [path, bytes] of rootBytes) {
      const malformed = path.endsWith('.json')
        ? Buffer.concat([Buffer.from(bytes.slice(0, -1) + ',"note":"'), Buffer.from([0xff]), Buffer.from('"}')])
        : Buffer.from([0xff]);
      await writeFile(join(root, path), malformed);
      const invalid = await evaluateHook(promptEvent, root);
      assert.match(invalid.hookSpecificOutput.additionalContext, /required root authority could not be verified/);
      assert.doesNotMatch(invalid.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
      blocked(await evaluateHook(event(allowed), root));
      await writeFile(join(root, path), bytes);
    }
    await writeFile(join(root, '.agent-standard/project-policy.md'), Buffer.from([0xff]));
    blocked(await evaluateHook(event(allowed), root));
    assert.match((await evaluateHook(promptEvent, root)).hookSpecificOutput.additionalContext, /required root authority could not be verified/);
    await rm(join(root, '.agent-standard/project-policy.md'));
    assert.equal(digest(await evaluateHook(promptEvent, root)), digest(start));
    await writeFile(join(root, 'AGENTS.override.md'), 'fixture override');
    assert.doesNotMatch((await evaluateHook(promptEvent, root)).hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
    await rm(join(root, 'AGENTS.override.md'));
    assert.match(start.hookSpecificOutput.additionalContext, /do not assume the latest commit/);
    await writeFile(join(root, 'PRIVATE_FIXTURE_FILENAME.txt'), 'fixture content');
    const resumed = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart', source: 'resume' }, root);
    assert.match(resumed.hookSpecificOutput.additionalContext, /Worktree snapshot: CHANGES_PRESENT/);
    assert.match(resumed.hookSpecificOutput.additionalContext, /first unfinished authorized unit/);
    assert.match(resumed.hookSpecificOutput.additionalContext, /Compare prior HEAD/);
    assert.doesNotMatch(resumed.hookSpecificOutput.additionalContext, /PRIVATE_FIXTURE_FILENAME/);
    await rm(join(root, 'PRIVATE_FIXTURE_FILENAME.txt'));
    assert.match(start.hookSpecificOutput.additionalContext, /Read actual AGENTS.md/);
    assert.match(start.hookSpecificOutput.additionalContext, /tests=on_hold/);
    assert.match(start.hookSpecificOutput.additionalContext, /\.agents\/skills\/oits-developing\/SKILL.md \(not verified\)/);
    await mkdir(join(root, '.agents/skills/oits-developing'), { recursive: true });
    await writeFile(join(root, '.agents/skills/oits-developing/SKILL.md'), 'PRIVATE_SKILL_CONTENT_MARKER');
    const adopted = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart' }, root);
    assert.match(adopted.hookSpecificOutput.additionalContext, /\.agents\/skills\/oits-developing\/SKILL.md \(present\)/);
    assert.match(adopted.hookSpecificOutput.additionalContext, /not host activation/);
    assert.doesNotMatch(adopted.hookSpecificOutput.additionalContext, /PRIVATE_SKILL_CONTENT_MARKER/);
    profile.repository = 'OpenITStudios/M-AgentSkill';
    await save();
    await mkdir(join(root, 'skills/core/oits-developing'), { recursive: true });
    await writeFile(join(root, 'skills/core/oits-developing/SKILL.md'), 'fixture canonical guidance');
    const canonical = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart' }, root);
    assert.match(canonical.hookSpecificOutput.additionalContext, /skills\/core\/oits-developing\/SKILL.md \(present\)/);
    assert.match(canonical.hookSpecificOutput.additionalContext, /registry\/methods.json \(not verified\)/);
    assert.match(canonical.hookSpecificOutput.additionalContext, /not native repository Skill discovery/);
    assert.match(canonical.hookSpecificOutput.additionalContext, /docs\/adapters\/codex-cli\.md/);
    assert.match((await evaluateHook(promptEvent, root)).hookSpecificOutput.additionalContext, /docs\/adapters\/codex-cli\.md/);
    profile.repository = 'Example/Fixture';
    await save();
    await rm(join(root, '.agents'), { recursive: true });
    await rm(join(root, 'skills'), { recursive: true });
    assert.doesNotMatch(start.hookSpecificOutput.additionalContext, /"protectedPaths"/);
    const cue = await evaluateHook({ hook_event_name: 'UserPromptSubmit', cwd: root, permission_mode: 'default', prompt: 'PRIVATE_FIXTURE_MARKER' }, root);
    assert.equal(cue.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
    const guiRule = /Prefer sufficient authorized file, CLI, API or MCP tools/;
    assert.match(cue.hookSpecificOutput.additionalContext, guiRule);
    assert.match(cue.hookSpecificOutput.additionalContext, /without a practical authorized alternative/);
    assert.match(cue.hookSpecificOutput.additionalContext, /approval before taking over the desktop/);
    assert.match(start.hookSpecificOutput.additionalContext, guiRule);
    assert.match(cue.hookSpecificOutput.additionalContext, /latest received corrections before the next affected action/);
    assert.match(cue.hookSpecificOutput.additionalContext, /verify the live selected remote ref, local HEAD\/worktree and full relevant change coverage/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Matched metadata does not establish context readiness/);
    assert.match(cue.hookSpecificOutput.additionalContext, /interruption is not rollback/);
    assert.match(cue.hookSpecificOutput.additionalContext, /first responsible owner/);
    assert.match(cue.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Report new results or real blockers, not repeated plans/);
    assert.match(cue.hookSpecificOutput.additionalContext, /repeat checks only for a changed fact or unresolved gap/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Specification and Standards/);
    assert.match(cue.hookSpecificOutput.additionalContext, /held proof is not PASS/);
    assert.match(cue.hookSpecificOutput.additionalContext, /STOP at accepted scope/);
    assert.doesNotMatch(cue.hookSpecificOutput.additionalContext, /PRIVATE_FIXTURE_MARKER/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Historical Next or persistent Goal is not permission/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Do not auto-start or resume goals/);
    assert.match(cue.hookSpecificOutput.additionalContext, /stop revoked or blocked actions/);
    assert.match(cue.hookSpecificOutput.additionalContext, /no duplicate approval/);
    assert.match(cue.hookSpecificOutput.additionalContext, /Verify the selected branch and current authority/);
    assert.match(cue.hookSpecificOutput.additionalContext, /\.agent-standard\/adapters\/codex-cli\.md/);
    for (const cwd of [join(root, '.agent-standard'), join(root, 'missing'), undefined]) {
      const mismatch = await evaluateHook({ hook_event_name: 'UserPromptSubmit', cwd, prompt: 'PRIVATE_FIXTURE_MARKER' }, root);
      assert.match(mismatch.hookSpecificOutput.additionalContext, /not the verified configured checkout root/);
      assert.match(mismatch.hookSpecificOutput.additionalContext, guiRule);
      assert.doesNotMatch(mismatch.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now|PRIVATE_FIXTURE_MARKER/);
    }
    for (const permission_mode of ['plan', 'bypassPermissions']) {
      const restricted = await evaluateHook({ hook_event_name: 'UserPromptSubmit', cwd: root, permission_mode }, root);
      assert.match(restricted.hookSpecificOutput.additionalContext, /Keep affected actions read-only/);
      assert.match(restricted.hookSpecificOutput.additionalContext, guiRule);
      assert.doesNotMatch(restricted.hookSpecificOutput.additionalContext, /execute the first unfinished authorized unit now/);
    }
    await mkdir(join(root, 'src'), { recursive: true });
    await writeFile(join(root, 'src/AGENTS.md'), 'fixture nested rule');
    const scoped = await evaluateHook(event(allowed), root);
    assert.match(scoped.hookSpecificOutput.additionalContext, /src\/AGENTS.md/);
    assert.equal(scoped.hookSpecificOutput.permissionDecision, undefined);
    await writeFile(join(root, 'src/AGENTS.md'), Buffer.from([0xff]));
    blocked(await evaluateHook(event(allowed), root));
    await writeFile(join(root, 'src/AGENTS.md'), 'fixture nested rule');
    assert.equal((await evaluateHook(event(allowed), root)).hookSpecificOutput.permissionDecision, undefined);
    await writeFile(join(root, 'src/AGENTS.override.md'), 'override fixture');
    blocked(await evaluateHook(event(allowed), root));
    await rm(join(root, 'src/AGENTS.override.md'));
    await writeFile(join(root, 'src/AGENTS.md'), '  ');
    blocked(await evaluateHook(event(allowed), root));
    await rm(join(root, 'src/AGENTS.md'));
    await writeFile(join(root, 'src/existing.txt'), 'old');
    const patch = body => event('*** Begin Patch\n' + body + '\n*** End Patch');
    blocked(await evaluateHook(patch('*** Add File: src/existing.txt\n+replacement'), root));
    blocked(await evaluateHook(patch('*** Update File: src/existing.txt\n*** Move to: src/existing.txt\n@@\n-old\n+new'), root));
    await writeFile(join(root, 'src/destination.txt'), 'keep');
    blocked(await evaluateHook(patch('*** Update File: src/existing.txt\n*** Move to: src/destination.txt\n@@\n-old\n+new'), root));
    blocked(await evaluateHook(patch('*** Add File: src/duplicate.txt\n+x\n*** Add File: src/duplicate.txt\n+y'), root));
    blocked(await evaluateHook(patch('*** Add File: src/conflict\n+x\n*** Add File: src/conflict/child.txt\n+y'), root));
    blocked(await evaluateHook(patch('*** Update File: src/missing.txt\n@@\n-old\n+new'), root));
    assert.deepEqual(await evaluateHook(patch('*** Update File: src/existing.txt\n@@\n-old\n+new'), root), {});
    assert.deepEqual(await evaluateHook(patch('*** Update File: src/existing.txt\n*** Move to: src/fresh.txt\n@@\n-old\n+new'), root), {});
    assert.equal(await readFile(join(root, 'src/destination.txt'), 'utf8'), 'keep');
    // Where the fixture filesystem supports hard links, never admit a shared inode as a direct patch source.
    let linked = false;
    try { await link(join(root, 'src/existing.txt'), join(root, 'src/alias.txt')); linked = true; }
    catch (error) { if (!['ENOTSUP', 'EOPNOTSUPP', 'EPERM', 'EXDEV', 'ENOSYS'].includes(error.code)) throw error; }
    if (linked) {
      blocked(await evaluateHook(patch('*** Update File: src/alias.txt\n@@\n-old\n+new'), root));
      await rm(join(root, 'src/alias.txt'));
    }
    await mkdir(join(root, 'protected'), { recursive: true });
    await writeFile(join(root, 'protected/old.txt'), 'protected fixture');
    blocked(await evaluateHook(patch('*** Update File: protected/old.txt\n*** Move to: src/new.txt\n@@\n-protected fixture\n+new'), root));
    profile.holds = [{ id: 'delete-only', reason: 'fixture', paths: ['src/existing.txt'], blockedActions: ['delete'], until: 'approval' }];
    await save();
    assert.deepEqual(await evaluateHook(patch('*** Update File: src/existing.txt\n@@\n-old\n+new'), root), {});
    blocked(await evaluateHook(patch('*** Update File: src/existing.txt\n*** Move to: src/fresh.txt\n@@\n-old\n+new'), root));
    profile.holds = []; await save();
    blocked(await evaluateHook(event('*** Begin Patch\n*** Add File: ../escape.txt\n+bad\n*** End Patch'), root));
    blocked(await evaluateHook({ ...event(allowed), permission_mode: 'plan' }, root));
    blocked(await evaluateHook({ ...event(allowed), permission_mode: 'bypassPermissions' }, root));
    for (const path of ['.agents/skills/example/SKILL.md', '.aws/config']) {
      blocked(await evaluateHook(event('*** Begin Patch\n*** Add File: ' + path + '\n+fixture\n*** End Patch'), root));
    }
    await mkdir(join(root, 'nested/.git'), { recursive: true });
    blocked(await evaluateHook(event('*** Begin Patch\n*** Add File: nested/src.txt\n+fixture\n*** End Patch'), root));
    await rm(join(root, 'nested'), { recursive: true });
    blocked(await evaluateHook(event('*** Begin Patch\n*** Update File: .agent-standard/profile.json\n@@\n-old\n+new\n*** End Patch'), root));
    blocked(await evaluateHook(event('*** Begin Patch\n*** Update File: src/ok.txt\n *** Update File: protected/old.txt\n*** End Patch'), root));
    profile.holds = [{ id: 'freeze', reason: 'fixture', paths: [], blockedActions: ['write'], until: 'approval' }];
    await save(); blocked(await evaluateHook(event(allowed), root));
    profile.holds = []; profile.projectPolicyRequired = true;
    await save(); blocked(await evaluateHook(event(allowed), root));
    await writeFile(join(root, '.agent-standard/project-policy.md'), 'fixture local policy');
    assert.deepEqual(await evaluateHook(event(allowed), root), {});
    await writeFile(join(root, 'AGENTS.override.md'), 'conflict');
    blocked(await evaluateHook(event(allowed), root));
    await rm(join(root, 'AGENTS.override.md'));
    git('switch', '-c', 'Other'); blocked(await evaluateHook(event(allowed), root));
    const wrongBranch = await evaluateHook({ cwd: root, hook_event_name: 'SessionStart', source: 'resume' }, root);
    assert.match(wrongBranch.hookSpecificOutput.additionalContext, /not eligible for guarded edits/);
    assert.doesNotMatch(wrongBranch.hookSpecificOutput.additionalContext, /first unfinished authorized unit/);
    assert.match(wrongBranch.hookSpecificOutput.additionalContext, /Compare prior HEAD/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
