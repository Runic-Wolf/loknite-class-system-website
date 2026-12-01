import type { ClassRow } from '../classes/types';
import type { CardRow } from './types';
import { sceneLayersFor, scenePlanLayerIds, type SceneSettings } from './card-scene';
import { retrieveCardEffects } from '../../../shared/card-effects.js';
import { retrieveCardKnowledge } from '../../../shared/card-knowledge.js';
import type { CardArtBrief } from '../../../shared/card-art-brief.js';
import { activeArtEffectRecipes, activeParticleRecipes } from './card-art-prompt-context';
import { buildCardArtPrompt } from './card-art-prompt';

export type ArtBrief = Omit<CardArtBrief, 'planeCount'>;
export type ClassChoiceOption = Pick<ClassRow, 'id' | 'name' | 'tier' | 'slot'>;

export const scenePlans: { layers: number; label: string; detail: string }[] = [
  { layers: 1, label: 'Single artwork', detail: 'One complete illustration' },
  { layers: 2, label: 'Two layers', detail: 'Background + subject' },
  { layers: 3, label: 'Three layers', detail: 'Background + subject + foreground' },
  { layers: 4, label: 'Four layers', detail: 'Background + atmosphere + subject + foreground' },
];

export type ForegroundBreakoutIntent = 'cross' | 'inside' | 'conflict' | null;

/** Detect explicit authored language about whether a foreground element should cross the card frame. */
export function detectForegroundBreakoutIntent(value: string): ForegroundBreakoutIntent {
  const normalized = value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
  const action = String.raw`(?:cross\w*|break\w*(?:\s+out)?|push\w*\s+through|extend\w*\s+(?:past|beyond|over)|protrud\w*|pass\w*\s+(?:over|through|across|por\s+cima|sobre)|come\w*\s+out(?:\s+of)?|emerg\w*\s+from|pierc\w*|atravess\w*|cruz\w*|romp\w*|ultrapass\w*|sai\w*|transbord\w*|invad\w*)`;
  const boundary = String.raw`(?:card\s+)?(?:frame|border|edge|moldura|borda|limite(?:\s+da\s+carta)?)`;
  const intent = new RegExp(`\\b${action}\\b[\\s\\S]{0,64}\\b${boundary}\\b|\\b${boundary}\\b[\\s\\S]{0,64}\\b${action}\\b`, 'i').exec(normalized);
  const explicitlyNegated = new RegExp(`\\b(?:do not|don't|should not|shouldn't|never|avoid|not|no|nao|sem|evite)\\b[\\s\\S]{0,48}\\b${action}\\b[\\s\\S]{0,64}\\b${boundary}\\b|\\b${boundary}\\b[\\s\\S]{0,48}\\b(?:must not|should not|cannot|never|nao|sem)\\b[\\s\\S]{0,48}\\b${action}\\b`, 'i').test(normalized);
  const inside = new RegExp(`\\b(?:inside|within|contained\\s+in|inside\\s+of|dentro(?:\\s+(?:da|do|de))?|no\\s+interior|por\\s+dentro)\\b[\\s\\S]{0,48}\\b${boundary}\\b|\\b${boundary}\\b[\\s\\S]{0,48}\\b(?:inside|within|dentro|no\\s+interior|por\\s+dentro)\\b`, 'i').test(normalized);
  const crossing = Boolean(intent) && !explicitlyNegated;
  if (crossing && inside) return 'conflict';
  if (crossing) return 'cross';
  if (explicitlyNegated || inside) return 'inside';
  return null;
}

function planForCount(count: number, settings: SceneSettings, extraPlaneNames: string[]) {
  const safeCount = Math.max(1, Math.min(11, count));
  const ids = scenePlanLayerIds(safeCount);
  const descriptors = sceneLayersFor(settings, safeCount).filter(layer => ids.includes(layer.id));
  const assetFor = (layer: (typeof descriptors)[number]) => layer.id === 'back' ? 'Complete background plate'
    : layer.id === 'smoke' ? 'Transparent atmosphere plane'
      : layer.id === 'mid' ? 'Transparent character / subject plane'
        : layer.id === 'front' ? 'Transparent foreground breakout'
          : `${layer.label}: ${extraPlaneNames[Number(layer.id.slice(-2)) - 5]?.trim() || 'an author-defined subject to be clarified'}. Isolate only this element on a transparent depth plane, preserving real alpha and the shared canvas.`;
  const files = descriptors.map(layer => ({
    plane: layer.id,
    label: layer.label,
    filename: safeCount === 1 ? 'artwork.png' : ({
      back: 'background.png', smoke: 'atmosphere.png', mid: 'subject.png', front: 'foreground.png',
    } as Record<string, string>)[layer.id] ?? `${layer.id}.png`,
    expectedAlpha: layer.id === 'back' ? 'opaque' : 'transparent outside the painted content',
    content: safeCount === 1 ? 'One finished 1000 × 1400 illustration. No parallax or frame breakout.' : assetFor(layer),
  }));
  return { layers: safeCount, ids: descriptors.map(({ id, label }) => ({ id, label })), files };
}

function classReference(slot: string | null) {
  const root = slot?.split('/')[0];
  if (!root) return 'Class art direction: not selected. Do not infer a class from the example card or its preview; wait for the author to choose a class or explicitly mark the card independent.';
  if (root === 'C1_4') return 'EXPERIMENTAL Arcanist / Mage concept: a precise spellcaster; violet, indigo and warm-gold accents are provisional. The grimoire-shaped rules frame is a placeholder scheduled for redesign, not approved art. Optional arcane rings are procedural Flair only when enabled in this card recipe; current support is CSS and Unity support is pending. Keep face, rules and mana socket readable. Never bake book UI, runes, rings or crystal into the artwork.';
  if (root === 'C1_10') return 'EXPERIMENTAL Bushi concept: indigo and lavender lacquer, wrapped cord, restrained gold, torii / katana geometry, poised silhouette, controlled movement and deliberate negative space. Treat the frame and class styling as placeholders, not approved art. Do not bake frame ornaments, blossoms, petals or procedural Flair into the illustration; Sakura-petal particles remain on standby.';
  if (root === 'C1_0') return 'EXPERIMENTAL Fighter concept: crimson cloth, steel and stone, shield geometry, battlements, a clear defensive gesture and grounded materials. Treat frame ornaments as placeholders. Keep shields raised for a Hold the Line scene; do not invent a final frame design or bake card UI into artwork.';
  if (root === 'C1_1') return 'EXPERIMENTAL Barbarian concept: hammered metal, wood and leather, a strong diagonal and a clearly readable point of impact. Treat frame ornaments as placeholders, not approved art.';
  return 'No approved class-specific visual profile is recorded for this family yet. Use the selected class name plus the author’s explicit scene, subject, palette and finish directions. Do not invent a class palette, frame silhouette, emblem, props or exclusive Flair; ask for a motif only when it changes the requested composition. Current class marks and frame concepts may be placeholders, not approved art direction.';
}

export function buildCardArtBriefModel({ card, rules, flavour, sceneSettings, planeCount, direction, classOptions, classChoice }: {
  card: CardRow;
  rules: string;
  flavour: string;
  sceneSettings: SceneSettings;
  planeCount: number;
  direction: ArtBrief;
  classOptions: ClassChoiceOption[];
  classChoice: string;
}) {
  const { scene, gesture, subject, palette, finishFocus, extraPlaneNames } = direction;
  const plan = planForCount(planeCount, sceneSettings, extraPlaneNames);
  const activeExtraPlanes = plan.ids.filter(({ id }) => id.startsWith('extra-'));
  const activeExtraPlaneNames = activeExtraPlanes.map(({ id }) => extraPlaneNames[Number(id.slice(-2)) - 5]?.trim() ?? '').filter(Boolean);
  const hasForegroundPlane = plan.ids.some(({ id }) => id === 'front');
  const foregroundBreakoutIntent = detectForegroundBreakoutIntent(gesture);
  const foregroundBreakoutRequested = foregroundBreakoutIntent === 'cross';
  const breakoutEnabled = Boolean(sceneSettings.front?.breakout);
  const foregroundBreakoutConflict = hasForegroundPlane && (foregroundBreakoutIntent === 'conflict'
    || foregroundBreakoutIntent === 'cross' && !breakoutEnabled
    || foregroundBreakoutIntent === 'inside' && breakoutEnabled);
  const selectedEffects = activeArtEffectRecipes(sceneSettings, plan.ids);
  const particlePlanes = activeParticleRecipes(sceneSettings, plan.ids);
  const frameFoil = (sceneSettings.back?.frameFoil ?? 0) > 0;
  const selectedClass = classOptions.find(option => option.id === classChoice) ?? null;
  const linkedClass = Boolean(card.ownerId || card.layoutClassId);
  const classSlot = classChoice === 'independent' ? null : selectedClass?.slot ?? (linkedClass ? card.ownerSlot : null);
  const className = classChoice === 'independent' ? null : selectedClass?.name ?? (linkedClass ? card.ownerName : null);
  const classTier = classChoice === 'independent' ? null : selectedClass?.tier ?? (linkedClass ? card.ownerTier : null);
  const classChoiceComplete = classChoice === 'independent' || Boolean(classSlot);
  const directionChecklist = [
    { id: 'class', label: 'Class or independent card', ready: classChoiceComplete },
    { id: 'scene', label: 'Scene moment', ready: Boolean(scene.trim()) },
    { id: 'subject', label: 'Focal subject and placement', ready: Boolean(subject.trim()) },
    ...(hasForegroundPlane
      ? [{ id: 'foreground', label: foregroundBreakoutConflict ? 'Resolve the frame-crossing setting' : breakoutEnabled ? 'Foreground breakout' : 'Foreground content or “leave empty”', ready: Boolean(gesture.trim()) && !foregroundBreakoutConflict }]
      : gesture.trim() && foregroundBreakoutIntent !== 'inside' ? [{ id: 'foreground-plan', label: foregroundBreakoutIntent === 'conflict' ? 'Clarify the foreground direction' : foregroundBreakoutRequested ? 'Add a foreground plane for the breakout' : 'Choose a foreground plane or revise the direction', ready: false }] : []),
    ...activeExtraPlanes.map(({ id, label }) => {
      const planeIndex = Number(id.slice(-2)) - 5;
      return { id, label: `${label} contents`, ready: Boolean(extraPlaneNames[planeIndex]?.trim()) };
    }),
  ];
  const classPromptReference = classChoice === 'independent'
    ? 'Independent-card art direction: no class-specific palette, emblem, frame or class knowledge should be inferred.'
    : classReference(classSlot);
  const arcanist = classSlot?.split('/')[0] === 'C1_4';
  const arcaneFlairSpeed = sceneSettings.back?.arcaneFlairSpeed ?? 0;
  const retrievalQuery = `${classSlot ?? ''} ${className ?? ''} ${card.name} ${card.type} ${card.element} ${rules} ${flavour} ${scene} ${gesture} ${subject} ${palette} ${finishFocus} ${activeExtraPlaneNames.join(' ')} ${planeCount > 1 ? 'planes layers parallax depth focus multiple 11-layer stack signed depth' : ''} ${selectedEffects.map(effect => effect.id).join(' ')} ${particlePlanes.map(effect => effect.texture).join(' ')}`;
  const retrieved = retrieveCardEffects(retrievalQuery).slice(0, 6);
  const retrievedKnowledge = retrieveCardKnowledge(retrievalQuery, 6);
  const missingChoices = [
    !classChoiceComplete ? 'target class or an explicit choice that the card is independent' : null,
    !card.name.trim() ? 'card name' : null,
    !card.type ? 'card type' : null,
    !card.element ? 'element' : null,
    !card.cost ? 'cost' : null,
    !rules.trim() ? 'rules text (or explicitly say “no rules text”)' : null,
    !scene.trim() ? 'what is happening in the illustration' : null,
    !subject.trim() ? 'the focal subject and where to place it' : null,
    hasForegroundPlane
      ? foregroundBreakoutConflict
        ? foregroundBreakoutIntent === 'conflict'
          ? 'whether the foreground element should cross the card frame or stay inside it, then align the breakout setting'
          : foregroundBreakoutIntent === 'inside'
            ? 'whether to keep the foreground element inside the card frame or enable the requested breakout'
            : 'whether to enable the requested card-frame crossing or revise the direction to keep the element inside the frame'
        : !gesture.trim() ? (breakoutEnabled
        ? 'what should cross the card border, or confirm that the foreground cutout should remain empty'
        : 'what belongs on the foreground plane, or confirm that it should remain transparent and empty') : null
      : gesture.trim() && foregroundBreakoutIntent !== 'inside' ? (foregroundBreakoutIntent === 'conflict'
        ? 'revise the foreground direction so it clearly asks for either a frame crossing or an inside-frame cutout'
        : foregroundBreakoutRequested
          ? 'whether to add a foreground plane and enable the requested card-frame crossing'
        : 'whether to add a separate foreground plane for this direction') : null,
    ...activeExtraPlanes.flatMap(({ id }) => {
      const planeIndex = Number(id.slice(-2)) - 5;
      return extraPlaneNames[planeIndex]?.trim() ? [] : [`what belongs on depth plane ${String(planeIndex + 5).padStart(2, '0')}`];
    }),
  ].filter(Boolean);
  const brief = buildCardArtPrompt({
    card, rules, flavour, direction, sceneSettings, plan, activeExtraPlanes, hasForegroundPlane, foregroundBreakoutRequested, foregroundBreakoutIntent,
    selectedEffects, particlePlanes, frameFoil, className, classTier, classPromptReference,
    arcanist, arcaneFlairSpeed, retrieved, retrievedKnowledge, missingChoices,
  });

  return { plan, directionChecklist, activeExtraPlanes, hasForegroundPlane, foregroundBreakoutRequested, foregroundBreakoutIntent, selectedEffects, particlePlanes, frameFoil, brief };
}
