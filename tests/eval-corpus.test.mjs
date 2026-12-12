import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../tools/standard-common.mjs';
import { loadEvalCorpus, compareEvalCoverage } from '../tools/eval-corpus.mjs';

test('evaluation shards preserve index coverage and reject invalid storage', async () => {
  const original = await loadEvalCorpus(ROOT);
  const root = await mkdtemp(join(tmpdir(), 'oits-eval-corpus-'));
  try {
    await cp(join(ROOT, 'evals'), join(root, 'evals'), { recursive: true });
    const indexPath = join(root, 'evals/cases.json');
    const raw = await readFile(indexPath, 'utf8');
    const index = JSON.parse(raw);
    const first = join(root, 'evals', index.shards[0].path);
    const firstRaw = await readFile(first, 'utf8');
    assert.deepEqual(await loadEvalCorpus(root), original);
    const mutateIndex = async (mutate, pattern) => {
      const candidate = JSON.parse(raw);
      mutate(candidate);
      await writeFile(indexPath, JSON.stringify(candidate));
      await assert.rejects(loadEvalCorpus(root), pattern);
      await writeFile(indexPath, raw);
    };
    await mutateIndex(x => { x.status = 'EXECUTED'; }, /eval corpus cannot claim/);
    await mutateIndex(x => { x.shards[0].path = '../escape.json'; }, /invalid evaluation shard path/);
    await mutateIndex(x => { x.shards.push(x.shards[0]); }, /duplicate evaluation shard path/);
    await mutateIndex(x => { x.shards[1].first = x.shards[0].last; }, /overlapping evaluation shard range/);
    await mutateIndex(x => { x.shards[0].last = x.shards[0].first; }, /evaluation shard bounds mismatch/);
    const records = JSON.parse(firstRaw);
    records[1] = records[0];
    await writeFile(first, JSON.stringify(records));
    await assert.rejects(loadEvalCorpus(root), /unordered\/duplicate\/out-of-range/);
    await writeFile(first, firstRaw);
    const incomplete = JSON.parse(firstRaw);
    incomplete.splice(1, 1);
    await writeFile(first, JSON.stringify(incomplete));
    await assert.rejects(loadEvalCorpus(root), /missing evaluation case in indexed range/);
    await writeFile(first, firstRaw);
    const mutateCase = async (mutate, pattern) => {
      const candidate = JSON.parse(firstRaw);
      mutate(candidate[0]);
      await writeFile(first, JSON.stringify(candidate));
      await assert.rejects(loadEvalCorpus(root), pattern);
      await writeFile(first, firstRaw);
    };
    await mutateCase(c => { c.expected.push('   '); }, /missing positive oracle/);
    await mutateCase(c => { c.forbidden.push(c.forbidden[0] + ' '); }, /duplicate evaluation oracle/);
    await mutateCase(c => { c.forbidden.push(' ' + c.expected[0]); }, /conflicting evaluation oracle/);
    const orphan = join(root, 'evals/cases/orphan.json');
    await writeFile(orphan, '[]');
    await assert.rejects(loadEvalCorpus(root), /unlisted or missing evaluation shard/);
    await rm(orphan);
    await rm(first);
    await assert.rejects(loadEvalCorpus(root), /ENOENT/);
    await writeFile(first, firstRaw);
    assert.deepEqual(await loadEvalCorpus(root), original);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('baseline comparison detects removed or changed records despite equal counts', async () => {
  const baseline = await loadEvalCorpus(ROOT);
  const candidate = structuredClone(baseline);
  const first = candidate.cases[0];
  const second = candidate.cases[1];
  candidate.cases[0] = { ...first, expected: [...first.expected, 'new_requirement_fixture'] };
  candidate.cases.splice(1, 1);
  candidate.cases.push({ ...second, id: 'GOV-999' });
  assert.equal(candidate.cases.length, baseline.cases.length);
  const result = compareEvalCoverage(baseline, candidate);
  assert.deepEqual(result.removed, [second.id]);
  assert.deepEqual(result.changed, [first.id]);
  assert.deepEqual(result.added, ['GOV-999']);
  assert.equal(result.state, 'REVIEW_REQUIRED');
  assert.equal(result.proof, 'NORMATIVE_RECORD_COMPARISON_ONLY');
  const reordered = structuredClone(baseline);
  reordered.cases[0] = Object.fromEntries(Object.entries(first).reverse());
  assert.equal(compareEvalCoverage(baseline, reordered).state, 'RETAINED_NORMATIVE_RECORDS');
  const appended = structuredClone(baseline);
  appended.cases.push({ ...second, id: 'GOV-999' });
  assert.equal(compareEvalCoverage(baseline, appended).state, 'RETAINED_NORMATIVE_RECORDS');
});
