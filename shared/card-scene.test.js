import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeLegacySceneFlair, defaultSceneLayer, validNewSceneEffectTargets } from './card-scene.js';
import { normalizeCardVisualRecipe } from './card-visual-recipe.js';

const legacyScene = (patch = {}) => ({
  back: defaultSceneLayer('back'),
  front: { ...defaultSceneLayer('front'), flair: true, ...patch },
});

test('legacy flair separates into an explicit breakout and Bushi frame petals', () => {
  const normalized = normalizeLegacySceneFlair(legacyScene(), { hasFrontSource: true, bushiFrame: true });

  assert.equal(normalized.front.breakout, true);
  assert.equal(Object.hasOwn(normalized.front, 'flair'), false);
  assert.equal(normalized.back.framePetals, true);
});

test('explicit breakout and frame-petal values override legacy inference independently', () => {
  const normalized = normalizeLegacySceneFlair(legacyScene({ breakout: false }), { hasFrontSource: true, bushiFrame: true });

  assert.equal(normalized.front.breakout, false);
  assert.equal(normalized.back.framePetals, true);

  const petalsOff = normalizeLegacySceneFlair({
    ...legacyScene(), back: { ...defaultSceneLayer('back'), framePetals: false },
  }, { hasFrontSource: true, bushiFrame: true });
  assert.equal(petalsOff.back.framePetals, false);
});

test('legacy flair does not create Bushi petals without the foreground or on another frame', () => {
  const withoutForeground = normalizeLegacySceneFlair(legacyScene(), { hasFrontSource: false, bushiFrame: true });
  const otherFrame = normalizeLegacySceneFlair(legacyScene(), { hasFrontSource: true, bushiFrame: false });

  assert.equal(withoutForeground.back.framePetals, undefined);
  assert.equal(otherFrame.back.framePetals, undefined);
  assert.equal(withoutForeground.front.breakout, true);
  assert.equal(otherFrame.front.breakout, true);
});

test('legacy false flair stays off and migration does not mutate the stored record', () => {
  const stored = legacyScene({ flair: false });
  const normalized = normalizeLegacySceneFlair(stored, { hasFrontSource: true, bushiFrame: true });

  assert.equal(normalized.front.breakout, false);
  assert.equal(normalized.back.framePetals, undefined);
  assert.equal(stored.front.flair, false);
  assert.equal(Object.hasOwn(stored.front, 'breakout'), false);
});

test('Unity recipe uses explicit plane breakout and independent Bushi petals', () => {
  const recipe = normalizeCardVisualRecipe({
    id: 'legacy-card',
    visualProfile: 'full-art-v1',
    sceneBackPath: 'media_vault/cards/legacy/back.webp',
    sceneMidPath: 'media_vault/cards/legacy/subject.webp',
    sceneFrontPath: 'media_vault/cards/legacy/front.webp',
    scenePosterPath: 'media_vault/cards/legacy/poster.webp',
    sceneSettings: legacyScene(),
  }, { frameId: 'bushi.v1', visualRevision: 1 });

  const foreground = recipe.planes.find(plane => plane.id === 'front');
  assert.equal(foreground.clip, 'breakout');
  assert.equal(foreground.anchorTo, 'mid');
  assert.equal(recipe.framePetals, true);
});

test('new effect passes must use catalog-supported planes', () => {
  const unsupported = {
    back: { ...defaultSceneLayer('back'), foilPasses: { shadow: { maskPath: null, intensity: 38 } } },
  };
  const supported = {
    mid: { ...defaultSceneLayer('mid'), foilPasses: { shadow: { maskPath: null, intensity: 38 } } },
  };

  assert.equal(validNewSceneEffectTargets(unsupported), false);
  assert.equal(validNewSceneEffectTargets(supported), true);
});

test('unchanged legacy effect passes remain editable but cannot be retuned off target', () => {
  const legacy = {
    back: { ...defaultSceneLayer('back'), foilPasses: { shadow: { maskPath: null, intensity: 38 } } },
  };
  const changed = structuredClone(legacy);
  changed.back.foilPasses.shadow.intensity = 42;

  assert.equal(validNewSceneEffectTargets(legacy, legacy), true);
  assert.equal(validNewSceneEffectTargets(changed, legacy), false);
  assert.equal(validNewSceneEffectTargets({ back: defaultSceneLayer('back') }, legacy), true);
});
