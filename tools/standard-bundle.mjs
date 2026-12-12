import { readFile, writeFile, mkdir, lstat, realpath } from 'node:fs/promises';
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path';
import { ROOT, ensure, sha256, readJson, ensureRegularPortableFile, pathExists } from './standard-common.mjs';
import { PROFILE_PATH, validateProfile, validateLocalProjectPolicy } from './standard-profile.mjs';

function preventRepoOutput(output) {
  const diff = relative(ROOT, output);
  ensure(diff === '..' || diff.startsWith('..' + sep) || isAbsolute(diff), 'PACKAGE BLOCKED: output cannot be inside the canonical repository');
}

async function preventRedirectedRepoOutput(target) {
  // A lexical outside-repo path can still enter the repo through a symlink.
  let ancestor = dirname(target);
  while (!(await pathExists(ancestor))) {
    const next = dirname(ancestor);
    ensure(next !== ancestor, 'PACKAGE BLOCKED: no existing ancestor');
    ancestor = next;
  }
  const state = await lstat(ancestor);
  ensure(state.isDirectory() && !state.isSymbolicLink(), 'PACKAGE BLOCKED: symlink/non-directory parent');
  const actualAncestor = await realpath(ancestor);
  const projectedTarget = resolve(actualAncestor, relative(ancestor, target));
  preventRepoOutput(projectedTarget);
}

export async function packageBundle(rawTarget, validated) {
  ensure(typeof rawTarget === 'string' && rawTarget.length > 0, 'package requires a fresh output directory');
  const target = resolve(rawTarget);
  preventRepoOutput(target);
  await preventRedirectedRepoOutput(target);
  ensure((await pathExists(target)) === null, 'package destination already exists (no overwrite): ' + target);
  // Only parents may already exist. Claim the final directory exclusively;
  // a concurrent packager must not join an output it did not create.
  await mkdir(dirname(target), { recursive: true });
  await preventRedirectedRepoOutput(target);
  try {
    await mkdir(target);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('package destination already exists (no overwrite): ' + target);
    throw error;
  }
  const files = {};
  for (const entry of validated.manifest.entries) {
    await ensureRegularPortableFile(ROOT, entry.source);
    const bytes = await readFile(join(ROOT, entry.source));
    const dest = join(target, entry.target);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, bytes, { flag: 'wx' });
    files[entry.target] = sha256(bytes);
  }
  const lock = {
    schemaVersion: 1,
    standard: validated.manifest.name,
    version: validated.manifest.version,
    status: 'STAGED_NOT_INSTALLED',
    sourceRepository: 'OpenITStudios/M-AgentSkill',
    sourceCommit: null,
    note: 'Stage only; adoption requires a pinned source commit, a project profile and actual host conformance.',
    files
  };
  const lockFile = join(target, '.agent-standard', 'standard.lock.json');
  await writeFile(lockFile, JSON.stringify(lock, null, 2) + '\n', { flag: 'wx' });
  process.stdout.write('PACKAGE PASS: staged ' + Object.keys(files).length + ' canonical files in ' + target + '; NOT installed.\n');
}

export async function verifyParity(rawTarget, validated) {
  ensure(typeof rawTarget === 'string' && rawTarget.length > 0, 'verify requires a target directory');
  const target = resolve(rawTarget);
  const state = await lstat(target);
  ensure(state.isDirectory() && !state.isSymbolicLink(), 'VERIFY BLOCKED: target must be a real directory');
  await ensureRegularPortableFile(target, '.agent-standard/standard.lock.json');
  const lock = await readJson('.agent-standard/standard.lock.json', target);
  ensure(lock.schemaVersion === 1 && lock.standard === validated.manifest.name && lock.version === validated.manifest.version, 'lock/version mismatch');
  ensure(lock.files && typeof lock.files === 'object' && !Array.isArray(lock.files), 'lock files missing');
  // Historical locks may use the old canonical repository name. This is an identity check, not remote authentication.
  ensure(['OpenITStudios/M-AgentSkill', 'OpenITStudios/AgentSkill'].includes(lock.sourceRepository), 'LOCK SOURCE REPOSITORY MISMATCH');
  const staged = lock.status === 'STAGED_NOT_INSTALLED';
  ensure(staged || lock.status === 'ADOPTED', 'invalid lock status: not staged or adopted');
  if (staged) {
    ensure(lock.sourceCommit === null, 'staging lock must not claim a committed adoption');
  } else {
    ensure(typeof lock.sourceCommit === 'string' && /^[0-9a-f]{40}$/.test(lock.sourceCommit), 'ADOPTION SOURCE SHA REQUIRED');
    ensure((await pathExists(join(target, '.agent-standard/profile.json'))) !== null, 'ADOPTION PROFILE REQUIRED');
    await ensureRegularPortableFile(target, '.agent-standard/profile.json');
    const profile = await readJson(PROFILE_PATH, target);
    validateProfile(profile);
    await validateLocalProjectPolicy(target, profile);
  }
  // Retired shared IDs must not coexist with the current bundle. Report conflicts; never delete target files.
  for (const retired of ["oits-repository-audit","oits-development-brief","oits-agent-quality-review","oits-evidence-research","oits-deliverable-review","oits-technical-documentation"]) {
    for (const dir of ['.agents/skills', '.opencode/skills', '.claude/skills', '.codex/skills']) {
      const path = join(target, dir, retired, 'SKILL.md');
      ensure((await pathExists(path)) === null, 'RETIRED SHARED SKILL CONFLICT: ' + path);
    }
  }
  const expectedNames = validated.manifest.entries.map(e => e.target).sort();
  ensure(JSON.stringify(Object.keys(lock.files).sort()) === JSON.stringify(expectedNames), 'lock path list differs from canonical manifest');
  for (const entry of validated.manifest.entries) {
    await ensureRegularPortableFile(target, entry.target);
    const actual = await readFile(join(target, entry.target));
    const source = await readFile(join(ROOT, entry.source));
    const liveHash = sha256(actual), sourceHash = sha256(source);
    ensure(liveHash === sourceHash && lock.files[entry.target] === sourceHash, 'PARITY DRIFT: ' + entry.target);
    if (entry.kind === 'skill') {
      const skillName = entry.target.split('/').at(-2);
      for (const alt of ['.opencode/skills', '.claude/skills', '.codex/skills']) {
        const shadow = join(target, alt, skillName, 'SKILL.md');
        ensure((await pathExists(shadow)) === null, 'POTENTIAL SKILL SHADOW: ' + shadow);
      }
    }
  }
  process.stdout.write('PARITY PASS: ' + (staged ? 'STAGING ONLY; NOT ADOPTED' : 'ADOPTION DECLARED; profile present; source commit and effective host NOT_VERIFIED') + '; ' + expectedNames.length + ' canonical files match the local standard SHA-256. SOURCE ONLY; no remote provenance or behavioral/native proof.\n');
}

