import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ensure, ensureRegularPortableFile, pathExists, requireKnownKeys, decodeUtf8 } from './standard-common.mjs';

export const PROFILE_PATH = '.agent-standard/profile.json';
const PROJECT_POLICY_PATH = '.agent-standard/project-policy.md';
const BLOCKED_ACTIONS = new Set(['write', 'test', 'ci', 'release', 'package', 'deploy', 'delete']);

export function validateProfile(profile) {
  requireKnownKeys(profile, ['schemaVersion','repository','activeBranch','branchPolicy','executionPolicy','permissions','protectedPaths','holds','dataPolicy','note','workflowPolicy','projectPolicyRequired'], 'profile');
  if (Object.hasOwn(profile, 'note')) ensure(typeof profile.note === 'string', 'invalid profile note');
  if (Object.hasOwn(profile, 'projectPolicyRequired')) ensure(typeof profile.projectPolicyRequired === 'boolean', 'invalid projectPolicyRequired');
  ensure(profile && profile.schemaVersion === 1, 'profile schemaVersion must be 1');
  ensure(typeof profile.repository === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(profile.repository), 'invalid repository');
  ensure(typeof profile.activeBranch === 'string' && profile.activeBranch.length > 0, 'activeBranch is required');
  const branch = profile.branchPolicy;
  requireKnownKeys(branch, ['writableBranches','allowAutoBranch','allowAutoPromotion'], 'branchPolicy');
  ensure(branch && Array.isArray(branch.writableBranches), 'branchPolicy.writableBranches required');
  ensure(new Set(branch.writableBranches).size === branch.writableBranches.length && branch.writableBranches.every(b => typeof b === 'string' && b.length > 0), 'invalid writableBranches');
  ensure(branch.allowAutoBranch === false && branch.allowAutoPromotion === false, 'automatic branch/promotion must be disabled');
  const execution = profile.executionPolicy;
  requireKnownKeys(execution, ['ci','tests','nativeProof'], 'executionPolicy');
  ensure(execution && ['disabled','manual_only','normal'].includes(execution.ci), 'invalid CI policy');
  ensure(['on_hold','allowed_when_available'].includes(execution.tests), 'invalid test policy');
  ensure(execution.nativeProof === 'required_when_claimed', 'native proof must be required when claimed');
  const permission = profile.permissions;
  requireKnownKeys(permission, ['crossRepoWrites','mutatingActionsRequireUserIntent','releaseRequiresExplicitApproval'], 'permissions');
  ensure(permission && permission.crossRepoWrites === false, 'cross-repo writes cannot be delegated by profile');
  ensure(permission.mutatingActionsRequireUserIntent === true, 'mutating actions require user intent');
  ensure(permission.releaseRequiresExplicitApproval === true, 'release requires explicit approval');
  ensure(Array.isArray(profile.protectedPaths) && new Set(profile.protectedPaths).size === profile.protectedPaths.length && profile.protectedPaths.every(x => typeof x === 'string' && x.length > 0), 'invalid protectedPaths');
  ensure(Array.isArray(profile.holds), 'holds must be an array');
  const holdIds = new Set();
  for (const h of profile.holds) {
    requireKnownKeys(h, ['id','reason','paths','blockedActions','until'], 'hold');
    ensure(typeof h.id === 'string' && h.id.length > 0 && !holdIds.has(h.id), 'invalid or duplicate hold id');
    holdIds.add(h.id);
    ensure(typeof h.reason === 'string' && h.reason.length > 0, 'hold reason required');
    ensure(Array.isArray(h.paths) && h.paths.every(x => typeof x === 'string' && x.length > 0), 'hold paths required');
    ensure(Array.isArray(h.blockedActions) && h.blockedActions.length > 0 && new Set(h.blockedActions).size === h.blockedActions.length && h.blockedActions.every(x => BLOCKED_ACTIONS.has(x)), 'invalid hold actions');
    ensure(typeof h.until === 'string' && h.until.length > 0, 'hold release rule required');
  }
  ensure(['public-standards-only','public-source-only','private-repository','confidential-project'].includes(profile.dataPolicy), 'invalid data policy');
  // Keep validating profiles from earlier adoptions without requiring the legacy block.
  const surface = profile.workflowPolicy;
  if (surface === undefined) return;
  requireKnownKeys(surface, ['sourceSurface','localValidationSurface','localTestDuringSourcePhase','requestLocaltestFromChatGPT','githubActionsOrCloudTestSubstitution','localValidationRequiresExplicitTransition'], 'workflowPolicy');
  ensure(surface && surface.sourceSurface === 'CHATGPT_GITHUB' && surface.localValidationSurface === 'LOCAL_PC_AGENT', 'invalid two-surface policy');
  ensure(surface.localTestDuringSourcePhase === false && surface.requestLocaltestFromChatGPT === false && surface.githubActionsOrCloudTestSubstitution === false && surface.localValidationRequiresExplicitTransition === true, 'two-surface safety policy cannot be relaxed');
}

// Legacy profiles often declare the fixed policy path in their note.
export async function validateLocalProjectPolicy(base, profile) {
  const required = profile.projectPolicyRequired === true ||
    (profile.note ?? '').includes(PROJECT_POLICY_PATH);
  const present = await pathExists(join(base, PROJECT_POLICY_PATH));
  ensure(!required || present !== null, 'LOCAL PROJECT POLICY REQUIRED: ' + PROJECT_POLICY_PATH);
  if (present === null) return null;
  await ensureRegularPortableFile(base, PROJECT_POLICY_PATH);
  const policy = await readFile(join(base, PROJECT_POLICY_PATH));
  ensure(decodeUtf8(policy, PROJECT_POLICY_PATH).trim().length > 0, 'LOCAL PROJECT POLICY EMPTY: ' + PROJECT_POLICY_PATH);
  // Return the actual validated bytes for consumers that need a fingerprint.
  // Existing validation-only callers can ignore the result.
  return policy;
}

