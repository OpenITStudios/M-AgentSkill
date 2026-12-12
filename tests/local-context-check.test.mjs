import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectLocalContext } from '../tools/local-context-check.mjs';

test('local context metadata distinguishes stale, divergent, dirty and incomplete observations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oits-context-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const commit = message => {
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
      '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  const check = (remoteHead, baseline, branch = 'Local', checkout = root) =>
    inspectLocalContext({ root: checkout, branch, remoteHead, baseline });
  try {
    git('init', '-b', 'Local');
    await writeFile(join(root, 'old name.txt'), 'base\n');
    git('add', '--', 'old name.txt');
    const base = commit('base');
    git('mv', 'old name.txt', 'new name.txt');
    await writeFile(join(root, 'temporary.txt'), 'transient\n');
    git('add', '--', 'temporary.txt');
    const first = commit('rename and temporary file');
    git('rm', '--', 'temporary.txt');
    commit('remove temporary file');
    for (let i = 0; i < 31; i++) commit('history ' + i);
    const latest = git('rev-parse', 'HEAD');

    const current = check(latest, base);
    assert.equal(current.state, 'MATCHED_CLEAN_METADATA');
    assert.equal(current.liveRemoteFreshness, 'NOT_CHECKED');
    assert.equal(current.remoteEvidence, 'CALLER_SUPPLIED_SHA_NOT_AUTHENTICATED');
    assert.equal(current.semanticReview, 'NOT_PERFORMED');
    assert.equal(current.contextReadiness, 'NOT_EVALUATED');
    assert.equal(current.authorization, 'NOT_EVALUATED');
    assert.equal(current.inventory.state, 'COMPLETE_COMMIT_AND_NET_PATH_METADATA');
    assert.equal(current.inventory.commits.length, 33);
    assert.ok(current.inventory.commits.includes(first));
    assert.deepEqual([...current.inventory.netPaths].sort((a, b) => a.path.localeCompare(b.path)), [
      { status: 'A', path: 'new name.txt' }, { status: 'D', path: 'old name.txt' }
    ]);
    assert.deepEqual(current.inventory.historicalPaths, ['new name.txt', 'old name.txt', 'temporary.txt']);
    assert.deepEqual(current.inventory.historicalOnlyPaths, ['temporary.txt']);
    const emptyInterval = check(latest, latest);
    assert.deepEqual(emptyInterval.inventory, {
      state: 'COMPLETE_COMMIT_AND_NET_PATH_METADATA',
      commits: [], netPaths: [], historicalPaths: [], historicalOnlyPaths: [],
      historicalPathAndSemanticReview: 'REQUIRED_NOT_PERFORMED'
    });
    assert.equal(emptyInterval.contextReadiness, 'NOT_EVALUATED');
    assert.equal(current.inventory.historicalPathAndSemanticReview, 'REQUIRED_NOT_PERFORMED');
    const withoutBaseline = check(latest);
    assert.equal(withoutBaseline.inventory.state, 'NOT_REQUESTED');
    assert.equal(withoutBaseline.contextReadiness, 'NOT_EVALUATED');
    assert.ok(check(latest, base, 'Other').blockers.includes('WRONG_OR_DETACHED_BRANCH'));
    assert.equal(check(base).relation, 'AHEAD');
    assert.equal(check('f'.repeat(40), base).relation, 'DIFFERENT_REMOTE_OBJECT_UNAVAILABLE');
    assert.equal(check(latest, 'f'.repeat(40)).inventory.state, 'INCOMPLETE');
    // A shallow graph must never be presented as a complete reviewed interval.
    await writeFile(join(root, '.git', 'shallow'), latest + '\n');
    assert.equal(check(latest, base).inventory.state, 'INCOMPLETE');
    assert.equal(check(latest, latest).inventory.state, 'INCOMPLETE');
    await rm(join(root, '.git', 'shallow'));

    await writeFile(join(root, 'untracked.txt'), 'preserve');
    const dirty = check(latest, base);
    assert.equal(dirty.worktree, 'CHANGES_PRESENT');
    assert.equal(dirty.state, 'RECONCILIATION_REQUIRED');
    assert.equal(git('status', '--short'), '?? untracked.txt');
    await rm(join(root, 'untracked.txt'));
    await writeFile(join(root, 'new name.txt'), 'staged\n');
    git('add', '--', 'new name.txt');
    await writeFile(join(root, 'new name.txt'), 'unstaged\n');
    assert.equal(check(latest, base).worktree, 'CHANGES_PRESENT');
    assert.equal(git('status', '--porcelain=v1', '-z'), 'MM new name.txt\0');
    git('reset', '--hard', latest); // isolated disposable fixture only
    await writeFile(join(root, '.git', 'MERGE_HEAD'), base + '\n');
    assert.ok(check(latest).blockers.includes('GIT_OPERATION_IN_PROGRESS'));
    await rm(join(root, '.git', 'MERGE_HEAD'));
    await mkdir(join(root, 'nested'));
    assert.equal(check(latest, base, 'Local', join(root, 'nested')).state, 'RECONCILIATION_REQUIRED');

    git('branch', 'remote-fixture', latest);
    git('reset', '--hard', base); // isolated disposable fixture only
    assert.equal(check(latest, base).relation, 'BEHIND');
    const diverged = commit('local-only');
    assert.equal(check(latest, base).relation, 'DIVERGED');
    assert.equal(check(latest, diverged).inventory.reason, 'BASELINE_NOT_ANCESTOR_REVIEW_BOTH_HISTORIES');
    assert.equal(git('rev-parse', 'HEAD'), diverged);
    assert.equal(git('status', '--short'), '');
    git('checkout', '--detach', latest);
    assert.ok(check(latest).blockers.includes('WRONG_OR_DETACHED_BRANCH'));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('historical inventory includes retained merge-only changes and transient paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oits-context-merge-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false',
    ...args], { cwd: root, encoding: 'utf8' }).trim();
  const commitFile = async (name, contents) => {
    await writeFile(join(root, name), contents);
    git('add', '--', name);
    git('commit', '-m', name);
  };
  try {
    git('init', '-b', 'Local');
    await commitFile('base.txt', 'base');
    const baseline = git('rev-parse', 'HEAD');
    git('checkout', '-b', 'side');
    await commitFile('side.txt', 'side');
    const side = git('rev-parse', 'HEAD');
    git('checkout', 'Local');
    await commitFile('local.txt', 'local');
    git('merge', '--no-commit', '--no-ff', 'side');
    await writeFile(join(root, 'merge-only.txt'), 'merge resolution');
    await writeFile(join(root, 'merge-transient.txt'), 'temporary merge output');
    git('add', '--', 'merge-only.txt', 'merge-transient.txt');
    git('commit', '-m', 'merge with resolution');
    const merge = git('rev-parse', 'HEAD');
    git('rm', '--', 'merge-transient.txt');
    git('commit', '-m', 'remove transient merge path');
    const remoteHead = git('rev-parse', 'HEAD');
    const result = inspectLocalContext({ root, branch: 'Local', remoteHead, baseline });
    assert.equal(result.state, 'MATCHED_CLEAN_METADATA');
    assert.equal(result.inventory.commits.length, 4);
    assert.ok(result.inventory.commits.includes(side));
    assert.ok(result.inventory.commits.includes(merge));
    assert.ok(result.inventory.netPaths.some(entry => entry.path === 'merge-only.txt'));
    assert.deepEqual(result.inventory.historicalPaths, ['local.txt', 'merge-only.txt', 'merge-transient.txt', 'side.txt']);
    assert.deepEqual(result.inventory.historicalOnlyPaths, ['merge-transient.txt']);
    assert.equal(result.semanticReview, 'NOT_PERFORMED');
    assert.equal(git('rev-parse', 'HEAD'), remoteHead);
    assert.equal(git('status', '--porcelain=v1'), '');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('batched metadata paths honor linked worktree and shared graph state', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'oits-context-linked-'));
  const main = join(parent, 'main');
  const linked = join(parent, 'linked with spaces');
  await mkdir(main);
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false',
    ...args], { cwd, encoding: 'utf8' }).trim();
  try {
    git(main, 'init', '-b', 'Local');
    git(main, 'commit', '--allow-empty', '-m', 'fixture');
    const head = git(main, 'rev-parse', 'HEAD');
    git(main, 'worktree', 'add', '-b', 'Linked', linked);
    const check = () => inspectLocalContext({ root: linked, branch: 'Linked', remoteHead: head, baseline: head });
    assert.equal(check().state, 'MATCHED_CLEAN_METADATA');
    const marker = git(linked, 'rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD');
    await writeFile(marker, head + '\n');
    assert.ok(check().blockers.includes('GIT_OPERATION_IN_PROGRESS'));
    assert.ok(check().operations.includes('MERGE_HEAD'));
    const mainResult = inspectLocalContext({ root: main, branch: 'Local', remoteHead: head });
    assert.ok(!mainResult.operations.includes('MERGE_HEAD'));
    await rm(marker);
    assert.equal(check().state, 'MATCHED_CLEAN_METADATA');
    const graft = git(linked, 'rev-parse', '--path-format=absolute', '--git-path', 'info/grafts');
    await mkdir(join(graft, '..'), { recursive: true });
    await writeFile(graft, head + '\n');
    const grafted = check();
    assert.equal(grafted.history, 'SHALLOW_OR_GRAFTED');
    assert.equal(grafted.inventory.state, 'INCOMPLETE');
    await rm(graft);
  } finally { await rm(parent, { recursive: true, force: true }); }
});

test('missing remote tree retains observed commits without claiming path coverage', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oits-context-missing-tree-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false',
    '-c', 'gc.auto=0', ...args], { cwd: root, encoding: 'utf8' }).trim();
  try {
    git('init', '-b', 'Local');
    git('commit', '--allow-empty', '-m', 'base');
    const baseline = git('rev-parse', 'HEAD');
    git('checkout', '-b', 'RemoteFixture');
    await writeFile(join(root, 'new.txt'), 'fixture');
    git('add', 'new.txt');
    git('commit', '-m', 'remote fixture');
    const remoteHead = git('rev-parse', 'HEAD');
    const tree = git('rev-parse', 'HEAD^{tree}');
    git('checkout', 'Local');
    // Remove only a loose object in this disposable test repository.
    await rm(join(root, '.git', 'objects', tree.slice(0, 2), tree.slice(2)));
    const result = inspectLocalContext({ root, branch: 'Local', remoteHead, baseline });
    assert.equal(result.relation, 'BEHIND');
    assert.equal(result.inventory.state, 'INCOMPLETE');
    assert.equal(result.inventory.reason, 'NET_PATH_METADATA_INCOMPLETE');
    assert.deepEqual(result.inventory.commits, [remoteHead]);
    assert.equal(result.inventory.netPaths, undefined);
    assert.ok(result.blockers.includes('REVIEW_INTERVAL_INCOMPLETE'));
    assert.equal(result.contextReadiness, 'NOT_EVALUATED');
    assert.equal(git('rev-parse', 'HEAD'), baseline);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('invalid identity cannot be used as a Git revision expression', () => {
  assert.throws(() => inspectLocalContext({ root: '.', branch: 'Local', remoteHead: 'HEAD~1' }), /full GitHub commit SHA/);
});
