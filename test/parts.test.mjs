import test from 'node:test';
import assert from 'node:assert/strict';
import { hiddenForModel, partChanges } from '../src/web/parts.mjs';
import { annotation } from '../src/core/review.mjs';

test('version changes keep only hidden parts still present in the new model', () => {
  const parts = [{ id: 'lid' }, { id: 'shaft' }];
  const byId = new Map(parts.map(part => [part.id, part]));
  const previous = new Set(['old-housing', 'shaft']);
  const view = { projection: 'orthographic', zoom: 1, position: [0, 0, 10], center: [0, 0, 0], hidden: [...previous] };
  const comment = { text: 'Check clearance', view };
  assert.throws(() => annotation(comment, { parts }), /Invalid hidden parts/);
  view.hidden = hiddenForModel(previous, byId);
  assert.deepEqual(annotation(comment, { parts }).view.hidden, ['shaft']);
  assert.deepEqual(hiddenForModel(['old-housing', 'old-shaft'], byId), []);
});

test('marks model changes and tracks removals by stable part ID', () => {
  const base = { id: 'base', asset: 'base-mesh', transform: [1, 0, 0] };
  const mount = { id: 'mount', asset: 'mount-mesh' };
  const bolt = { id: 'bolt', asset: 'bolt-mesh' };
  const lid = { id: 'lid', asset: 'lid-mesh' };
  const current = [{ ...base, transform: [1, 5, 0] }, { ...mount, asset: 'revised-mount' }, { ...bolt, label: 'Bolt A', group: ['Hardware'] }, lid];
  assert.deepEqual(partChanges(current, [base, mount, bolt, { id: 'washer' }]), {
    changes: new Map([['base', 'Updated'], ['mount', 'Updated'], ['lid', 'Added']]), removed: 1
  });
  assert.deepEqual(partChanges(current), { changes: new Map(), removed: 0 });
});
