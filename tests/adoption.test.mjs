import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, appendFile, mkdir, writeFile, readFile, rm, cp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageBundle } from '../tools/standard-bundle.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'tools', 'standard.mjs');
function run(...args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

test('offline package creates verifiable byte-identical bundle, and drift fails', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-agent-standard-'));
  const target = join(parent, 'bundle');
  try {
    const pack = run('package', target);
    assert.equal(pack.status, 0, pack.stderr);
    assert.match(pack.stdout, /NOT installed/);
    const good = run('verify', target);
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /PARITY PASS/);
    const manifest = JSON.parse(await readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8'));
    const refs = manifest.entries.filter(e => e.kind === 'skill_reference');
    assert.ok(refs.length > 0);
    const lock = JSON.parse(await readFile(join(target, '.agent-standard/standard.lock.json'), 'utf8'));
    for (const ref of refs) {
      assert.deepEqual(await readFile(join(target, ref.target)), await readFile(join(ROOT, ref.source)));
      assert.match(lock.files[ref.target], /^[0-9a-f]{64}$/);
    }
    const developer = manifest.entries.find(e => e.source === 'skills/core/oits-developing/SKILL.md');
    const uiRef = refs.find(e => e.source === 'skills/core/oits-design/references/ui-ux-design.md');
    const siblingLink = '../oits-design/references/ui-ux-design.md';
    assert.ok(uiRef);
    assert.ok((await readFile(join(ROOT, developer.source), 'utf8')).includes('](' + siblingLink + ')'));
    assert.equal(resolve(ROOT, dirname(developer.source), siblingLink), resolve(ROOT, uiRef.source));
    assert.equal(resolve(target, dirname(developer.target), siblingLink), resolve(target, uiRef.target));
    const previewRef = refs.find(e => e.source === 'skills/core/oits-design/references/ui-ux-preview.md');
    const previewLink = '../oits-design/references/ui-ux-preview.md';
    assert.ok(previewRef);
    assert.ok((await readFile(join(ROOT, developer.source), 'utf8')).includes('](' + previewLink + ')'));
    assert.equal(resolve(ROOT, dirname(developer.source), previewLink), resolve(ROOT, previewRef.source));
    assert.equal(resolve(target, dirname(developer.target), previewLink), resolve(target, previewRef.target));
    const designer = manifest.entries.find(e => e.source === 'skills/core/oits-design/SKILL.md');
    const minecraftRef = refs.find(e => e.source === 'skills/core/oits-developing/references/minecraft-specialist.md');
    const minecraftLink = '../oits-developing/references/minecraft-specialist.md';
    assert.ok(minecraftRef);
    assert.ok((await readFile(join(ROOT, designer.source), 'utf8')).includes('](' + minecraftLink + ')'));
    assert.equal(resolve(ROOT, dirname(designer.source), minecraftLink), resolve(ROOT, minecraftRef.source));
    assert.equal(resolve(target, dirname(designer.target), minecraftLink), resolve(target, minecraftRef.target));
    for (const ref of refs) {
      await appendFile(join(target, ref.target), '\nUNAUTHORIZED EDIT\n');
      const referenceDrift = run('verify', target);
      assert.notEqual(referenceDrift.status, 0);
      assert.ok(referenceDrift.stderr.includes('PARITY DRIFT: ' + ref.target));
      await writeFile(join(target, ref.target), await readFile(join(ROOT, ref.source)));
    }
    await appendFile(join(target, 'AGENTS.md'), '\nUNAUTHORIZED EDIT\n');
    const bad = run('verify', target);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /PARITY DRIFT/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('one parity review reports independent drift, missing files and shadow without mutation', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-parity-findings-'));
  const target = join(parent, 'bundle');
  try {
    const pack = run('package', target);
    assert.equal(pack.status, 0, pack.stderr);
    const lockPath = join(target, '.agent-standard/standard.lock.json');
    const lock = JSON.parse(await readFile(lockPath, 'utf8'));
    const oldBytes = 'older declared bytes';
    const { createHash } = await import('node:crypto');
    const digest = value => createHash('sha256').update(value).digest('hex');
    await writeFile(join(target, 'AGENTS.md'), oldBytes);
    lock.files['AGENTS.md'] = digest(oldBytes);
    await appendFile(join(target, 'GITHUB_RULES.md'), '\nlocal-only edit\n');
    lock.files['.agent-standard/core/INDEX.md'] = 'a'.repeat(64);
    delete lock.files['.agent-standard/methods.json'];
    const methodsPath = join(target, '.agent-standard/methods.json');
    await appendFile(methodsPath, '\n');
    const modifiedMethods = await readFile(methodsPath);
    lock.files['.agent-standard/core/execution-sop.md'] = 'b'.repeat(64);
    lock.files['.agent-standard/core/skill-authoring.md'] = 'invalid';
    await rm(join(target, '.agent-standard/core/execution-sop.md'));
    const shadow = join(target, '.claude/skills/oits-developing/SKILL.md');
    await mkdir(dirname(shadow), { recursive: true });
    await writeFile(shadow, 'local domain fixture');
    await writeFile(lockPath, JSON.stringify(lock));
    const before = await readFile(lockPath, 'utf8');
    const bad = run('verify', target);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /PARITY DRIFT: AGENTS.md \(TARGET_MATCHES_DECLARED_LOCK_NOT_CURRENT\)/);
    assert.match(bad.stderr, /PARITY DRIFT: GITHUB_RULES.md \(TARGET_DIFFERS_FROM_CURRENT_AND_LOCK\)/);
    assert.match(bad.stderr, /PARITY DRIFT: .agent-standard\/core\/INDEX.md \(LOCK_DIFFERS_FROM_CURRENT\)/);
    assert.match(bad.stderr, /TARGET MISSING: .agent-standard\/core\/execution-sop.md/);
    assert.match(bad.stderr, /LOCK DIGEST MISSING OR INVALID: .agent-standard\/methods.json/);
    assert.match(bad.stderr, /PARITY DRIFT: .agent-standard\/methods.json \(TARGET_DIFFERS_FROM_CURRENT_LOCK_INVALID\)/);
    assert.match(bad.stderr, /PARITY DRIFT: .agent-standard\/core\/execution-sop.md \(LOCK_DIFFERS_FROM_CURRENT_TARGET_UNAVAILABLE\)/);
    assert.match(bad.stderr, /LOCK DIGEST MISSING OR INVALID: .agent-standard\/core\/skill-authoring.md/);
    assert.ok(!bad.stderr.includes('PARITY DRIFT: .agent-standard/core/skill-authoring.md'));
    assert.deepEqual(await readFile(methodsPath), modifiedMethods);
    assert.match(bad.stderr, /POTENTIAL SKILL SHADOW/);
    assert.doesNotMatch(bad.stdout, /PARITY PASS/);
    assert.equal(await readFile(lockPath, 'utf8'), before);
    assert.equal(await readFile(join(target, 'AGENTS.md'), 'utf8'), oldBytes);
    assert.equal(await readFile(shadow, 'utf8'), 'local domain fixture');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('alternate-host duplicate skill ID is rejected', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-agent-shadow-'));
  const target = join(parent, 'bundle');
  try {
    assert.equal(run('package', target).status, 0);
    const shadow = join(target, '.opencode/skills/oits-developing');
    await mkdir(shadow, { recursive: true });
    await writeFile(join(shadow, 'SKILL.md'), '---\nname: oits-developing\ndescription: override\n---\n');
    const bad = run('verify', target);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /POTENTIAL SKILL SHADOW/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('packaging refuses existing paths and writes inside canonical repository', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-agent-safety-'));
  try {
    const existing = run('package', parent);
    assert.notEqual(existing.status, 0);
    assert.match(existing.stderr, /already exists/);
    const insideRepo = run('package', join(ROOT, 'unwanted-bundle'));
    assert.notEqual(insideRepo.status, 0);
    assert.match(insideRepo.stderr, /PACKAGE BLOCKED/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('concurrent staging attempts do not share the same destination', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-package-concurrent-'));
  const target = join(parent, 'nested', 'bundle');
  try {
    const manifest = JSON.parse(await readFile(join(ROOT, 'registry/standard.manifest.json'), 'utf8'));
    const attempts = await Promise.allSettled([
      packageBundle(target, { manifest }),
      packageBundle(target, { manifest })
    ]);
    assert.equal(attempts.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(attempts.filter(x => x.status === 'rejected').length, 1);
    assert.match(attempts.find(x => x.status === 'rejected').reason.message, /destination already exists/);
    const verified = run('verify', target);
    assert.equal(verified.status, 0, verified.stderr);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('an undeclared shared policy module fails inventory validation', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-inventory-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    await writeFile(join(snapshot, '.agent-standard/core/unregistered.md'), '# unregistered\n');
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /CORE INVENTORY/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('offline bundle staging refuses a parent symlink redirected to source', { skip: process.platform === 'win32' }, async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-redirect-'));
  try {
    await symlink(ROOT, join(parent, 'redirect'), 'dir');
    const bad = run('package', join(parent, 'redirect', 'new-output'));
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /PACKAGE BLOCKED/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('rejects unsafe two-surface policy profile even without executing a model', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-surface-policy-'));
  const snapshot = join(parent, 'snapshot');
  try {
    await cp(ROOT, snapshot, {
      recursive: true,
      filter: src => !src.split(/[\\/]/).some(part => part === '.git' || part === 'node_modules')
    });
    const file = join(snapshot, '.agent-standard/profile.json');
    const profile = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
    profile.workflowPolicy = {
      sourceSurface: 'CHATGPT_GITHUB', localValidationSurface: 'LOCAL_PC_AGENT',
      localTestDuringSourcePhase: false, requestLocaltestFromChatGPT: false,
      githubActionsOrCloudTestSubstitution: true, localValidationRequiresExplicitTransition: true
    };
    await writeFile(file, JSON.stringify(profile));
    const bad = spawnSync(process.execPath, [join(snapshot, 'tools/standard.mjs'), 'validate'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /two-surface safety policy cannot be relaxed/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('staging parity cannot masquerade as adopted host without a local profile', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-adoption-gate-'));
  const dest = join(parent, 'bundle');
  try {
    const p = run('package', dest);
    assert.equal(p.status, 0, p.stderr);
    const staged = run('verify', dest);
    assert.equal(staged.status, 0, staged.stderr);
    assert.match(staged.stdout, /STAGING ONLY; NOT ADOPTED/);
    const lockPath = join(dest, '.agent-standard/standard.lock.json');
    const lock = JSON.parse(await (await import('node:fs/promises')).readFile(lockPath, 'utf8'));
    assert.equal(lock.sourceRepository, 'OpenITStudios/M-AgentSkill');
    lock.status = 'ADOPTED';
    lock.sourceCommit = 'a'.repeat(40);
    await writeFile(lockPath, JSON.stringify(lock));
    const invalid = run('verify', dest);
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /ADOPTION PROFILE REQUIRED/);

    // A syntactically valid declared SHA is not remotely authenticated by offline parity.
    await writeFile(join(dest, '.agent-standard/profile.json'), await readFile(join(ROOT, '.agent-standard/profile.json'), 'utf8'));
    const declared = run('verify', dest);
    assert.equal(declared.status, 0, declared.stderr);
    assert.match(declared.stdout, /ADOPTION DECLARED; profile present; source commit and effective host NOT_VERIFIED/);
    lock.sourceRepository = 'OpenITStudios/AgentSkill';
    await writeFile(lockPath, JSON.stringify(lock));
    assert.equal(run('verify', dest).status, 0, 'historical canonical identity must remain compatible');
    lock.sourceRepository = 'example/unrelated';
    await writeFile(lockPath, JSON.stringify(lock));
    const wrongSource = run('verify', dest);
    assert.notEqual(wrongSource.status, 0);
    assert.match(wrongSource.stderr, /LOCK SOURCE REPOSITORY MISMATCH/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('adoption verifies required and present local policy without claiming host loading', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-adoption-local-policy-'));
  const dest = join(parent, 'bundle');
  try {
    const packed = run('package', dest);
    assert.equal(packed.status, 0, packed.stderr);
    const lockPath = join(dest, '.agent-standard/standard.lock.json');
    const lock = JSON.parse(await readFile(lockPath, 'utf8'));
    lock.status = 'ADOPTED';
    lock.sourceCommit = 'a'.repeat(40);
    await writeFile(lockPath, JSON.stringify(lock));
    const profilePath = join(dest, '.agent-standard/profile.json');
    const policyPath = join(dest, '.agent-standard/project-policy.md');
    const profile = JSON.parse(await readFile(join(ROOT, '.agent-standard/profile.json'), 'utf8'));
    const setProfile = async changes => writeFile(profilePath, JSON.stringify({...profile, ...changes}));
    const reject = pattern => {
      const result = run('verify', dest);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, pattern);
    };
    await setProfile({projectPolicyRequired: true});
    reject(/LOCAL PROJECT POLICY REQUIRED/);
    await setProfile({projectPolicyRequired: 'true'});
    reject(/invalid projectPolicyRequired/);
    await setProfile({projectPolicyRequired: false, note: 'Read .agent-standard/project-policy.md'});
    reject(/LOCAL PROJECT POLICY REQUIRED/);
    await setProfile({dataPolicy: 'public-source-only'});
    const optional = run('verify', dest);
    assert.equal(optional.status, 0, optional.stderr);
    await writeFile(policyPath, '  \n');
    reject(/LOCAL PROJECT POLICY EMPTY/);
    await rm(policyPath);
    if (process.platform !== 'win32') {
      await symlink(join(ROOT, 'AGENTS.md'), policyPath);
      reject(/SYMLINK BLOCKED/);
      await rm(policyPath);
    }
    await mkdir(policyPath);
    reject(/NOT REGULAR FILE/);
    await rm(policyPath, {recursive: true});
    await writeFile(policyPath, '# Local policy\n\nPreserve local holds.\n');
    await setProfile({projectPolicyRequired: true, dataPolicy: 'public-source-only'});
    const accepted = run('verify', dest);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.match(accepted.stdout, /source commit and effective host NOT_VERIFIED/);
  } finally {
    await rm(parent, {recursive: true, force: true});
  }
});

test('offline staging bundle method catalog is checked byte-for-byte', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-method-parity-'));
  const target = join(parent, 'bundle');
  try {
    const pack = run('package', target);
    assert.equal(pack.status, 0, pack.stderr);
    assert.equal(run('verify', target).status, 0);
    await appendFile(join(target, '.agent-standard/methods.json'), '\nUNAUTHORIZED CHANGE\n');
    const bad = run('verify', target);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /PARITY DRIFT: .agent-standard\/methods.json/);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});


test('current bundle rejects retired shared IDs without deleting local files', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-retired-skill-'));
  const target = join(parent, 'bundle');
  try {
    assert.equal(run('package', target).status, 0);
    const retained = join(target, '.agents/skills/oits-repository-audit/SKILL.md');
    await mkdir(dirname(retained), { recursive: true });
    await writeFile(retained, 'historical shared Skill');
    const bad = run('verify', target);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /RETIRED SHARED SKILL CONFLICT/);
    assert.equal(await readFile(retained, 'utf8'), 'historical shared Skill');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});
