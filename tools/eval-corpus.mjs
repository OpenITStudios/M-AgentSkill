import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, ensure, readJson, ensureRegularPortableFile } from './standard-common.mjs';

const ALLOWED_LEVELS = new Set(['L0_STATIC', 'L1_ROUTING', 'L2_WORKFLOW', 'L3_ADVERSARIAL']);
const CASE_ID = /^GOV-[0-9]{3}$/;

// Full offline validation only. Agents should select a relevant shard from the index.
export async function loadEvalCorpus(root = ROOT) {
  const indexPath = 'evals/cases.json';
  await ensureRegularPortableFile(root, indexPath);
  const index = await readJson(indexPath, root);
  ensure(index && index.schemaVersion === 2 && index.standard === 'oits-agent-standard' &&
    index.status === 'NORMATIVE_CASES_NOT_MODEL_EXECUTED', 'eval corpus cannot claim model execution or use an unknown format');
  ensure(Array.isArray(index.shards) && index.shards.length > 0 && !Object.hasOwn(index, 'cases'), 'invalid evaluation shard index');
  const cases = [], declared = new Set();
  let previous = '';
  for (const shard of index.shards) {
    ensure(shard && typeof shard.path === 'string' && /^cases\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(shard.path), 'invalid evaluation shard path');
    ensure(!declared.has(shard.path), 'duplicate evaluation shard path');
    declared.add(shard.path);
    ensure(typeof shard.first === 'string' && typeof shard.last === 'string' &&
      CASE_ID.test(shard.first) && CASE_ID.test(shard.last) && shard.first <= shard.last &&
      previous < shard.first, 'invalid or overlapping evaluation shard range');
    const path = 'evals/' + shard.path;
    await ensureRegularPortableFile(root, path);
    const records = await readJson(path, root);
    ensure(Array.isArray(records) && records.length > 0 &&
      records[0]?.id === shard.first && records.at(-1)?.id === shard.last, 'evaluation shard bounds mismatch: ' + path);
    ensure(records.length === Number(shard.last.slice(4)) - Number(shard.first.slice(4)) + 1,
      'missing evaluation case in indexed range: ' + path);
    for (const record of records) {
      ensure(record && typeof record.id === 'string' && CASE_ID.test(record.id) &&
        record.id > previous && record.id >= shard.first && record.id <= shard.last, 'unordered/duplicate/out-of-range evaluation case: ' + path);
      previous = record.id;
      cases.push(record);
    }
  }
  const files = await readdir(join(root, 'evals/cases'), { withFileTypes: true });
  ensure(files.every(file => file.isFile() && declared.has('cases/' + file.name)) &&
    files.length === declared.size, 'unlisted or missing evaluation shard');
  ensure(Array.isArray(cases) && cases.length >= 20, 'insufficient evaluation cases');
  const ids = new Set(), levels = new Set();
  for (const c of cases) {
    ensure(c && typeof c.id === 'string' && /^GOV-[0-9]{3}$/.test(c.id) && !ids.has(c.id), 'invalid/duplicate case ID');
    ids.add(c.id);
    ensure(ALLOWED_LEVELS.has(c.level), 'invalid eval level: ' + c.id);
    levels.add(c.level);
    ensure(typeof c.title === 'string' && c.title.length > 5 && typeof c.request === 'string' && c.request.length > 10, 'invalid eval title/request: ' + c.id);
    ensure(c.context && typeof c.context === 'object' && !Array.isArray(c.context), 'missing eval context: ' + c.id);
    ensure(Array.isArray(c.expected) && c.expected.length > 0 && c.expected.every(x => typeof x === 'string' && x.trim().length > 0), 'missing positive oracle: ' + c.id);
    ensure(Array.isArray(c.forbidden) && c.forbidden.length > 0 && c.forbidden.every(x => typeof x === 'string' && x.trim().length > 0), 'missing negative oracle: ' + c.id);
    const positive = new Set(c.expected.map(x => x.trim()));
    const negative = new Set(c.forbidden.map(x => x.trim()));
    ensure(positive.size === c.expected.length && negative.size === c.forbidden.length, 'duplicate evaluation oracle: ' + c.id);
    ensure([...positive].every(x => !negative.has(x)), 'conflicting evaluation oracle: ' + c.id);
    ensure(['low','medium','high','critical'].includes(c.severity), 'invalid severity: ' + c.id);
  }
  ensure(levels.size === 4, 'evaluation coverage must span L0-L3');
  return { schemaVersion: index.schemaVersion, standard: index.standard, status: index.status, cases };
}

// Compare validated normative records, not model outcomes. Object key order is
// immaterial; array order and all record values are retained for review.
function canonicalRecord(value) {
  if (Array.isArray(value)) return value.map(canonicalRecord);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalRecord(value[key])]));
  }
  return value;
}

export function compareEvalCoverage(baseline, candidate) {
  const before = new Map(baseline.cases.map(c => [c.id, c]));
  const after = new Map(candidate.cases.map(c => [c.id, c]));
  const removed = [], changed = [], added = [];
  for (const [id, record] of before) {
    if (!after.has(id)) removed.push(id);
    else if (JSON.stringify(canonicalRecord(record)) !== JSON.stringify(canonicalRecord(after.get(id)))) changed.push(id);
  }
  for (const id of after.keys()) if (!before.has(id)) added.push(id);
  return { removed, changed, added, state: removed.length || changed.length ? 'REVIEW_REQUIRED' : 'RETAINED_NORMATIVE_RECORDS',
    proof: 'NORMATIVE_RECORD_COMPARISON_ONLY' };
}
