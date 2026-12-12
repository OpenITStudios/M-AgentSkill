import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assessCommitMessage } from '../tools/commit-message-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
test('material commit body validates in the offline syntax checker', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-commit-valid-'));
  try {
    const target = join(parent, 'message.txt');
    const message = [
      'fix(texture): cover previously missed Cube orientations',
      '',
      'Surface: CHATGPT_GITHUB',
      'Goal: Detect missed faces without increasing the texture pixel budget.',
      'Work: texture-face-scan — add sampling and one regression fixture.',
      'State: ACTIVE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; TEST_AUTHORED_NOT_RUN; NOT_EXECUTED.',
      'Decision: Preserve the existing cache and UV contracts.',
      'Unresolved: Native acceptance still requires an authorized PC-local phase.',
      'Next: Inspect current texture consumers before source-ready handoff.'
    ].join('\n');
    await writeFile(target, message);
    const run = spawnSync(process.execPath, [join(ROOT, 'tools/commit-message-check.mjs'), target], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /COMMIT FORMAT PASS/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('material Git commit rejects missing Next and fake success status', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-commit-invalid-'));
  try {
    const target = join(parent, 'message.txt');
    await writeFile(target, [
      'fix(texture): cover previously missed Cube orientations',
      '',
      'Surface: CHATGPT_GITHUB',
      'Goal: Detect missed faces without increasing the texture budget.',
      'Work: texture-face-scan — add bounded diagnostics.',
      'State: PASS.',
      'Proof: Everything is verified.',
      'Decision: Preserve existing contracts.',
      'Unresolved: None.'
    ].join('\n'));
    const run = spawnSync(process.execPath, [join(ROOT, 'tools/commit-message-check.mjs'), target], { encoding: 'utf8' });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /Missing continuity field: Next/);
    assert.match(run.stderr, /State must start with/);
    assert.match(run.stderr, /Proof must name/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('material commits accept optional Surface and preserve unrecorded identity', () => {
  const msg=[
    'fix(context): identify the source execution method','',
    'Surface: CHATGPT_GITHUB',
    'Goal: Preserve the execution method for future GitHub source recovery.',
    'Work: commit-surface-identity — record the real working surface.',
    'State: DONE; SOURCE_INTEGRATION.',
    'Proof: SOURCE_REVIEWED; NOT_EXECUTED.',
    'Next: STOP'
  ].join('\n');
  assert.deepEqual(assessCommitMessage(msg).errors, []);
  assert.equal(assessCommitMessage(msg).surfaceStatus, 'DECLARED_UNVERIFIED');
  const legacy=msg.replace('Surface: CHATGPT_GITHUB\n','');
  assert.deepEqual(assessCommitMessage(legacy).errors, []);
  assert.equal(assessCommitMessage(legacy).surfaceStatus,'UNRECORDED');
});

test('observed historical Surface and Hold layout preserves strict required fields', () => {
  const body=[
    'fix(context): reconcile external work before continuation','',
    'Goal: Preserve the selected workstream and current source.',
    'Work: cross-surface-context — recover prior decisions.',
    'State: DONE; SOURCE_INTEGRATION.',
    'Surface: CHATGPT_GITHUB',
    'Proof: SOURCE_REVIEWED; TEST_AUTHORED_NOT_RUN.',
    'Decision: Retain the accepted source scope.',
    'Hold: PC-local validation remains deferred.',
    'Unresolved: Actual host behavior not verified.',
    'Next: STOP'
  ].join('\n');
  assert.deepEqual(assessCommitMessage(body,{tier:'critical'}).errors,[]);
  assert.equal(assessCommitMessage(body).surfaceStatus,'DECLARED_UNVERIFIED');
  assert.deepEqual(assessCommitMessage(body.replace('Hold: PC-local validation remains deferred.\n',''),{tier:'critical'}).errors,[]);
  assert.match(assessCommitMessage(body.replace('Unresolved: Actual host behavior not verified.\n',''),{tier:'critical'}).errors.join(' '),/Missing continuity field: Unresolved/);
  assert.match(assessCommitMessage(body.replace('Proof: SOURCE_REVIEWED; TEST_AUTHORED_NOT_RUN.\n',''),{tier:'critical'}).errors.join(' '),/Missing continuity field: Proof/);
  assert.match(assessCommitMessage(body.replace('Surface: CHATGPT_GITHUB\n','').replace('Next: STOP','Surface: CHATGPT_GITHUB\nNext: STOP')).errors.join(' '),/Fields are out of order: Surface/);
  assert.match(assessCommitMessage(body.replace('Next: STOP','Hold: Duplicate.\nNext: STOP')).errors.join(' '),/Duplicate commit field: Hold/);
  assert.match(assessCommitMessage(body.replace('Hold: PC-local validation remains deferred.','Hold:')).errors.join(' '),/Commit field is empty: Hold/);
});

test('Surface accepts any host label without treating it as proof', () => {
  const source=[
    'fix(context): identify a verified PC-local agent','',
    'Surface: LOCAL_PC_AGENT; Host=CODEX_CLI',
    'Goal: Record the actual local agent application used for source work.',
    'Work: commit-surface-identity — identify a bounded local session.',
    'State: DONE; SOURCE_INTEGRATION.',
    'Proof: SOURCE_REVIEWED; NOT_EXECUTED.',
    'Next: STOP'
  ].join('\n');
  for(const host of ['CODEX_CLI','CLAUDE_CODE','OPENCODE','Future hosted runner']) {
    assert.deepEqual(assessCommitMessage(source.replace('CODEX_CLI',host)).errors, []);
  }
  for(const bad of ['\u0000']) {
    assert.match(assessCommitMessage(source.replace('LOCAL_PC_AGENT; Host=CODEX_CLI',bad)).errors.join(' '),/Surface must be printable text/);
  }
  assert.equal(assessCommitMessage(source).surfaceStatus,'DECLARED_UNVERIFIED');
});

test('v2 trivial requires an actual narrow documentation diff, not merely --trivial', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-commit-trivial-v2-'));
  try {
    const message = join(parent,'message.txt'), patch = join(parent,'typo.diff');
    await writeFile(message,'docs(readme): correct a misspelled heading');
    await writeFile(patch, [
      'diff --git a/README.md b/README.md',
      'index 1234567..abcdef0 100644',
      '--- a/README.md',
      '+++ b/README.md',
      '@@ -1 +1 @@',
      '-# Headng',
      '+# Heading'
    ].join('\n'));
    const missing = spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--trivial'],{encoding:'utf8'});
    assert.notEqual(missing.status,0);
    assert.match(missing.stderr,/TRIVIAL REQUIRES DIFF/);
    const candidate = spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--trivial','--diff',patch],{encoding:'utf8'});
    assert.equal(candidate.status,0,candidate.stderr);
    assert.match(candidate.stdout,/PATCH_STRUCTURE_ONLY/);
  } finally {
    await rm(parent,{recursive:true,force:true});
  }
});

test('repeat co-author trailers do not replace required continuity fields', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-commit-authors-'));
  try {
    const target = join(parent, 'message.txt');
    await writeFile(target, [
      'docs(policy): explain safe commit continuity',
      '',
      'Surface: CHATGPT_GITHUB',
      'Goal: Make the next ChatGPT session recover the intended task.',
      'Work: git-continuity — improve commit metadata and context recovery.',
      'State: DONE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; NOT_EXECUTED.',
      'Decision: Reuse Git history rather than adding a status database.',
      'Unresolved: None for the scope of this documentation change.',
      'Next: STOP',
      'Co-authored-by: Example One <one@example.invalid>',
      'Co-authored-by: Example Two <two@example.invalid>'
    ].join('\n'));
    const result = spawnSync(process.execPath, [join(ROOT, 'tools/commit-message-check.mjs'), target], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});


test('NORMAL accepts Surface plus five fields without pretending diff was checked', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-normal-v2-'));
  try {
    const message=join(parent,'msg.txt');
    await writeFile(message,[
      'fix(texture): cover six Cube face orientations','',
      'Surface: CHATGPT_GITHUB',
      'Goal: Find missing faces using existing sampling limits.',
      'Work: texture-face-scan — improve source sampling.',
      'State: ACTIVE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; TEST_AUTHORED_NOT_RUN.',
      'Next: Inspect current texture callers.'
    ].join('\n'));
    const check=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--tier','normal'],{encoding:'utf8'});
    assert.equal(check.status,0,check.stderr);
    assert.match(check.stdout,/DIFF_NOT_REVIEWED/);
  } finally {await rm(parent,{recursive:true,force:true});}
});

test('v2 CRITICAL requires Decision and Unresolved', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-critical-v2-'));
  try {
    const message=join(parent,'msg.txt');
    const core=[
      'feat(agent): restrict repository permissions','',
      'Surface: CHATGPT_GITHUB',
      'Goal: Keep all changes within the selected branch.',
      'Work: permission-routing — tighten action gates.',
      'State: ACTIVE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; LOCAL_TEST_DEFERRED.',
      'Next: Inspect current host rules.'
    ];
    await writeFile(message,core.join('\n'));
    const fail=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--tier','critical'],{encoding:'utf8'});
    assert.notEqual(fail.status,0);
    assert.match(fail.stderr,/Missing continuity field: Decision/);
    assert.match(fail.stderr,/Missing continuity field: Unresolved/);
    const full=[...core.slice(0,-1),
      'Decision: Preserve existing user approval and hold rules.',
      'Unresolved: Actual local host behavior is unverified.',
      core.at(-1)];
    await writeFile(message,full.join('\n'));
    const good=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--tier','critical'],{encoding:'utf8'});
    assert.equal(good.status,0,good.stderr);
  } finally {await rm(parent,{recursive:true,force:true});}
});

test('v2 source-risk diff prevents normal tier for protected policy paths', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-risk-v2-'));
  try {
    const message=join(parent,'msg.txt'),patch=join(parent,'patch.diff');
    await writeFile(message,[
      'feat(agent): restrict repository permissions','',
      'Surface: CHATGPT_GITHUB',
      'Goal: Keep changes on the selected user branch.',
      'Work: permission-routing — tighten action gates.',
      'State: ACTIVE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; LOCAL_TEST_DEFERRED.',
      'Next: Inspect current host source.'
    ].join('\n'));
    await writeFile(patch,[
      'diff --git a/AGENTS.md b/AGENTS.md',
      'index 1111111..2222222 100644',
      '--- a/AGENTS.md','+++ b/AGENTS.md','@@ -1 +1 @@',
      '-old policy','+new policy'
    ].join('\n'));
    const bad=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),message,'--tier','normal','--diff',patch],{encoding:'utf8'});
    assert.notEqual(bad.status,0);
    assert.match(bad.stderr,/DIFF RISK/);
  } finally {await rm(parent,{recursive:true,force:true});}
});

test('agent instructions and known Skill bundles require critical tier in supplied diffs', () => {
  const normal = [
    'fix(agent): preserve instruction ownership','',
    'Goal: Preserve source authority.',
    'Work: instruction-review — review changed policy.',
    'State: ACTIVE; SOURCE_INTEGRATION.',
    'Proof: SOURCE_REVIEWED; NOT_EXECUTED.',
    'Next: Review affected instructions.'
  ].join('\n');
  const critical = normal.replace('Next:', 'Decision: Preserve current authority.\nUnresolved: Host behavior unmeasured.\nNext:');
  const paths = [
    'skills/core/oits-developing/SKILL.md',
    'skills/core/oits-developing/references/api-reference.md',
    '.agents/skills/domain/SKILL.md',
    '.claude/skills/domain/references/guide.md',
    '.opencode/skills/domain/SKILL.md',
    '.codex/skills/domain/SKILL.md',
    'packages/ui/.agents/skills/domain/references/guide.md',
    '.claude/agents/reviewer.md',
    'custom/domain/SKILL.md',
    'packages/ui/AGENTS.md',
    'packages/ui/AGENTS.override.md',
    'packages/ui/CLAUDE.local.md'
  ];
  for (const path of paths) {
    const diffText = [
      'diff --git a/' + path + ' b/' + path,
      '--- a/' + path, '+++ b/' + path,
      '@@ -1 +1 @@', '-old text', '+new text'
    ].join('\n');
    assert.match(assessCommitMessage(normal, { tier: 'normal', diffText }).errors.join(' '), /DIFF RISK/, path);
    assert.deepEqual(assessCommitMessage(critical, { tier: 'critical', diffText }).errors, [], path);
  }
  const ordinary = 'diff --git a/src/feature.ts b/src/feature.ts\n--- a/src/feature.ts\n+++ b/src/feature.ts\n@@ -1 +1 @@\n-old\n+new';
  assert.deepEqual(assessCommitMessage(normal, { tier: 'normal', diffText: ordinary }).errors, []);
});

test('v2 trivial blocks code source, multi-line changes and policy wording', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-trivial-risk-v2-'));
  try {
    const msg=join(parent,'message.txt'),patch=join(parent,'patch.diff');
    await writeFile(msg,'docs(readme): correct misspelled heading');
    const variants=[
      ['src/parser.ts','-# Headng','+# Heading'],
      ['README.md','-# Permisions','+# Permissions'],
      ['README.md','-# Headng\n-# Nmae','+# Heading\n+# Name']
    ];
    for(const [path,removed,added] of variants) {
      const p=[
        'diff --git a/'+path+' b/'+path,'index 1111111..2222222 100644',
        '--- a/'+path,'+++ b/'+path,'@@ -1 +1 @@',removed,added
      ].join('\n');
      await writeFile(patch,p);
      const result=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),msg,'--trivial','--diff',patch],{encoding:'utf8'});
      assert.notEqual(result.status,0,path+' incorrectly accepted');
    }
  } finally {await rm(parent,{recursive:true,force:true});}
});


test('a documentation typo with a file mode change is not trivial', () => {
  const subject = 'docs(readme): correct misspelled heading';
  const patch = [
    'diff --git a/README.md b/README.md',
    'old mode 100644','new mode 100755','index 1111111..2222222',
    '--- a/README.md','+++ b/README.md','@@ -1 +1 @@',
    '-# Headng','+# Heading'
  ].join('\n');
  assert.match(assessCommitMessage(subject, { tier: 'trivial', diffText: patch }).errors.join(' '), /TRIVIAL REQUIRES DIFF/);
  const normal = [
    'docs(readme): correct misspelled heading','',
    'Surface: CHATGPT_GITHUB',
    'Goal: Correct the spelling without changing file permissions.',
    'Work: readme-typo — review the provided patch.',
    'State: ACTIVE; SOURCE_INTEGRATION.','Proof: SOURCE_REVIEWED.','Next: Review file mode change.'
  ].join('\n');
  const modeFreePatch = patch.replace('old mode 100644\nnew mode 100755\n', '');
  assert.deepEqual(assessCommitMessage(normal, { tier: 'normal', diffText: modeFreePatch }).errors, []);
  assert.match(assessCommitMessage(normal, { tier: 'normal', diffText: patch }).errors.join(' '), /DIFF RISK/);
});

test('v2 rejects an empty diff header rather than treating it as verified scope', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-empty-patch-v2-'));
  try {
    const msg=join(parent,'msg.txt'),patch=join(parent,'empty.diff');
    await writeFile(msg,[
      'fix(texture): preserve source behavior','',
      'Surface: CHATGPT_GITHUB',
      'Goal: Keep material source changes traceable.',
      'Work: texture-face-scan — record a narrow source change.',
      'State: ACTIVE; SOURCE_INTEGRATION.',
      'Proof: SOURCE_REVIEWED; NOT_EXECUTED.',
      'Next: Check current owner and report limitations.'
    ].join('\n'));
    await writeFile(patch,'diff --git a/src/example.ts b/src/example.ts\n');
    const result=spawnSync(process.execPath,[join(ROOT,'tools/commit-message-check.mjs'),msg,'--tier','normal','--diff',patch],{encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.match(result.stderr,/Diff is not usable/);
  } finally {await rm(parent,{recursive:true,force:true});}
});


