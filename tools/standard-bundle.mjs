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
  // Authority/lock shape failures above block the comparison. Once admitted,
  // accumulate independent path findings instead of forcing repair/retry loops.
  // Compare against local canonical bytes and the declared lock, not a verified
  // historical baseline. Never infer that drift is safe to overwrite.
  const findings = [];
  // Retired shared IDs must not coexist with the current bundle. Report conflicts; never delete target files.
  for (const retired of ["oits-repository-audit","oits-development-brief","oits-agent-quality-review","oits-evidence-research","oits-deliverable-review","oits-technical-documentation"]) {
    for (const dir of ['.agents/skills', '.opencode/skills', '.claude/skills', '.codex/skills']) {
      const path = join(target, dir, retired, 'SKILL.md');
      try {
        if (await pathExists(path)) findings.push('RETIRED SHARED SKILL CONFLICT: ' + dir + '/' + retired + '/SKILL.md');
      } catch {
        findings.push('SKILL CONFLICT CHECK INCOMPLETE: ' + dir + '/' + retired + '/SKILL.md');
      }
    }
  }
  const expectedNames = validated.manifest.entries.map(e => e.target).sort();
  const expectedSet = new Set(expectedNames);
  const declaredNames = Object.keys(lock.files).sort();
  const missingLocks = expectedNames.filter(name => !Object.hasOwn(lock.files, name));
  const extraLockCount = declaredNames.filter(name => !expectedSet.has(name)).length;
  if (missingLocks.length || extraLockCount) {
    findings.push('lock path list differs from canonical manifest (missing: ' + missingLocks.length +
      '; extra: ' + extraLockCount + ')');
  }
  for (const entry of validated.manifest.entries) {
    // A missing/unsafe/unreadable target must not be reported as an empty file.
    let liveHash, sourceHash;
    try {
      await ensureRegularPortableFile(ROOT, entry.source);
      sourceHash = sha256(await readFile(join(ROOT, entry.source)));
    } catch {
      findings.push('CANONICAL READ INCOMPLETE: ' + entry.source);
    }
    try {
      await ensureRegularPortableFile(target, entry.target);
      liveHash = sha256(await readFile(join(target, entry.target)));
    } catch (error) {
      findings.push((error?.code === 'ENOENT' ? 'TARGET MISSING: ' : 'TARGET READ INCOMPLETE: ') + entry.target);
    }
    const declared = Object.hasOwn(lock.files, entry.target) ? lock.files[entry.target] : undefined;
    const validDigest = typeof declared === 'string' && /^[0-9a-f]{64}$/.test(declared);
    if (!validDigest) {
      findings.push('LOCK DIGEST MISSING OR INVALID: ' + entry.target);
    }
    if (liveHash !== undefined && sourceHash !== undefined) {
      if (!validDigest) {
        if (liveHash !== sourceHash) findings.push('PARITY DRIFT: ' + entry.target + ' (TARGET_DIFFERS_FROM_CURRENT_LOCK_INVALID)');
      } else {
        if (liveHash !== sourceHash || declared !== sourceHash) {
          const relation = liveHash === sourceHash ? 'LOCK_DIFFERS_FROM_CURRENT' :
            liveHash === declared ? 'TARGET_MATCHES_DECLARED_LOCK_NOT_CURRENT' :
            declared === sourceHash ? 'TARGET_DIFFERS_FROM_CURRENT_AND_LOCK' :
            'TARGET_LOCK_CURRENT_DIFFER';
          findings.push('PARITY DRIFT: ' + entry.target + ' (' + relation + ')');
        }
      }
    } else if (validDigest && sourceHash !== undefined && declared !== sourceHash) {
      findings.push('PARITY DRIFT: ' + entry.target + ' (LOCK_DIFFERS_FROM_CURRENT_TARGET_UNAVAILABLE)');
    } else if (validDigest && liveHash !== undefined && liveHash !== declared) {
      findings.push('PARITY DRIFT: ' + entry.target + ' (TARGET_DIFFERS_FROM_DECLARED_LOCK_CURRENT_UNAVAILABLE)');
    }
    if (entry.kind === 'skill') {
      const skillName = entry.target.split('/').at(-2);
      for (const alt of ['.opencode/skills', '.claude/skills', '.codex/skills']) {
        const shadow = join(target, alt, skillName, 'SKILL.md');
        try {
          if (await pathExists(shadow)) findings.push('POTENTIAL SKILL SHADOW: ' + alt + '/' + skillName + '/SKILL.md');
        } catch {
          findings.push('SKILL SHADOW CHECK INCOMPLETE: ' + alt + '/' + skillName + '/SKILL.md');
        }
      }
    }
  }
  ensure(findings.length === 0, 'PARITY REVIEW FINDINGS (' + findings.length +
    '); declared lock is not authenticated; no overwrite authority.\n' + findings.join('\n'));
  process.stdout.write('PARITY PASS: ' + (staged ? 'STAGING ONLY; NOT ADOPTED' : 'ADOPTION DECLARED; profile present; source commit and effective host NOT_VERIFIED') + '; ' + expectedNames.length + ' canonical files match the local standard SHA-256. SOURCE ONLY; no remote provenance or behavioral/native proof.\n');
}

