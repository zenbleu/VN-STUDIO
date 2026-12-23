import test from 'node:test';
import assert from 'node:assert/strict';
import { createSamplePetalProject, createProjectFromTemplate } from './templates';
import {
  calculateProjectProgress,
  getReachableNodeIds,
  getReachableSceneIds,
  validateProject,
} from './validation';
import {
  applyVariableMutation,
  createInitialVariableState,
  evaluateCondition,
} from './conditionEval';
import { buildExportPayload, parseImportedProject } from './exportJson';

test('sample Petal in the Pavement project has valid initial state and connected graph', () => {
  const project = createSamplePetalProject();
  assert.equal(project.metadata.title, 'Petal in the Pavement');
  assert.equal(project.chapters.length, 2);
  assert.ok(project.characters.profiles.length >= 3);

  const reachableNodes = getReachableNodeIds(project);
  assert.equal(reachableNodes.size, project.architecture.nodes.length);

  const reachableScenes = getReachableSceneIds(project);
  // sc_ch1_street is intentionally an optional unlinked cutaway scene
  assert.ok(reachableScenes.has('sc_ch1_cafe'));
  assert.ok(reachableScenes.has('sc_ch2_truth'));
  assert.ok(reachableScenes.has('sc_ch2_secret'));
  assert.ok(reachableScenes.has('sc_ch2_merge'));
});

test('validation catches missing character references and uninitialized variables', () => {
  const project = createSamplePetalProject();
  project.chapters[0].scenes[0].blocks.push({
    id: 'blk_broken_char',
    type: 'dialogue',
    characterId: 'chr_does_not_exist',
    text: 'Ghost line',
  });
  project.chapters[0].scenes[0].blocks.push({
    id: 'blk_broken_var',
    type: 'set_variable',
    mutation: { variableId: 'var_missing', operation: 'add', value: 1 },
  });

  const issues = validateProject(project);
  assert.ok(issues.some((i) => i.rule === 'missing_character'));
  assert.ok(issues.some((i) => i.rule === 'uninitialized_variable'));
});

test('condition evaluator and variable mutations work across number, boolean, and text', () => {
  const project = createSamplePetalProject();
  let state = createInitialVariableState(project.variables);

  const trustId = 'var_ren_trust';
  const secretId = 'var_secret_discovered';

  assert.equal(
    evaluateCondition({ variableId: trustId, operator: 'gte', value: 1 }, state, project.variables),
    false,
  );

  state = applyVariableMutation({ variableId: trustId, operation: 'add', value: 2 }, state, project.variables);
  assert.equal(
    evaluateCondition({ variableId: trustId, operator: 'gte', value: 1 }, state, project.variables),
    true,
  );

  state = applyVariableMutation({ variableId: secretId, operation: 'toggle', value: true }, state, project.variables);
  assert.equal(
    evaluateCondition({ variableId: secretId, operator: 'eq', value: true }, state, project.variables),
    true,
  );
});

test('JSON export and import round-trip preserves structure and creates fresh ID', () => {
  const original = createSamplePetalProject();
  const payload = buildExportPayload(original, 'complete');
  const raw = JSON.stringify(payload);
  const imported = parseImportedProject(raw);

  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.notEqual(imported.project.metadata.id, original.metadata.id);
    assert.equal(imported.project.metadata.title, original.metadata.title);
    assert.equal(imported.project.characters.profiles.length, original.characters.profiles.length);
    assert.equal(imported.project.chapters.length, original.chapters.length);
    assert.equal(imported.project.variables.length, original.variables.length);
  }
});

test('progress calculator and template creation work reliably', () => {
  const blank = createProjectFromTemplate('blank', 'My New VN');
  assert.equal(blank.metadata.title, 'My New VN');
  const progress = calculateProjectProgress(blank);
  assert.equal(progress.totalScenes, 1);
  assert.equal(progress.completedScenes, 0);

  const badImport = parseImportedProject('{not valid json');
  assert.equal(badImport.ok, false);
});
