#!/usr/bin/env node
/**
 * Read-only local Git metadata observation against an explicitly supplied SHA.
 * No remote query, fetch, sync, file writes, model invocation or runtime test.
 * The caller must obtain fresh remote identity independently, with authority.
 */
import { spawnSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHA = /^[a-f0-9]{40}$/;
const MAX_BUFFER = 16 * 1024 * 1024;
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_'))),
  GIT_OPTIONAL_LOCKS: '0',
  GIT_NO_REPLACE_OBJECTS: '1',
  GIT_NO_LAZY_FETCH: '1',
  GIT_ALLOW_PROTOCOL: '',
  GIT_TERMINAL_PROMPT: '0'
};

function run(root, args, allowed = [0], input) {
  const child = spawnSync('git', ['-c', 'core.fsmonitor=false', '-c', 'protocol.allow=never', ...args], {
    cwd: root, env, timeout: 15000, maxBuffer: MAX_BUFFER, input,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe']
  });
  // Never echo raw command stderr, config, or possible credentials.
  if (child.error || !allowed.includes(child.status)) throw new Error('GIT_OBSERVATION_FAILED:' + args[0]);
  return child;
}
const decode = buffer => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
const line = (root, ...args) => decode(run(root, args).stdout).trim();
function present(path) {
  try { lstatSync(path); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}
// Resolve all fixed metadata paths in one Git invocation. Git owns linked
// worktree/common-dir routing; never construct these paths under root/.git.
// Its line-framed output must have the exact expected count and suffixes.
const operationNames = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'REBASE_HEAD',
  'rebase-merge', 'rebase-apply', 'sequencer', 'BISECT_START'];
function metadataPaths(root) {
  const names = [...operationNames, 'info/grafts'];
  const args = ['rev-parse', '--path-format=absolute', ...names.flatMap(name => ['--git-path', name])];
  const lines = decode(run(root, args).stdout).split('\n');
  if (lines.pop() !== '' || lines.length !== names.length) throw new Error('AMBIGUOUS_GIT_METADATA_PATHS');
  const paths = lines.map((entry, index) => {
    const path = entry.replace(/\r$/, '');
    const normalized = process.platform === 'win32' ? path.replace(/\\/g, '/') : path;
    if (!isAbsolute(path) || !normalized.endsWith('/' + names[index])) {
      throw new Error('AMBIGUOUS_GIT_METADATA_PATHS');
    }
    return [names[index], path];
  });
  return Object.fromEntries(paths);
}
function headState(root) {
  const head = line(root, 'rev-parse', '--verify', 'HEAD');
  if (!SHA.test(head)) throw new Error('UNSUPPORTED_HEAD_IDENTITY');
  const ref = run(root, ['symbolic-ref', '--quiet', 'HEAD'], [0, 1]);
  return { head, branch: ref.status === 0 ? decode(ref.stdout).trim().replace(/^refs\/heads\//, '') : null };
}
function objectAvailable(root, sha) {
  try { return line(root, 'cat-file', '-t', sha) === 'commit'; }
  catch { return false; }
}
function isAncestor(root, base, end) {
  return run(root, ['merge-base', '--is-ancestor', base, end], [0, 1]).status === 0;
}
// No rename heuristic: both old/new paths survive as delete/add. NUL framing
// preserves spaces, tabs and newlines, and invalid UTF-8 fails closed.
const pathOptions = ['--name-status', '-z', '--no-renames', '--no-ext-diff',
  '--no-textconv', '--no-relative', '--ignore-submodules=none'];
function parsePaths(buffer) {
  const raw = decode(buffer);
  if (!raw) return [];
  const items = raw.split('\0');
  if (items.pop() !== '' || items.length % 2) throw new Error('INCOMPLETE_PATH_METADATA');
  const paths = [];
  for (let i = 0; i < items.length; i += 2) {
    if (!/^[ADMT]$/.test(items[i]) || !items[i + 1]) throw new Error('UNSUPPORTED_PATH_METADATA');
    paths.push({ status: items[i], path: items[i + 1] });
  }
  return paths;
}
function netPaths(root, base, end) {
  return parsePaths(run(root, ['diff', ...pathOptions, base, end, '--']).stdout);
}
function historicalPaths(root, commits) {
  if (!commits.length) return [];
  // One bounded read-only invocation for the full validated interval.
  // -m compares merge commits against each parent, not just their first parent.
  const input = commits.join('\n') + '\n';
  const entries = parsePaths(run(root, ['diff-tree', '--stdin', '-r', '-m',
    '--root', '--no-commit-id', ...pathOptions], [0], input).stdout);
  return [...new Set(entries.map(entry => entry.path))].sort();
}

export function inspectLocalContext({ root, branch, remoteHead, baseline }) {
  if (typeof root !== 'string' || !root || typeof branch !== 'string' || !branch ||
      !SHA.test(remoteHead || '') || (baseline !== undefined && !SHA.test(baseline))) {
    throw new Error('Explicit checkout root, branch and full GitHub commit SHA required; optional baseline must be a full SHA.');
  }
  const result = {
    expectedBranch: branch, suppliedRemoteHead: remoteHead, baseline: baseline ?? null,
    remoteEvidence: 'CALLER_SUPPLIED_SHA_NOT_AUTHENTICATED',
    liveRemoteFreshness: 'NOT_CHECKED', semanticReview: 'NOT_PERFORMED',
    contextReadiness: 'NOT_EVALUATED',
    authorization: 'NOT_EVALUATED', localHead: null, localBranch: null,
    relation: 'UNKNOWN', worktree: 'UNKNOWN', operations: [], blockers: [],
    inventory: { state: baseline === undefined ? 'NOT_REQUESTED' : 'INCOMPLETE' }
  };
  try {
    const cwd = realpathSync(root);
    const actualRoot = realpathSync(line(cwd, 'rev-parse', '--show-toplevel'));
    if (cwd !== actualRoot) throw new Error('EXACT_CHECKOUT_ROOT_REQUIRED');
    run(cwd, ['check-ref-format', 'refs/heads/' + branch]);
    const start = headState(cwd);
    result.localHead = start.head;
    result.localBranch = start.branch;
    if (start.branch !== branch) result.blockers.push('WRONG_OR_DETACHED_BRANCH');
    result.worktree = run(cwd, ['status', '--porcelain=v1', '-z', '--untracked-files=all',
      '--ignore-submodules=none']).stdout.length ? 'CHANGES_PRESENT' : 'CLEAN';
    if (result.worktree !== 'CLEAN') result.blockers.push('LOCAL_CHANGES_REQUIRE_RECONCILIATION');
    const gitPaths = metadataPaths(cwd);
    result.operations = operationNames.filter(name => present(gitPaths[name]));
    if (result.operations.length) result.blockers.push('GIT_OPERATION_IN_PROGRESS');
    const sparse = run(cwd, ['config', '--bool', '--get', 'core.sparseCheckout'], [0, 1]);
    result.sparseCheckout = sparse.status === 0 && decode(sparse.stdout).trim() === 'true';
    if (result.sparseCheckout) result.blockers.push('SPARSE_CHECKOUT_REQUIRES_SOURCE_COVERAGE');
    const shallow = line(cwd, 'rev-parse', '--is-shallow-repository');
    if (!['true', 'false'].includes(shallow)) throw new Error('UNKNOWN_HISTORY_DEPTH');
    const incompleteGraph = shallow === 'true' || present(gitPaths['info/grafts']);
    result.history = incompleteGraph ? 'SHALLOW_OR_GRAFTED' : 'NOT_SHALLOW_OR_GRAFTED';
    const hasRemote = objectAvailable(cwd, remoteHead);
    if (start.head === remoteHead) result.relation = 'MATCHED_SUPPLIED_SHA';
    else if (!hasRemote) result.relation = 'DIFFERENT_REMOTE_OBJECT_UNAVAILABLE';
    else if (!incompleteGraph) {
      result.relation = isAncestor(cwd, start.head, remoteHead) ? 'BEHIND' :
        isAncestor(cwd, remoteHead, start.head) ? 'AHEAD' : 'DIVERGED';
    }
    if (result.relation !== 'MATCHED_SUPPLIED_SHA') result.blockers.push('LOCAL_REMOTE_RECONCILIATION_REQUIRED');

    if (baseline !== undefined) {
      if (!hasRemote || (baseline !== remoteHead && !objectAvailable(cwd, baseline)) || incompleteGraph) {
        result.inventory.reason = 'REQUIRED_OBJECTS_OR_COMPLETE_HISTORY_UNAVAILABLE';
      } else if (baseline === remoteHead) {
        // Identical explicit, available endpoints define an empty commit interval.
        // Preserve every graph/worktree/authority boundary and the output shape.
        result.inventory = { state: 'COMPLETE_COMMIT_AND_NET_PATH_METADATA',
          commits: [], netPaths: [], historicalPaths: [], historicalOnlyPaths: [],
          historicalPathAndSemanticReview: 'REQUIRED_NOT_PERFORMED' };
      } else if (!isAncestor(cwd, baseline, remoteHead)) {
        result.inventory.reason = 'BASELINE_NOT_ANCESTOR_REVIEW_BOTH_HISTORIES';
      } else {
        const raw = line(cwd, 'rev-list', '--topo-order', '--reverse', baseline + '..' + remoteHead, '--');
        const commits = raw ? raw.split(/\r?\n/) : [];
        if (commits.some(sha => !SHA.test(sha)) || new Set(commits).size !== commits.length) {
          throw new Error('INCOMPLETE_COMMIT_METADATA');
        }
        // Publish confirmed interval metadata before the next fallible read.
        // A failed path scan cannot erase an independently observed commit list.
        result.inventory = { state: 'INCOMPLETE', commits,
          historicalPathAndSemanticReview: 'REQUIRED_NOT_PERFORMED' };
        let paths;
        try {
          paths = netPaths(cwd, baseline, remoteHead);
          result.inventory.netPaths = paths;
        } catch {
          result.inventory.reason = 'NET_PATH_METADATA_INCOMPLETE';
        }
        if (paths !== undefined) {
          try {
            const touched = historicalPaths(cwd, commits);
            const touchedSet = new Set(touched);
            const netSet = new Set(paths.map(entry => entry.path));
            if (paths.some(entry => !touchedSet.has(entry.path))) throw new Error('HISTORICAL_PATH_COVERAGE_MISMATCH');
            Object.assign(result.inventory, {
              state: 'COMPLETE_COMMIT_AND_NET_PATH_METADATA',
              historicalPaths: touched,
              historicalOnlyPaths: touched.filter(path => !netSet.has(path))
            });
          } catch {
            result.inventory.reason = 'HISTORICAL_PATH_METADATA_INCOMPLETE';
          }
        }
      }
      if (result.inventory.state === 'INCOMPLETE') result.blockers.push('REVIEW_INTERVAL_INCOMPLETE');
    }
    const end = headState(cwd);
    if (end.head !== start.head || end.branch !== start.branch) {
      result.relation = 'UNKNOWN';
      result.inventory = { state: 'INCOMPLETE', reason: 'LOCAL_HEAD_OR_BRANCH_CHANGED' };
      result.blockers.push('LOCAL_SOURCE_CHANGED_DURING_OBSERVATION');
    }
  } catch (error) {
    result.blockers.push('OBSERVATION_INCOMPLETE');
    // Only expose our bounded reason identifiers, never arbitrary filesystem or Git errors.
    result.observationError = /^[A-Z_]+(?::[a-z-]+)?$/.test(error.message) ? error.message : 'LOCAL_OBSERVATION_FAILED';
    result.relation = 'UNKNOWN';
    if (baseline !== undefined) result.inventory = { state: 'INCOMPLETE', reason: 'OBSERVATION_FAILED' };
  }
  result.state = result.blockers.length ? 'RECONCILIATION_REQUIRED' : 'MATCHED_CLEAN_METADATA';
  result.limit = 'Point-in-time local metadata only; CLEAN means Git-reported status, not exact working-tree byte parity. Verify remote origin/ref freshness, current overlays, workstream and acceptance, rules, semantic review and actual permission separately. No test or host compliance proof.';
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [root, branch, remoteHead, baseline, ...extra] = process.argv.slice(2);
  if (root === '--help' && branch === undefined) {
    process.stdout.write('Usage: node tools/local-context-check.mjs CHECKOUT_ROOT BRANCH REMOTE_SHA [REVIEW_BASE_SHA]\n');
  } else {
    try {
      if (extra.length) throw new Error('Unexpected arguments.');
      const result = inspectLocalContext({ root, branch, remoteHead, baseline });
      process.stdout.write(JSON.stringify(result, null, 2) + '\n');
      if (result.state !== 'MATCHED_CLEAN_METADATA') process.exitCode = 1;
    } catch {
      process.stderr.write('Invalid request. Use --help; supply explicit root, branch and full SHA values.\n');
      process.exitCode = 1;
    }
  }
}
