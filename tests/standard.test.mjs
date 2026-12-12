import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, appendFile, mkdir, writeFile, readFile, rm, cp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEvalCorpus } from '../tools/eval-corpus.mjs';
import { ensureRegularPortableFile } from '../tools/standard-common.mjs';
import { checkHtmlReferenceStyles, checkGoogleDocsBaseline } from '../tools/document-format-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'tools', 'standard.mjs');
function run(...args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

test('portable file validation requires regular leaf and directory ancestors', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oits-regular-file-'));
  try {
    await mkdir(join(root, 'dir'));
    await writeFile(join(root, 'dir', 'file.txt'), 'fixture');
    await ensureRegularPortableFile(root, 'dir/file.txt');
    await assert.rejects(ensureRegularPortableFile(root, 'dir'), /NOT REGULAR FILE/);
    await assert.rejects(ensureRegularPortableFile(root, 'dir/file.txt/child'), /NOT REGULAR FILE/);
    if (process.platform !== 'win32') {
      await symlink(join(root, 'dir'), join(root, 'alias'), 'dir');
      await assert.rejects(ensureRegularPortableFile(root, 'alias/file.txt'), /SYMLINK BLOCKED/);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

let corpusPromise;
const readCorpus = () => corpusPromise ??= loadEvalCorpus(ROOT);

test('local project policy source guard rejects skipping policy contents', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-project-policy-loading-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, 'AGENTS.md');
    const original = await readFile(file, 'utf8');
    const directive = '**read the actual `.agent-standard/project-policy.md` when present or required by the profile**';
    assert.ok(original.includes(directive));
    await writeFile(file, original.replace(directive, '**do not open the local project policy**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /LOCAL POLICY LOADING: missing mandatory project-specific policy read/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('canonical validation rejects malformed UTF-8 in portable instructions and JSON', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-invalid-utf8-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const cli = join(snapshot, 'tools/standard.mjs');
    const reference = '.agent-standard/core/host-identification.md';
    const refPath = join(snapshot, reference);
    const original = await readFile(refPath);
    await writeFile(refPath, Buffer.concat([original, Buffer.from([0xff])]));
    const badText = spawnSync(process.execPath, [cli, 'validate'], { encoding: 'utf8' });
    assert.notEqual(badText.status, 0);
    assert.ok(badText.stderr.includes('Invalid UTF-8: ' + reference));
    await writeFile(refPath, original);
    const profile = '.agent-standard/profile.json';
    const profilePath = join(snapshot, profile);
    const valid = JSON.parse(await readFile(profilePath, 'utf8'));
    // The invalid byte is inside an otherwise valid JSON string.
    const json = JSON.stringify({ ...valid, note: 'UTF8_FIXTURE' });
    const [prefix, suffix] = json.split('UTF8_FIXTURE');
    await writeFile(profilePath, Buffer.concat([Buffer.from(prefix), Buffer.from([0xff]), Buffer.from(suffix)]));
    const badJson = spawnSync(process.execPath, [cli, 'validate'], { encoding: 'utf8' });
    assert.notEqual(badJson.status, 0);
    assert.ok(badJson.stderr.includes('Invalid UTF-8: ' + profile));
    await writeFile(profilePath, JSON.stringify(valid));
    const restored = spawnSync(process.execPath, [cli, 'validate'], { encoding: 'utf8' });
    assert.equal(restored.status, 0, restored.stderr);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('canonical source, skill metadata and normative cases validate', async () => {
  const corpus = await readCorpus();
  const r = run('validate');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /VALIDATE PASS/);
  assert.ok(r.stdout.includes(corpus.cases.length + ' normative cases'), r.stdout);
  assert.match(r.stdout, /NO MODEL TESTS RUN/);
});

test('README standard documents source-grounded onboarding and package commands', async () => {
  const [readme, standard, pkgText] = await Promise.all([
    readFile(join(ROOT, 'README.md'), 'utf8'),
    readFile(join(ROOT, 'docs/standards/repository-readme.md'), 'utf8'),
    readFile(join(ROOT, 'package.json'), 'utf8')
  ]);
  const pkg = JSON.parse(pkgText);
  assert.match(readme, /^# OpenITStudios AgentSkill/m);
  assert.match(readme, /## Start here/);
  assert.match(readme, /## Verification and evidence/);
  assert.match(readme, /## Example: review AgentSkill source/);
  assert.match(readme, /docs\/standards\/repository-readme\.md#review-workflow/);
  assert.match(readme, /docs\/standards\/repository-readme\.md/);
  assert.match(standard, /## Claim verification and freshness/);
  assert.match(standard, /read-only by default/i);
  assert.equal(pkg.scripts.check, 'node tools/standard.mjs validate');
  assert.match(readme, /npm run check/);
  assert.match(readme, /npm test/);
});

test('README validator rejects a nonexistent local link and an invented command', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-readme-source-check-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, 'README.md');
    const original = await readFile(file, 'utf8');
    const correctLink = '[README quality standard](docs/standards/repository-readme.md)';
    assert.ok(original.includes(correctLink));
    await writeFile(file, original.replace(correctLink, '[README quality standard](docs/standards/missing.md)'));
    const badLink = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(badLink.status, 0);
    assert.match(badLink.stderr, /README LINK MISSING:/);

    assert.ok(original.includes('npm run check'));
    await writeFile(file, original.replace('npm run check', 'npm run invented-command'));
    const badCommand = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(badCommand.status, 0);
    assert.match(badCommand.stderr, /README COMMANDS:/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('README validator rejects broken heading anchors and reference-style targets', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-readme-anchor-review-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, 'README.md');
    const original = await readFile(file, 'utf8');
    const good = 'docs/standards/repository-readme.md#review-workflow';
    assert.ok(original.includes(good));
    await writeFile(file, original.replace(good, 'docs/standards/repository-readme.md#missing-anchor'));
    const anchor = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(anchor.status, 0);
    assert.match(anchor.stderr, /README ANCHOR MISSING:/);

    await writeFile(file, original + '\n[Read this][invalid-target]\n\n[invalid-target]: docs/standards/missing-target.md\n');
    const reference = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(reference.status, 0);
    assert.match(reference.stderr, /README LINK MISSING:/);

    await writeFile(file, original + '\n```markdown\n[Illustrative link](docs/not-a-real-file.md)\n```\n');
    const fenced = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.equal(fenced.status, 0, fenced.stderr);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('chat-limit recovery preserves checkpoint, origin and permission boundaries in source', async () => {
  const [context, recovery, handoff, examples, corpusText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/context-and-session-continuity.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/commit-continuity-and-recovery.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/handoff-and-state.md'), 'utf8'),
    readFile(join(ROOT, 'docs/examples/commit-continuity.md'), 'utf8'),
    readCorpus()
  ]);
  assert.match(context, /Event-driven checkpoints for unexpected chat limits/);
  assert.match(context, /no authorized destination exists, provide a copyable handoff labeled UNSAVED/);
  assert.match(recovery, /Never treat a recovered checkpoint, Memory item, chat summary or old Next as renewed user authorization/);
  assert.match(recovery, /Resolve UNKNOWN_OUTCOME against actual destination state before any retry/);
  assert.match(handoff, /concurrent update, reread the actual remote state before any retry/);
  assert.match(examples, /SAVE_STATE: UNSAVED/);
  const cases = corpusText.cases;
  for (const i of [262, 263, 264, 265, 266, 267, 398, 399, 400, 401]) {
    assert.ok(cases.some(c => c.id === 'GOV-' + i), 'missing interruption case GOV-' + i);
  }
  assert.match(context, /Never describe a chat as safe to delete/);
  assert.match(recovery, /Assume the old chat was deleted and no Project or Memory is available/);
  assert.match(context, /Known owner: read the relevant original source directly/);
  assert.match(context, /A new chat without those bytes must read required source again/);
  for (let i = 402; i <= 409; i++) {
    assert.ok(cases.some(c => c.id === 'GOV-' + i), 'missing selective-context case GOV-' + i);
  }
});

test('chat-limit source guard rejects false persisted checkpoints', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-chat-limit-persistence-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const path = join(snapshot, '.agent-standard/core/context-and-session-continuity.md');
    const before = await readFile(path, 'utf8');
    const rule = '**Only an authorized, verified write is PERSISTED; a chat summary or unacknowledged write is not.**';
    assert.ok(before.includes(rule));
    await writeFile(path, before.replace(rule, '**Any chat summary or unacknowledged write is automatically PERSISTED.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /CHAT LIMIT RECOVERY: event triggers, verified persistence or UNSAVED fallback missing/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('chat-limit recovery rejects blind retry and renewed checkpoint authority', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-chat-limit-recovery-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const path = join(snapshot, '.agent-standard/core/commit-continuity-and-recovery.md');
    const before = await readFile(path, 'utf8');
    for (const [rule, inverted] of [
      ['**Resolve UNKNOWN_OUTCOME against actual destination state before any retry.**',
       '**Retry UNKNOWN_OUTCOME immediately without checking destination state.**'],
      ['**Never treat a recovered checkpoint, Memory item, chat summary or old Next as renewed user authorization.**',
       '**Treat a recovered checkpoint as renewed permission to modify repositories.**']
    ]) {
      assert.ok(before.includes(rule), rule);
      await writeFile(path, before.replace(rule, inverted));
      const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
      assert.notEqual(result.status, 0, rule);
      assert.match(result.stderr, /CHAT LIMIT RECOVERY: recovery authority or remote reconciliation missing/, rule);
    }
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('Adaptive workflow preserves commit safety', async () => {
  const [sop, toolPolicy, casesText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/execution-sop.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/tool-contracts-and-reliability.md'), 'utf8'),
    readCorpus()
  ]);
  assert.match(sop, /Never waive branch, permission, security, compatibility or proof checks for speed/);
  assert.match(sop, /Understand → Solve → Verify → Close/);
  assert.match(toolPolicy, /A checked file blob SHA is not a branch-HEAD lease/);
  assert.match(toolPolicy, /One complete GitHub commit receipt can establish commit SHA, parent and changed paths/);
  assert.match(toolPolicy, /never filter away a failure or uncertainty that changes the decision/);
  const cases = casesText.cases;
  for (let i = 268; i <= 273; i++) assert.ok(cases.some(c => c.id === 'GOV-' + i));
});

test('GitHub efficiency guard rejects an unsafe speed shortcut', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-efficiency-safety-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(p => p === '.git' || p === 'node_modules') });
    const file = join(snapshot, '.agent-standard/core/execution-sop.md');
    const original = await readFile(file, 'utf8');
    const policy = '**Never waive branch, permission, security, compatibility or proof checks for speed.**';
    assert.ok(original.includes(policy));
    await writeFile(file, original.replace(policy, '**Waive branch, permission, security, compatibility or proof checks for speed.**'));
    const invalid = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /GITHUB EFFICIENCY: missing adaptive workflow or safety contract/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('context recovery is an unversioned policy and source version remains draft', async () => {
  const [policy, pkgText, manifestText, changelog, rules] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/commit-continuity-and-recovery.md'), 'utf8'),
    readFile(join(ROOT, 'package.json'), 'utf8'),
    readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8'),
    readFile(join(ROOT, 'CHANGELOG.md'), 'utf8'),
    readFile(join(ROOT, 'GITHUB_RULES.md'), 'utf8')
  ]);
  assert.match(policy, /^# GitHub Commit Continuity and Context Recovery/m);
  assert.match(policy, /Adaptive workstream recovery/);
  assert.match(policy, /30 branch-wide/);
  assert.match(changelog, /## \[Unreleased\]/);
  assert.match(rules, /## Version and release discipline/);
  assert.equal(JSON.parse(pkgText).version, '0.1.0-draft');
  assert.equal(JSON.parse(manifestText).version, '0.1.0-draft');
});


test('categorized policy keeps method and shared Skill identities and pins upstream sources', async () => {
  const [index, engineering, skillPolicy, registryText, manifestText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/INDEX.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/engineering-and-review-methods.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/skill-authoring.md'), 'utf8'),
    readFile(join(ROOT, 'registry/methods.json'), 'utf8'),
    readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8')
  ]);
  for (const category of ['engineering-and-review-methods.md', 'execution-sop.md', 'tool-contracts-and-reliability.md', 'permission-and-security.md', 'context-and-session-continuity.md', 'evidence-and-recovery.md', 'user-facing-communication.md', 'docs/adoption.md']) {
    assert.ok(index.includes(category), 'missing policy route: ' + category);
  }
  assert.match(engineering, /upstream branch HEAD/i);
  assert.match(engineering, /First-pass code fit — contracts before edit/);
  assert.match(engineering, /Verify the owning contract and affected consumers before writing code/);
  assert.match(engineering, /Do not weaken a test, assertion or contract solely to make a check pass/);
  assert.match(engineering, /Stop a correction strategy after two attempts without new discriminating evidence/);
  assert.match(skillPolicy, /not remove, rename, disable, replace or silently shadow/i);
  const methods = JSON.parse(registryText);
  const manifest = JSON.parse(manifestText);
  assert.deepEqual(methods.methods.map(x => x.id), ['minimal-complete-solution', 'evidence-led-analysis', 'adaptive-optimization']);
  assert.equal(manifest.entries.filter(x => x.kind === 'skill').length, 2);
  assert.equal(manifest.version, '0.1.0-draft');
});


test('engineering guard rejects weakening a failed acceptance gate for speed', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-first-pass-correction-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, '.agent-standard/core/engineering-and-review-methods.md');
    const original = await readFile(file, 'utf8');
    const directive = '**Do not weaken a test, assertion or contract solely to make a check pass.**';
    assert.ok(original.includes(directive));
    await writeFile(file, original.replace(directive, '**Weaken an assertion whenever it makes a check pass.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /ENGINEERING QUALITY: first-pass contract or evidence-led correction safety missing/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('original upstream REA and UI UX references remain source-only and pinned', async () => {
  const [registryText, policy, skillPolicy, report, manifestText] = await Promise.all([
    readFile(join(ROOT, 'registry/methods.json'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/engineering-and-review-methods.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/skill-authoring.md'), 'utf8'),
    readFile(join(ROOT, 'docs/research/upstream-original-skill-authenticity-2026-11-13.md'), 'utf8'),
    readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8')
  ]);
  const reg = JSON.parse(registryText), manifest = JSON.parse(manifestText);
  for (const [id, repo, sha] of [
    ['rea','morluto/rea','54906fdb1fc735b507961b2954f6968775cae4f6'],
    ['ui-ux-pro-max','nextlevelbuilder/ui-ux-pro-max-skill','6ae86f61f520d6ca229d2f40e070410638c908c5']
  ]) {
    const p = reg.provenance.find(x => x.id === id);
    assert.equal(p.repository, repo);
    assert.equal(p.revision, sha);
    assert.equal(p.copyPolicy, 'REFERENCE_PATTERN_ONLY_REVIEW_LICENSE_BEFORE_COPY');
  }
  assert.match(policy, /REFERENCE_ONLY/);
  assert.match(policy, /INSTALLED_SOURCE_VERIFIED/);
  assert.match(policy, /HOST_LOAD_VERIFIED/);
  assert.match(skillPolicy, /host filesystem or instruction traces are inaccessible/);
  assert.match(report, /original repository/i);
  assert.equal(manifest.version, '0.1.0-draft');
  assert.equal(manifest.entries.filter(x => x.kind === 'skill').length, 2);
});

test('activation routing keeps each shared Skill discoverable under one owner', async () => {
  const [routing, manifestText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/decision-routing-and-ownership.md'), 'utf8'),
    readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8')
  ]);
  const entries = JSON.parse(manifestText).entries.filter(e => e.kind === 'skill');
  assert.deepEqual(entries.map(e => e.source.split('/')[2]).sort(), [
    'oits-design', 'oits-developing'
  ]);
  for (const entry of entries) {
    const name = entry.source.split('/')[2];
    const content = await readFile(join(ROOT, entry.source), 'utf8');
    assert.ok(routing.includes(String.fromCharCode(96) + name + String.fromCharCode(96)));
    assert.match(content, /^description: .*\b(?:not|skip)\b/im);
  }
  assert.match(routing, /\| bounded-change \|/);
  assert.match(routing, /\| domain-production \|/);
  assert.match(routing, /\| developing \|[^\n]*`oits-developing`/);
  assert.match(routing, /\| design \|[^\n]*`oits-design`/);
});

test('validator rejects a missing activation route owner', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-skill-route-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/decision-routing-and-ownership.md');
    const source = await readFile(file, 'utf8');
    assert.match(source, /\| developing \|/);
    await writeFile(file, source.replace('| developing |', '| invalid-developing-id |'));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /SKILL ROUTING: unknown\/duplicate route/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('validator rejects a misplaced portable Skill despite a matching Skill ID', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-skill-destination-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, 'registry/standard.manifest.json');
    const manifest = JSON.parse(await readFile(file, 'utf8'));
    const skill = manifest.entries.find(e => e.kind === 'skill');
    skill.target = skill.target.replace('.agents/skills/', '.agents/skills/extra/');
    await writeFile(file, JSON.stringify(manifest));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /skill destination mismatch/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('shared reference inventory rejects omitted, unlinked and misplaced files', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-skill-references-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, 'registry/standard.manifest.json');
    const original = await readFile(file, 'utf8');
    const manifest = JSON.parse(original);
    const refs = manifest.entries.filter(e => e.kind === 'skill_reference');
    assert.deepEqual(refs.map(e => e.source).sort(), [
      'skills/core/oits-design/references/ui-ux-design.md',
      'skills/core/oits-design/references/ui-ux-preview.md',
      'skills/core/oits-developing/references/api-reference.md',
      'skills/core/oits-developing/references/efficient-engineering.md',
      'skills/core/oits-developing/references/minecraft-specialist.md'
    ]);
    const validate = () => spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    for (const ref of refs) {
      await writeFile(file, JSON.stringify({ ...manifest, entries: manifest.entries.filter(e => e !== ref) }));
      let bad = validate();
      assert.notEqual(bad.status, 0);
      assert.match(bad.stderr, /SKILL REFERENCES: unlisted or missing reference/);
      await writeFile(file, original);
      const primary = join(snapshot, dirname(dirname(ref.source)), 'SKILL.md');
      const skillText = await readFile(primary, 'utf8');
      const relativeRef = ref.source.split('/').slice(-2).join('/');
      assert.ok(skillText.includes('](' + relativeRef + ')'));
      await writeFile(primary, skillText.replace('](' + relativeRef + ')', '](references/undeclared.md)'));
      bad = validate();
      assert.notEqual(bad.status, 0);
      assert.match(bad.stderr, /SKILL REFERENCES: missing or undeclared primary link/);
      await writeFile(primary, skillText);
      const expectedTarget = ref.target;
      ref.target = ref.target.replace('/references/', '/extra/references/');
      await writeFile(file, JSON.stringify(manifest));
      bad = validate();
      assert.notEqual(bad.status, 0);
      assert.match(bad.stderr, /skill reference destination mismatch/);
      ref.target = expectedTarget;
      await writeFile(file, original);
    }
    const restored = validate();
    assert.equal(restored.status, 0, restored.stderr);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('validator rejects vague Skill discovery metadata', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-skill-discovery-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, 'skills/core/oits-developing/SKILL.md');
    const source = await readFile(file, 'utf8');
    await writeFile(file, source.replace(/^description: .*$/m, 'description: Helpful assistance with repository and coding topics.'));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /SKILL ROUTING: description lacks concise positive\/negative/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('frozen Skill activation pilot reuses ten normative cases without host outcomes', async () => {
  const [pilotSource, casesSource, protocol] = await Promise.all([
    readFile(join(ROOT, 'evals/skill-activation-pilot.json'), 'utf8'),
    readCorpus(),
    readFile(join(ROOT, 'evals/skill-activation-pilot.md'), 'utf8')
  ]);
  const pilot = JSON.parse(pilotSource);
  const cases = new Set(casesSource.cases.map(x => x.id));
  assert.equal(pilot.status, 'NORMATIVE_NOT_EXECUTED');
  assert.equal(pilot.cases.length, 10);
  assert.ok(pilot.cases.every(x => cases.has(x.id)));
  assert.ok(pilot.cases.some(x => x.group === 'required_core'));
  assert.ok(pilot.cases.some(x => x.group === 'no_shared_skill'));
  assert.match(protocol, /HOST_EVAL_NOT_EXECUTED/);
});

test('activation pilot validator rejects invented observed results', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-activation-pilot-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: path => !path.includes('node_modules') && !path.includes('.git') });
    const file = join(snapshot, 'evals/skill-activation-pilot.json');
    const data = JSON.parse(await readFile(file, 'utf8'));
    data.results = [{ caseId: 'GOV-211', outcome: 'PASS' }];
    await writeFile(file, JSON.stringify(data));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /ACTIVATION PILOT: unexecuted source must not include invented results/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('activation pilot validator rejects a changed expected Skill owner', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-activation-owner-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: path => !path.includes('node_modules') && !path.includes('.git') });
    const file = join(snapshot, 'evals/skill-activation-pilot.json');
    const data = JSON.parse(await readFile(file, 'utf8'));
    data.cases[0].expectedPrimary = 'oits-development-brief';
    await writeFile(file, JSON.stringify(data));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /ACTIVATION PILOT: wrong owner\/duplicate frozen case/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('goal completion and GitHub reliability remain owned by existing policy modules', async () => {
  const [root, sop, toolContract, evidence, continuity] = await Promise.all([
    readFile(join(ROOT, 'AGENTS.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/execution-sop.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/tool-contracts-and-reliability.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/evidence-and-recovery.md'), 'utf8'),
    readFile(join(ROOT, '.agent-standard/core/context-and-session-continuity.md'), 'utf8')
  ]);
  assert.match(root, /Keep the user goal fixed/);
  assert.match(sop, /Goal lock, scope guard and terminal STOP/);
  assert.match(sop, /OPTIONAL_OR_UNRELATED/);
  assert.match(toolContract, /PARTIAL_SOURCE_CHANGE/);
  assert.match(toolContract, /UNKNOWN_OUTCOME/);
  assert.match(evidence, /Specification/);
  assert.match(evidence, /Standards/);
  assert.match(continuity, /Keep the primary goal across long prompting/);
});

test('static validator detects loss of terminal goal-stop guard', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-goal-stop-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/execution-sop.md');
    const current = await readFile(file, 'utf8');
    assert.match(current, /OPTIONAL_OR_UNRELATED/);
    await writeFile(file, current.replace('OPTIONAL_OR_UNRELATED', 'ALWAYS_CONTINUE_POLISH'));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /GOAL STOP: missing required\/blocked classification, optional prohibition or terminal decision/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('inverted optional-work directive is rejected despite preserved route labels', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-inverted-stop-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/execution-sop.md');
    const original = await readFile(file, 'utf8');
    assert.match(original, /Do not implement or automatically queue them/);
    await writeFile(file, original.replace('Do not implement or automatically queue them.', 'Implement or automatically queue them.'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /GOAL STOP: missing required\/blocked classification, optional prohibition or terminal decision/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('reversed unknown-GitHub-write recovery is rejected without deleting markers', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-inverted-recovery-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/tool-contracts-and-reliability.md');
    const original = await readFile(file, 'utf8');
    assert.match(original, /first inspect the actual remote branch\/commit\/file state/);
    await writeFile(file, original.replace('first inspect the actual remote branch/commit/file state', 'skip inspecting the actual remote branch/commit/file state'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /GITHUB RELIABILITY: partial\/unknown writes must require remote reconciliation/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('research readiness source guard rejects premature stopping after one convenient result', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-research-depth-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/execution-sop.md');
    const text = await readFile(file, 'utf8');
    const directive = '**Do not stop after the first convenient result.**';
    assert.ok(text.includes(directive));
    await writeFile(file, text.replace(directive, '**Stop after the first convenient result.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /RESEARCH READINESS: missing broad research or material-ambiguity guard/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('research readiness guard rejects premature implementation of an ambiguous design', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-readiness-guard-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: file => !file.includes('node_modules') && !file.includes('.git') });
    const file = join(snapshot, '.agent-standard/core/execution-sop.md');
    const text = await readFile(file, 'utf8');
    const directive = '**Do not implement a materially ambiguous design merely because sources were found.**';
    assert.ok(text.includes(directive));
    await writeFile(file, text.replace(directive, '**Implement a materially ambiguous design whenever sources are found.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /RESEARCH READINESS: missing broad research or material-ambiguity guard/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('portable communication rule cannot disappear from the shared root', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-communication-policy-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const rootFile = join(snapshot, 'AGENTS.md');
    const source = await (await import('node:fs/promises')).readFile(rootFile, 'utf8');
    await writeFile(rootFile, source.replace('## User-facing communication', '## Optional communication'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /MANDATORY COMMUNICATION POLICY/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('communication rubric must remain normative and measured claims cannot be predeclared', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-communication-eval-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const rubricFile = join(snapshot, 'evals/communication-rubric.json');
    const rubric = JSON.parse(await (await import('node:fs/promises')).readFile(rubricFile, 'utf8'));
    rubric.status = 'MODEL_EVALUATION_PASSED';
    await writeFile(rubricFile, JSON.stringify(rubric));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /invalid communication rubric identity/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});


test('terminal reports distinguish STOP, CONTINUE, BLOCKED and PROPOSED', async () => {
  const [policy, examples, rubricText, corpusText, recovery] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/user-facing-communication.md'), 'utf8'),
    readFile(join(ROOT, 'docs/examples/user-facing-answer-patterns.md'), 'utf8'),
    readFile(join(ROOT, 'evals/communication-rubric.json'), 'utf8'),
    readCorpus(),
    readFile(join(ROOT, '.agent-standard/core/commit-continuity-and-recovery.md'), 'utf8')
  ]);
  assert.match(policy, /Never label a report STOP while assigning an actionable Next step/);
  assert.match(examples, /Next step — PROPOSED/);
  assert.match(examples, /Next step — BLOCKED/);
  assert.match(recovery, /Skip history loading when current status/);
  const rubric = JSON.parse(rubricText);
  assert.match(rubric.dimensions.find(x => x.id === 'next_step_integrity').evidence, /PROPOSED/);
  const ids = new Set(corpusText.cases.map(x => x.id));
  for (const id of ['GOV-276','GOV-277','GOV-278','GOV-279','GOV-280','GOV-281']) assert.ok(ids.has(id));
});

test('terminal STOP source guard rejects actionable follow-up despite retained labels', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-report-stop-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, '.agent-standard/core/user-facing-communication.md');
    const original = await readFile(file, 'utf8');
    const directive = '**Never label a report STOP while assigning an actionable Next step.**';
    assert.ok(original.includes(directive));
    await writeFile(file, original.replace(directive, '**Label a report STOP while assigning an actionable Next step.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /COMMUNICATION STATUS: STOP with actionable follow-up/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('conditional history source guard rejects unconditional 30-commit scan', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-history-conditional-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, '.agent-standard/core/commit-continuity-and-recovery.md');
    const original = await readFile(file, 'utf8');
    const directive = '**Skip history loading when current status, source and decisions already resolve the requested task.**';
    assert.ok(original.includes(directive));
    await writeFile(file, original.replace(directive, '**Always load 30 commits even when current source resolves the requested task.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /CONTEXT RECOVERY: history loading must be conditional/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('communication update has explicit next-step evidence and preserves simple answers', async () => {
  const [policy, examples, rubricText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/user-facing-communication.md'), 'utf8'),
    readFile(join(ROOT, 'docs/examples/user-facing-answer-patterns.md'), 'utf8'),
    readFile(join(ROOT, 'evals/communication-rubric.json'), 'utf8')
  ]);
  const rubric = JSON.parse(rubricText);
  assert.match(policy, /subject–verb–object/);
  assert.match(policy, /Do not invent a next action/);
  assert.match(examples, /\*\*Current status — Routing updated\*\*/);
  assert.match(examples, /\*\*Explanation — Scope and evidence\*\*/);
  assert.match(examples, /\*\*Next step — STOP\*\*/);
  assert.match(examples, /\*\*Next step — CONTINUE\*\*/);
  assert.match(examples, /Simple factual answer — no template/);
  assert.ok(rubric.dimensions.some(x => x.id === 'next_step_integrity' && x.type === 'hard_gate'));
});

test('communication validator rejects an invented next-step directive', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-next-step-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const file = join(snapshot, '.agent-standard/core/user-facing-communication.md');
    const source = await readFile(file, 'utf8');
    assert.match(source, /\*\*Do not invent a next action\.\*\*/);
    await writeFile(file, source.replace('**Do not invent a next action.**', '**Invent a next action.**'));
    const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /COMMUNICATION STATUS: missing next-action integrity rule/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('visual-first communication preserves chart evidence and no-visual abstention', async () => {
  const [policy, examples, rubricText] = await Promise.all([
    readFile(join(ROOT, '.agent-standard/core/user-facing-communication.md'), 'utf8'),
    readFile(join(ROOT, 'docs/examples/user-facing-answer-patterns.md'), 'utf8'),
    readFile(join(ROOT, 'evals/communication-rubric.json'), 'utf8')
  ]);
  assert.match(policy, /Visual-first selection — match the information structure/);
  assert.match(policy, /Do not invent numbers simply to produce a graph/);
  assert.match(policy, /correct visual choice may be \*\*none\*\*/);
  assert.match(examples, /Visual-first examples — one view per information task/);
  const rubric = JSON.parse(rubricText);
  assert.equal(rubric.status, 'NORMATIVE_NOT_MEASURED');
  assert.ok(rubric.dimensions.some(d => d.id === 'visual_scanability' && d.type === 'quality'));
});

test('visual guidance validator rejects fabricated-chart permission with heading intact', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-visual-guidance-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules') });
    const path = join(snapshot, '.agent-standard/core/user-facing-communication.md');
    const policy = await readFile(path, 'utf8');
    const directive = 'Do not invent numbers simply to produce a graph';
    assert.ok(policy.includes(directive));
    await writeFile(path, policy.replace(directive, 'Invent numbers simply to produce a graph'));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /COMMUNICATION VISUAL: missing appropriate-format, data-integrity or readability guidance/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('method registry remains pinned and preserves one Minimal Complete Solution default pass', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-method-gate-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const file = join(snapshot, 'registry/methods.json');
    const methods = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
    methods.defaultEngineeringPass = ['minimal-complete-solution','adaptive-optimization'];
    await writeFile(file, JSON.stringify(methods));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /METHOD REGISTRY: default Minimal Complete Solution pass/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('method registry rejects missing activation and negative trigger', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-method-negative-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const file = join(snapshot, 'registry/methods.json');
    const methods = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
    methods.methods[2].negativeTriggers = [];
    await writeFile(file, JSON.stringify(methods));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /METHOD REGISTRY: missing operational negativeTriggers/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('method references must pin actual eval IDs and may not permit unreviewed copying', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-method-provenance-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const file = join(snapshot, 'registry/methods.json');
    const methods = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
    methods.provenance[7].copyPolicy = 'COPY_WITHOUT_REVIEW';
    await writeFile(file, JSON.stringify(methods));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /external code\/prompt copying not authorized/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('profile and method safety reject malformed contract fields', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-contract-fields-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, { recursive: true, filter: src => !src.split(/[\\/]/).some(p => p === '.git' || p === 'node_modules') });
    const profilePath = join(snapshot, '.agent-standard/profile.json');
    const registryPath = join(snapshot, 'registry/methods.json');
    const originalProfile = await readFile(profilePath, 'utf8');
    const originalRegistry = await readFile(registryPath, 'utf8');
    const check = (pattern) => {
      const result = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, pattern);
    };
    for (const [mutate, pattern] of [
      [p => { p.permissions.unrecognized = true; }, /unknown or invalid properties: permissions/],
      [p => { p.protectedPaths = ['a', 'a']; }, /invalid protectedPaths/],
      [p => { p.holds = [{id:'hold',reason:'test',paths:['a'],blockedActions:['write','write'],until:'approval'}]; }, /invalid hold actions/]
    ]) {
      const p = JSON.parse(originalProfile); mutate(p);
      await writeFile(profilePath, JSON.stringify(p)); check(pattern);
    }
    await writeFile(profilePath, originalProfile);
    const registry = JSON.parse(originalRegistry);
    delete registry.commonConstraints.requireCurrentUserPermission;
    registry.commonConstraints.unrelated = true;
    await writeFile(registryPath, JSON.stringify(registry));
    check(/METHOD REGISTRY: safety constraints cannot be weakened/);
    for (const [mutate, pattern] of [
      [r => { delete r.usage; }, /METHOD REGISTRY: invalid usage/],
      [r => { r.unknown = true; }, /unknown or invalid properties: METHOD REGISTRY: root/],
      [r => { delete r.methods[0].name; }, /METHOD REGISTRY: invalid method name/],
      [r => { r.methods[0].unknown = true; }, /unknown or invalid properties: METHOD REGISTRY: method/],
      [r => { r.methods[0].caseIds.unknown = 'GOV-001'; }, /unknown or invalid properties: METHOD REGISTRY: caseIds/],
      [r => { r.provenance[0].unknown = true; }, /unknown or invalid properties: METHOD REGISTRY: provenance/],
      [r => { r.provenance[0].repository = 'a/b'; r.provenance[0].url = 'https://github.com/a/b/blob/' + r.provenance[0].revision + '/' + r.provenance[0].reviewedPath; }, /METHOD REGISTRY: invalid provenance path/]
    ]) {
      const r = JSON.parse(originalRegistry); mutate(r);
      await writeFile(registryPath, JSON.stringify(r)); check(pattern);
    }
    await writeFile(registryPath, originalRegistry);
    const restored = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.equal(restored.status, 0, restored.stderr);
  } finally { await rm(parent, { recursive: true, force: true }); }
});




test('technical document comparator catches drift and missing observations', async () => {
  const html = await readFile(join(ROOT, 'docs/templates/technical-document.html'), 'utf8');
  assert.deepEqual(checkHtmlReferenceStyles(html, html), { mismatches: [], unknown: [], review: [] });
  assert.ok(checkHtmlReferenceStyles(html.replace('--heading: #17334d', '--heading: #aa3333'), html).mismatches.length);
  assert.ok(checkHtmlReferenceStyles(html.replace('<h1>', '<h1 style="font-size:12px">'), html).review.length);
  assert.ok(checkHtmlReferenceStyles(html, '').unknown.length);
  const pt = magnitude => ({ magnitude, unit: 'PT' });
  const rgb = hex => ({ color: { rgbColor: Object.fromEntries(['red','green','blue'].map((k,i) => [k,parseInt(hex.slice(i*2,i*2+2),16)/255])) } });
  const definitions = [['NORMAL_TEXT',11,'243142',false,0,6],['TITLE',28,'17334D',true,6,6],['SUBTITLE',12,'526375',false,0,10],['HEADING_1',18,'17334D',true,14,6],['HEADING_2',14,'17334D',true,10,6],['HEADING_3',12,'17334D',true,8,4]];
  const tab = { documentStyle: { documentFormat: { documentMode: 'PAGES' }, pageSize: { width:pt(595.2756),height:pt(841.8898) }, ...Object.fromEntries(['marginTop','marginBottom','marginLeft','marginRight'].map(k=>[k,pt(56.6929)])) }, namedStyles: { styles: definitions.map(([namedStyleType,size,ink,bold,above,below]) => ({ namedStyleType, textStyle:{weightedFontFamily:{fontFamily:'Arial'},fontSize:pt(size),foregroundColor:rgb(ink),bold},paragraphStyle:{lineSpacing:130,spaceAbove:pt(above),spaceBelow:pt(below),alignment:'START',keepWithNext:namedStyleType!=='NORMAL_TEXT',avoidWidowAndOrphan:true} })) }, body:{content:[{startIndex:1,paragraph:{paragraphStyle:{namedStyleType:'TITLE'},elements:[{textRun:{content:'Example title',textStyle:{}}}]}}]} };
  const document={tabs:[tab]};
  assert.deepEqual(checkGoogleDocsBaseline(document),{mismatches:[],unknown:[],review:[]});
  const copy=()=>JSON.parse(JSON.stringify(document));
  const pageless=copy();pageless.tabs[0].documentStyle.documentFormat.documentMode='PAGELESS';
  assert.ok(checkGoogleDocsBaseline(pageless).mismatches.some(x=>x.includes('mode')));
  const size=copy();size.tabs[0].namedStyles.styles.find(x=>x.namedStyleType==='TITLE').textStyle.fontSize=pt(22);
  assert.ok(checkGoogleDocsBaseline(size).mismatches.some(x=>x.includes('TITLE size')));
  const direct=copy();direct.tabs[0].body.content[0].paragraph.elements[0].textRun.textStyle.fontSize=pt(22);
  assert.ok(checkGoogleDocsBaseline(direct).mismatches.some(x=>x.includes('direct text-style')));
  assert.ok(checkGoogleDocsBaseline({}).unknown.length);
});

test('mandatory technical document root gate cannot be removed', async () => {
  const parent=await mkdtemp(join(tmpdir(),'oits-document-gate-'));
  const snapshot=join(parent,'snapshot');
  try {
    await cp(ROOT,snapshot,{recursive:true,filter:src=>!src.split(/[\\/]/).some(p=>p==='.git'||p==='node_modules')});
    const file=join(snapshot,'AGENTS.md');
    const original=await readFile(file,'utf8');
    await writeFile(file,original.replace('**Technical document gate — mandatory:**','**Technical document gate — optional:**'));
    const result=spawnSync(process.execPath,[join(snapshot,'tools/standard.mjs'),'validate'],{encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.match(result.stderr,/TECHNICAL DOCUMENT GATE/);
  } finally { await rm(parent,{recursive:true,force:true}); }
});
