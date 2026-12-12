#!/usr/bin/env node
/**
 * Read-only consistency review of REST snapshots supplied by an operator.
 * No network, Git, CI, cloud runner, localtest, or target repository writes.
 * Caller-supplied JSON is NOT authenticated evidence of GitHub origin.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assessCommitMessage, hasRiskyChangedFiles } from './commit-message-check.mjs';

const SHA=/^[a-f0-9]{40}$/;
const REPO=/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const REF=/^(?!.*\.\.)(?!\/)[A-Za-z0-9._/-]{1,200}$/;
const STATUSES=new Set(['added','modified','removed','renamed','copied','changed','unchanged']);
// Validate portable repository-relative path identities without rejecting
// ordinary dots inside a component. No path is opened by this assessor.
const validPath=value=>typeof value==='string' && value.length>0 &&
  !value.includes('\\') && !value.includes('\0') && !/^[A-Za-z]:/.test(value) &&
  value.split('/').every(part=>part && part!=='.' && part!=='..');

export function reviewGitHubCommitSnapshot(snapshot) {
  const errors=[], warnings=[];
  const stop=()=>({
    state:'REJECTED',errors,warnings,
    origin:'CALLER_SUPPLIED_SNAPSHOT_NOT_AUTHENTICATED',
    proof:'METADATA_ONLY_NOT_RUNTIME_OR_SOURCE_ACCEPTANCE'
  });
  if(!snapshot || snapshot.schemaVersion!==1 || !REPO.test(snapshot.repository||'') ||
     !REF.test(snapshot.selectedBranch||'') || !SHA.test(snapshot.expectedHead||'')) {
    errors.push('INVALID_REQUEST_IDENTITY');
    return stop();
  }
  const branch=snapshot.branchResponse;
  const commit=snapshot.commitResponse;
  if(!branch || branch.name!==snapshot.selectedBranch ||
     !SHA.test(branch.commit?.sha||'')) errors.push('BRANCH_RESPONSE_MISMATCH');
  if(!commit || !SHA.test(commit.sha||'') || typeof commit.commit?.message!=='string') {
    errors.push('COMMIT_RESPONSE_INVALID');
  }
  if(errors.length) return stop();
  if(branch.commit.sha!==snapshot.expectedHead || commit.sha!==snapshot.expectedHead) {
    errors.push('STALE_OR_WRONG_BRANCH_HEAD');
  }
  const expectedURL='https://github.com/'+snapshot.repository+'/commit/'+snapshot.expectedHead;
  if(commit.html_url!==expectedURL) errors.push('COMMIT_REPOSITORY_IDENTITY_MISMATCH');
  if(!Array.isArray(commit.parents) || commit.parents.length!==1 ||
      !SHA.test(commit.parents[0]?.sha||'')) errors.push('PARENT_IDENTITY_INCOMPLETE_OR_MERGE');
  if(snapshot.expectedPreviousHead!==undefined) {
    if(!SHA.test(snapshot.expectedPreviousHead) ||
       commit.parents?.[0]?.sha!==snapshot.expectedPreviousHead) {
      errors.push('EXPECTED_PARENT_MISMATCH');
    }
  } else warnings.push('EXPECTED_PARENT_NOT_SUPPLIED');
  const raw=commit.files;
  if(!Array.isArray(raw) || raw.length===0) {
    errors.push('CHANGED_FILE_LIST_MISSING');
    return {...stop(),changedPaths:[]};
  }
  const seen=new Set(), paths=[], observed=[];
  for(const file of raw) {
    if(!file || !validPath(file.filename) ||
       !STATUSES.has(file.status) || seen.has(file.filename)) {
      errors.push('INVALID_OR_DUPLICATE_CHANGED_FILE_ENTRY');
      continue;
    }
    seen.add(file.filename);
    paths.push(file.filename);
    const entry={path:file.filename,status:file.status};
    if(file.status==='renamed' || file.status==='copied') {
      const previous=file.previous_filename;
      if(previous===undefined || previous===null || previous==='' || previous===file.filename) {
        warnings.push(file.status==='renamed' ? 'RENAME_PREVIOUS_PATH_UNRESOLVED' : 'COPY_PREVIOUS_PATH_UNRESOLVED');
      } else if(!validPath(previous)) {
        errors.push('INVALID_PREVIOUS_PATH_IDENTITY');
      } else {
        entry.previousPath=previous;
      }
    }
    observed.push(entry);
    if(typeof file.patch!=='string') warnings.push('PATCH_UNAVAILABLE_FOR_'+file.filename);
  }
  if(raw.length>=300) warnings.push('FILE_LIST_MAY_BE_PAGINATED');
  const risk=hasRiskyChangedFiles(observed);
  const message=commit.commit.message.trimEnd();
  const subjectOnly=!message.includes('\n');
  let diffText;
  if(subjectOnly && raw.length===1) {
    const file=raw[0];
    if(file && file.status==='modified' && typeof file.patch==='string') {
      const p=file.filename;
      diffText='diff --git a/'+p+' b/'+p+'\n--- a/'+p+
        '\n+++ b/'+p+'\n'+file.patch;
    }
  }
  const format=assessCommitMessage(message,{
    tier:subjectOnly?'trivial':risk?'critical':undefined,
    diffText
  });
  if(format.errors.length) errors.push(...format.errors.map(e=>'MESSAGE: '+e));
  if(/\b(?:EXECUTED_TEST_PASS|LIVE_TARGET_VERIFIED)\b/.test(message)) {
    warnings.push('EXECUTION_RECEIPT_NOT_INSPECTED');
  }
  const state=errors.length ? 'REJECTED' :
    warnings.some(x=>['FILE_LIST_MAY_BE_PAGINATED','EXPECTED_PARENT_NOT_SUPPLIED','RENAME_PREVIOUS_PATH_UNRESOLVED','COPY_PREVIOUS_PATH_UNRESOLVED'].includes(x) || x.startsWith('PATCH_UNAVAILABLE_FOR_')) ? 'INCOMPLETE' :
    'SNAPSHOT_CONSISTENT';
  return {
    state,repository:snapshot.repository,branch:snapshot.selectedBranch,
    head:branch.commit.sha,commit:commit.sha,
    parent:commit.parents?.[0]?.sha??null,
    tier:format.tier,surface:format.surface,surfaceStatus:format.surfaceStatus,
    changedPaths:paths,changedEntries:observed,changedFileCount:raw.length,
    riskDetected:risk,errors,warnings,
    origin:'CALLER_SUPPLIED_SNAPSHOT_NOT_AUTHENTICATED',
    proof:'METADATA_ONLY_NOT_RUNTIME_OR_SOURCE_ACCEPTANCE',
    note:'Re-fetch with an authorized GitHub connector and compare current branch state. A snapshot is not a trusted runtime receipt.'
  };
}

async function main() {
  const path=process.argv[2];
  if(!path || path==='--help') {
    process.stdout.write('Usage: node tools/commit-snapshot-check.mjs GITHUB_REST_SNAPSHOT.json\n');
    return;
  }
  const snapshot=JSON.parse(await readFile(resolve(path),'utf8'));
  const result=reviewGitHubCommitSnapshot(snapshot);
  process.stdout.write(JSON.stringify(result,null,2)+'\n');
  if(result.state!=='SNAPSHOT_CONSISTENT') process.exitCode=1;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  main().catch(e=>{process.stderr.write('SNAPSHOT CHECK FAIL: '+e.message+'\n');process.exitCode=1;});
}
