import assert from 'node:assert/strict';
import test from 'node:test';
import { retrieveCardKnowledge } from './card-knowledge.js';

test('Mage prompts retrieve the class-exclusive procedural orbit guidance', () => {
  const records = retrieveCardKnowledge('Arcanist Mage círculos orbitando mana crystal', 6);
  const record = records.find(entry => entry.id === 'arcanist-runic-orbits-v1');

  assert.ok(record);
  assert.match(record.text, /class-exclusive procedural Flair/i);
  assert.match(record.text, /no raster art or mask/i);
  assert.match(record.text, /reduced-motion preference/i);
  assert.match(record.text, /Unity support is pending/i);
});

test('particle prompts retrieve the current Spirit motes availability and standby state', () => {
  const records = retrieveCardKnowledge('petals snowflakes particles Spirit motes', 6);
  const record = records.find(entry => entry.id === 'living-flair-catalog-state-v1');

  assert.ok(record);
  assert.match(record.text, /only active procedural particle shape/i);
  assert.match(record.text, /on standby pending visual redesign/i);
});
