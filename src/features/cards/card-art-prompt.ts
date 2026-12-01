import type { CardRow } from './types';
import { cardEffectEngineNotes, cardFrameEffect, cardMotionEffect, retrieveCardEffects } from '../../../shared/card-effects.js';
import { retrieveCardKnowledge } from '../../../shared/card-knowledge.js';
import type { CardArtBrief } from '../../../shared/card-art-brief.js';
import { activeArtEffectRecipes, activeParticleRecipes, artPlaneRecipe, type ArtPromptPlane } from './card-art-prompt-context';
import type { SceneLayer, SceneSettings } from './card-scene';

type ArtBrief = Omit<CardArtBrief, 'planeCount'>;
type PlannedFile = {
  plane: SceneLayer;
  label: string;
  filename: string;
  expectedAlpha: string;
  content: string;
};
type ArtPlan = { layers: number; ids: ArtPromptPlane[]; files: PlannedFile[] };
type ArtEffectRecipes = ReturnType<typeof activeArtEffectRecipes>;
type ParticleRecipes = ReturnType<typeof activeParticleRecipes>;
type RetrievedEffects = ReturnType<typeof retrieveCardEffects>;
type RetrievedKnowledge = ReturnType<typeof retrieveCardKnowledge>;

export type CardArtPromptInput = {
  card: CardRow;
  rules: string;
  flavour: string;
  direction: ArtBrief;
  sceneSettings: SceneSettings;
  plan: ArtPlan;
  activeExtraPlanes: ArtPromptPlane[];
  hasForegroundPlane: boolean;
  foregroundBreakoutRequested: boolean;
  foregroundBreakoutIntent: 'cross' | 'inside' | 'conflict' | null;
  selectedEffects: ArtEffectRecipes;
  particlePlanes: ParticleRecipes;
  frameFoil: boolean;
  className: string | null;
  classTier: string | null;
  classPromptReference: string;
  arcanist: boolean;
  arcaneFlairSpeed: number;
  retrieved: RetrievedEffects;
  retrievedKnowledge: RetrievedKnowledge;
  missingChoices: Array<string | null | undefined>;
};

const sharedReferences = [
  'Keep all visual planes and their masks registered to the same frontal 1000 × 1400 px (5:7) canvas. Do not trim transparent edges or change camera/crop between files.',
  'The background is a complete plate behind every cutout. Atmosphere, subject and foreground are separate transparent PNGs with real alpha, not black/white mock masks.',
  'A foreground plane breaks the frame only where its silhouette actually overlaps the frame. Keep the rest of the subject in its normal subject plane to preserve believable occlusion.',
  'Build the foreground breakout from the exact same scene pose and canvas registration as the subject. Its hand, prop and contact point must align with the subject plane; never duplicate the prop in both planes.',
  'The foreground breakout follows the chosen focus plane’s position and zoom by default. Treat its own transform as a small relative offset, then preserve this shared anchor in the layered image set.',
  'When the subject has a golden aura or metallic finish, carry that same warm light onto nearby foreground edges as reflected light so the breakout belongs to the same scene.',
  'Never bake card frame, title, cost, rules, text, rarity badge, foil, gloss, parallax, particles or animation into art assets. The game draws the frame and procedural finish separately.',
  'Keep depth, relief and coverage maps registered to their artwork. Tileable phase textures are independent material assets and do not use card canvas registration.',
  'Character contour and foil coverage masks are specific to this card’s artwork. Do not reuse a class silhouette as a generic mask. A phase texture is separate from the coverage mask.',
  'Keep the character silhouette and the main gesture readable at card size. Leave safe negative space behind the title and rules panel; never put critical facial detail or weapon tips under small text.',
  'Create a clean, complete background to reconstruct the space hidden behind any cutouts. Use overscan at the canvas edges so small parallax movement never exposes empty pixels.',
  'Tier metal and frame identity are separate systems: C1 bronze, C2 silver, C3 gold. Keep class material and accent color independent from tier metal.',
  'A foreground breakout and moving Flair are separate: the cutout remains fixed to its depth plane; procedural particles may pass behind, between, in front of the character and over the frame.',
];

/** Serializes the current authoring choices as a standalone, copyable art-production contract. */
export function buildCardArtPrompt({ card, rules, flavour, direction, sceneSettings, plan, activeExtraPlanes,
  hasForegroundPlane, foregroundBreakoutRequested, foregroundBreakoutIntent, selectedEffects, particlePlanes, frameFoil, className, classTier, classPromptReference,
  arcanist, arcaneFlairSpeed, retrieved, retrievedKnowledge, missingChoices }: CardArtPromptInput) {
  const { scene, gesture, subject, palette, finishFocus, extraPlaneNames } = direction;
  const breakoutEnabled = Boolean(sceneSettings.front?.breakout);
  const foregroundBreakoutConflict = foregroundBreakoutIntent === 'conflict'
    || foregroundBreakoutIntent === 'cross' && !breakoutEnabled
    || foregroundBreakoutIntent === 'inside' && breakoutEnabled;
  const brief = [
    'LOK’NITE LIVING FULL ART — AI ART DIRECTION + ASSET SPEC',
    'Role: act as a senior trading-card illustrator and layered-art production artist. Create an original composition and generate the requested image assets when this interface supports image-file output; do not stop at writing prompts when it can create the files.',
    'Required deliverables: (1) concise composition proposal, (2) one actual image file per required asset when supported or one ready-to-run image prompt per file when not, (3) ordered asset manifest, (4) card-specific mask manifest for selected effects, and (5) any genuinely blocking questions. Do not silently omit an asset or claim that a prompt is a generated file.',
    JSON.stringify({
      canvas: { width: 1000, height: 1400, ratio: '5:7 portrait', colorMode: 'sRGB', visualFiles: 'PNG with alpha on every cutout plane' },
      delivery: {
        primary: 'Generate and attach one separately named image file for every required asset.',
        fallback: 'If this interface cannot create or attach image files, return one ready-to-run prompt per asset and mark every image as not generated.',
        packaging: 'Return the files separately with the ordered manifest. The Lok’nite Studio ZIP importer is not available yet; do not claim a ZIP is ready to import.',
      },
      card: { title: card.name || null, class: className || null, tier: classTier || null, type: card.type || null, element: card.element || null, cost: card.cost || null, rules: rules.trim() || null, flavour: flavour.trim() || null },
      storyMoment: scene.trim() || null,
      focalSubject: subject.trim() || null,
      paletteAndStyle: palette.trim() || null,
      finishFocus: finishFocus.trim() || null,
      foregroundGesture: gesture.trim() || null,
      extraDepthSubjects: activeExtraPlanes.map(({ id, label }) => ({
        plane: id,
        layerLabel: label,
        authorDescription: extraPlaneNames[Number(id.slice(-2)) - 5]?.trim() || null,
      })),
      planePlan: {
        count: plan.layers,
        orderBackToFront: plan.ids,
        focusPlane: plan.layers === 1 ? 'back' : sceneSettings.back?.focusLayer ?? 'mid',
        planes: artPlaneRecipe(sceneSettings, plan.ids),
        requiredFiles: plan.files,
      },
      foregroundAnchor: hasForegroundPlane ? {
        followsFocusPlane: sceneSettings.front?.followFocusPlane ?? true,
        breakoutEnabled: sceneSettings.front?.breakout ?? false,
        breakoutRequestedByAuthor: foregroundBreakoutRequested,
        insideFrameRequestedByAuthor: foregroundBreakoutIntent === 'inside',
        mayOverlapRules: sceneSettings.front?.breakoutOverRules ?? false,
        authoredOffset: { x: sceneSettings.front?.x ?? 0, y: sceneSettings.front?.y ?? 0, zoom: sceneSettings.front?.zoom ?? 100 },
      } : null,
      foregroundBreakoutRequested,
      foregroundBreakoutIntent,
      activeCatalogEffects: selectedEffects.map(({ id, label, summary, authorInputs, promptHints, layers, placements, defaultTarget, allowedTargets, status, runtime }) => ({
        id, label, summary, promptHints, appliedToPlanes: layers, placements,
        authorInputs, defaultTarget, allowedTargets, status, runtime,
      })),
      frameEffect: frameFoil ? { ...cardFrameEffect, intensity: sceneSettings.back?.frameFoil } : null,
      livingFlair: particlePlanes.length ? { ...cardMotionEffect, planes: particlePlanes } : null,
      arcaneFlair: arcanist ? { id: 'arcanist-runic-orbits-v1', classExclusive: true, enabled: arcaneFlairSpeed > 0,
        speed: arcaneFlairSpeed, targets: ['art-orbit-rear', 'art-orbit-front', 'mana-crystal-socket'], rasterAssetRequired: false } : null,
      missingChoices,
    }, null, 2),
    'AUTHOR ART DIRECTION — USE THESE ANSWERS IN THE IMAGE PROMPTS',
    `What is happening in the scene: ${scene.trim() || '(not provided; do not invent a specific story beat)'}`,
    `Foreground plane instruction: ${hasForegroundPlane
      ? foregroundBreakoutConflict
        ? `The written direction and breakout setting conflict. Ask whether this element should cross the card frame or stay inside it, then have the author align the setting. Do not finalize, silently choose one, or contradict the author. ${gesture.trim()}`
        : breakoutEnabled
          ? `Border breakout enabled; only the described transparent cutout crosses above the card frame. ${gesture.trim() || '(not provided; ask what should cross, or whether this plane should remain empty)'}`
          : foregroundBreakoutIntent === 'inside'
            ? `Border breakout disabled; this matches the written direction to keep the described element inside the card frame. ${gesture.trim()}`
            : `Border breakout disabled; keep this plane inside the card frame. ${gesture.trim() || '(not provided; ask what belongs here, or whether this plane should remain empty)'}`
      : gesture.trim() ? foregroundBreakoutIntent === 'cross'
        ? `The selected depth plan has no foreground plane, but the author explicitly requests a card-frame crossing. Ask whether to add a separate foreground plane before generating assets; do not force the element inside or omit the crossing. ${gesture.trim()}`
        : foregroundBreakoutIntent === 'conflict'
          ? `The authored direction contains both a frame-crossing request and an inside-frame instruction. Ask the author to clarify before generating assets; do not create a breakout or force either interpretation. ${gesture.trim()}`
          : foregroundBreakoutIntent === 'inside'
            ? `No foreground plane is needed for this direction. Keep the described element inside the existing illustration planes; do not create a frame breakout. ${gesture.trim()}`
            : `No foreground plane is selected; keep this direction inside the illustration and ask before adding a breakout. ${gesture.trim()}`
        : '(no foreground plane selected; do not add a breakout)'}`,
    `Focal subject and placement: ${subject.trim() || '(ask before locking the composition)'}`,
    `Palette and visual style: ${palette.trim() || '(use the class direction as the starting point)'}`,
    `Which surface or detail should catch the finish: ${finishFocus.trim() || '(none specified)'}`,
    ...activeExtraPlanes.map(({ id }) => {
      const planeIndex = Number(id.slice(-2)) - 5;
      return `Depth plane ${String(planeIndex + 5).padStart(2, '0')} — ${extraPlaneNames[planeIndex]?.trim() || '(ask the author what this plane contains; do not invent a subject)'}`;
    }),
    ...(!hasForegroundPlane && gesture.trim() && foregroundBreakoutIntent === null ? ['The current plan has no foreground slot. Keep the gesture inside the illustration, and ask whether to add a foreground plane before delivering a separate cutout.'] : []),
    'These are direct author instructions. Carry them into the composition proposal and the prompt for each relevant plane; do not replace them with generic examples.',
    'PROJECT KNOWLEDGE / RETRIEVED RAG',
    classPromptReference,
    ...retrieved.map(effect => `Effect record ${effect.id}: ${effect.summary} Default plane: ${effect.defaultTarget}. Allowed targets: ${effect.allowedTargets.join(', ')}. Unity: ${effect.runtime.unity} Prompt cues: ${effect.promptHints.join(' ')} Author inputs: ${effect.authorInputs.join(' ')}`),
    ...retrievedKnowledge.map(record => `Study note [${record.id} · ${record.source}${'status' in record ? ` · ${record.status}` : ''}]: ${record.text}`),
    ...sharedReferences,
    ...cardEffectEngineNotes.map(note => `Renderer capability ${note.label} [${note.status}]: ${note.summary}`),
    'RENDERER SETTINGS — PRESERVE AS SEPARATE GAME DATA',
    'Numeric intensity, tone, coverage, texture, shadow, particle and transform values describe the live game recipe. Do not paint reflections, masks, shadows, glow, foil or animation into the source PNGs. Keep tone and color choices as material guidance only; the Studio applies the actual finish procedurally.',
    ...selectedEffects.flatMap(effect => effect.placements.map(placement => {
      const coverage = 'label' in placement.coverage ? placement.coverage.label : placement.coverage.mode;
      const tone = 'metalTone' in placement ? ` · ${placement.metalTone} metal` : '';
      const shadow = 'shadow' in placement ? ` · shadow ${placement.shadow.tint}, ${placement.shadow.softnessPx}px soft, ${placement.shadow.distancePx}px at ${placement.shadow.directionDegrees}°` : '';
      return `- ${effect.label} on ${placement.planeLabel}: ${placement.intensityPercent}% intensity${tone} · coverage: ${coverage}${shadow}.`;
    })),
    ...particlePlanes.map(particle => `- Spirit motes on ${particle.planeLabel}: ${particle.color} (${particle.colorHex}); the game generates and animates this layer.`),
    'ASSET DELIVERY CHECKLIST',
    ...plan.files.map(file => `- REQUIRED: ${file.filename} [${file.plane}${file.plane.startsWith('extra-') ? ` · ${file.label}` : ''}] · ${file.content} · ${file.expectedAlpha}.`),
    ...(plan.layers > 1 ? ['- REQUIRED: composition-proof.png, a flattened review image made from the matching planes in the neutral pose, without frame or lettering.'] : []),
    ...(finishFocus.trim() ? ['- If that detail is smaller than its source plane, list a separate card-aligned coverage PNG, named for its source and finish. White pixels on real alpha; never paint it into the illustration.'] : []),
    '- REQUIRED: identical canvas dimensions, camera, crop, subject scale and registration across every art plane and coverage mask.',
    ...(plan.layers > 1 ? ['- REQUIRED: opaque/completed background; real transparency for any requested atmosphere, subject and foreground cutouts.'] : ['- REQUIRED: one complete opaque composition, without additional visual planes.']),
    ...selectedEffects.flatMap(effect => effect.authorInputs.map(input => `- FOR ${effect.label}: ${input}`)),
    ...(frameFoil ? ['- Frame foil uses the selected game-frame geometry. Do not draw or export a second frame mask.'] : []),
    ...(arcanist ? ['- Arcanist-only arcane circles are procedural frame Flair around the art and mana crystal. Keep face, rules and mana socket readable; do not export circle, rune, frame or crystal layers.'] : []),
    ...(particlePlanes.length ? ['- Living Flair is generated by the game from procedural textures; Spirit motes are the only active particle shape. Sakura petals, leaves, ash, embers, snowflakes, feathers, crystals and wind ribbons are on standby for visual redesign. Do not request their particle art or masks. A transparent author layer is needed only for a unique authored silhouette or gesture.'] : []),
    'QUESTION POLICY',
    missingChoices.length ? `Ask only about these missing essentials before finalizing: ${missingChoices.join('; ')}. Offer sensible defaults for all minor art decisions.` : 'The required card fields and scene moment are present. Do not ask redundant setup questions; state any minor assumptions.',
    'DELIVERY POLICY',
    'Generate and return each REQUIRED art file separately using its exact filename whenever image generation and file attachment are available. A flattened composition proof is supplemental and never replaces source planes.',
    'If this interface is text-only or cannot attach separate files, return the individual ready-to-run image prompts and ordered manifest, clearly label all art files as not generated, and do not imply the assets are ready to upload.',
    'Until the Studio ZIP importer is available, deliver separately named files and the ordered manifest; do not claim that an archive is importable.',
    'Do not render text, frame ornaments or game UI inside the art files.',
  ].join('\n');

  return brief;
}
