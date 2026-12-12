import { createHash } from 'node:crypto';
import { readFile, lstat } from 'node:fs/promises';
import { dirname, join, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function ensure(ok, message) {
  if (!ok) throw new Error(message);
}

export function safeRelativePath(value) {
  ensure(typeof value === 'string' && value.length > 0, 'path must be a non-empty string');
  ensure(!isAbsolute(value) && !value.includes('\\') && !value.includes('\0'), 'unsafe path: ' + value);
  const segments = value.split('/');
  ensure(segments.every(s => s !== '' && s !== '.' && s !== '..'), 'unsafe path segments: ' + value);
  return value;
}

// Required instruction text must decode without silent replacement of bad bytes.
// Preserve BOM handling and exact original bytes for existing JSON/digest consumers.
export function decodeUtf8(bytes, label) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { throw new Error('Invalid UTF-8: ' + label); }
}

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export async function readJson(path, base = ROOT) {
  return JSON.parse(decodeUtf8(await readFile(join(base, path)), path));
}

export async function ensureRegularPortableFile(base, name) {
  const checked = safeRelativePath(name);
  let cursor = base;
  const segments = checked.split('/');
  for (let i = 0; i < segments.length; i++) {
    cursor = join(cursor, segments[i]);
    const state = await lstat(cursor);
    ensure(!state.isSymbolicLink(), 'SYMLINK BLOCKED: ' + checked);
    if (i === segments.length - 1) ensure(state.isFile(), 'NOT REGULAR FILE: ' + checked);
    else ensure(state.isDirectory(), 'NOT REGULAR FILE: ' + checked);
  }
}

export async function pathExists(p) {
  try { return await lstat(p); }
  catch (err) { if (err.code === 'ENOENT') return null; throw err; }
}

export function requireKnownKeys(value, keys, label) {
  ensure(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(key => keys.includes(key)), 'unknown or invalid properties: ' + label);
}

