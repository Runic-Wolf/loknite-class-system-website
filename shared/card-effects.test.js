import assert from 'node:assert/strict';
import test from 'node:test';
import { cardEffectCatalog, cardEffectSupportsPlane, cardFrameEffect, cardMotionEffect } from './card-effects.js';
import { cardMasks } from './card-masks.js';

const allEffects = [...cardEffectCatalog, cardFrameEffect, cardMotionEffect];
const validArtPlanes = new Set(['back', 'smoke', 'mid', 'front', 'custom']);

test('every catalog finish has a supported default target and resolvable default mask', () => {
  for (const effect of cardEffectCatalog) {
    assert.ok(effect.allowedTargets.includes(effect.defaultTarget), `${effect.id} default target must be allowed`);
    assert.ok(effect.summary.length > 0, `${effect.id} needs a useful summary`);
    assert.ok(effect.authorInputs.length > 0, `${effect.id} needs author asset guidance`);
    for (const target of effect.allowedTargets) {
      assert.ok(validArtPlanes.has(target), `${effect.id} has an unknown target: ${target}`);
      assert.equal(cardEffectSupportsPlane(effect, target), true, `${effect.id} does not support declared target ${target}`);
    }
    if (effect.defaultMaskId) {
      assert.ok(cardMasks.some(mask => mask.id === effect.defaultMaskId), `${effect.id} default mask is missing`);
    }
  }
});

test('effect IDs are unique across art, frame, and motion catalogs', () => {
  assert.equal(new Set(allEffects.map(effect => effect.id)).size, allEffects.length);
});

test('silhouette dispersion is unavailable on the opaque background plate', () => {
  const dispersion = cardEffectCatalog.find(effect => effect.id === 'dispersion');

  assert.equal(dispersion.defaultTarget, 'mid');
  assert.equal(cardEffectSupportsPlane(dispersion, 'back'), false);
  assert.equal(cardEffectSupportsPlane(dispersion, 'mid'), true);
  assert.equal(cardEffectSupportsPlane(dispersion, 'front'), true);
  assert.equal(cardEffectSupportsPlane(dispersion, 'extra-05'), true);
});
