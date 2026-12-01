import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeLegacySceneFlair, defaultSceneLayer, validNewSceneEffectTargets, validNewSceneParticleTextures } from './card-scene.js';
import { normalizeCardVisualRecipe } from './card-visual-recipe.js';
import { activeCardParticleTextures, cardParticlePresets, resolveCardParticleTexture, standbyCardParticleTextures } from './card-particles.js';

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
  assert.equal(recipe.framePetals, false);
});

test('Unity recipe preserves frame foil for single-image full art', () => {
  const recipe = normalizeCardVisualRecipe({
    id: 'single-image-frame-foil',
    visualProfile: 'full-art-v1',
    artPath: 'media_vault/cards/guard.webp',
    sceneSettings: {
      back: { ...defaultSceneLayer('back'), frameFoil: 64 },
    },
  }, { frameId: 'fighter.v1', visualRevision: 3 });

  assert.deepEqual(recipe.planes.map(({ id, assetId }) => ({ id, assetId })), [
    { id: 'back', assetId: 'asset-1' },
  ]);
  assert.deepEqual(recipe.effects, [{
    materialId: 'frame-holo', target: 'frame', strength: 0.64, coverage: { kind: 'frameGeometry' },
  }]);
});

test('Spirit motes are the only active particle texture and retired textures render as motes', () => {
  assert.deepEqual(activeCardParticleTextures.map(({ id }) => id), ['motes']);
  assert.equal(standbyCardParticleTextures.length, 8);
  assert.equal(resolveCardParticleTexture('crystals'), 'motes');
  assert.equal(resolveCardParticleTexture('motes'), 'motes');
  assert.ok(cardParticlePresets.every(preset => Object.values(preset.layers).every(({ texture }) => texture === 'motes')));
});

test('new particle assignments must use Spirit motes while unchanged legacy types can be removed', () => {
  const legacy = {
    front: { ...defaultSceneLayer('front'), particles: true, particleTexture: 'snow', particleColor: '#d6e7f0' },
  };
  const newStandby = structuredClone(legacy);
  newStandby.front.particleTexture = 'feathers';
  const turnedOff = structuredClone(legacy);
  turnedOff.front.particles = false;
  const motes = structuredClone(legacy);
  motes.front.particleTexture = 'motes';

  assert.equal(validNewSceneParticleTextures(legacy), false);
  assert.equal(validNewSceneParticleTextures(newStandby, legacy), false);
  assert.equal(validNewSceneParticleTextures(legacy, legacy), true);
  assert.equal(validNewSceneParticleTextures(turnedOff, legacy), true);
  assert.equal(validNewSceneParticleTextures(motes), true);
});

test('Bushi frame petals cannot be enabled while their visual remake is on standby', () => {
  const newPetals = { back: { ...defaultSceneLayer('back'), framePetals: true } };
  assert.equal(validNewSceneParticleTextures(newPetals), false);
  assert.equal(validNewSceneParticleTextures(newPetals, structuredClone(newPetals)), true);
  assert.equal(validNewSceneParticleTextures({ back: { ...defaultSceneLayer('back'), framePetals: false } }), true);
});

test('Unity recipes replace a legacy standby particle texture with the active Spirit motes renderer', () => {
  const recipe = normalizeCardVisualRecipe({
    id: 'legacy-particle-card',
    visualProfile: 'full-art-v1',
    sceneBackPath: 'media_vault/cards/legacy/back.webp',
    sceneFrontPath: 'media_vault/cards/legacy/front.webp',
    sceneSettings: legacyScene({ particles: true, particleTexture: 'wind', particleColor: '#72d8c5' }),
  }, { frameId: 'fighter.v1', visualRevision: 1 });

  assert.deepEqual(recipe.emitters.map(({ texture }) => texture), ['motes']);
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
