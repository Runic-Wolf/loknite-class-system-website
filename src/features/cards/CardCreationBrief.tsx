import { useId, useRef, useState } from 'react';
import type { CardRow } from './types';
import type { ClassRow } from '../classes/types';
import { sceneLayersFor, scenePlanLayerIds, type SceneSettings } from './card-scene';
import { cardEffectEngineNotes, cardFrameEffect, cardMotionEffect, retrieveCardEffects } from '../../../shared/card-effects.js';
import { retrieveCardKnowledge } from '../../../shared/card-knowledge.js';
import { artBriefLimits, extraPlaneNameLimit, type CardArtBrief } from '../../../shared/card-art-brief.js';
import { activeArtEffectRecipes, activeParticleRecipes, artPlaneRecipe } from './card-art-prompt-context';
import styles from './cards.module.css';

type ArtBrief = Omit<CardArtBrief, 'planeCount'>;
type ClassChoiceOption = Pick<ClassRow, 'id' | 'name' | 'tier' | 'slot'>;
const scenePlans: { layers: number; label: string; detail: string }[] = [
  { layers: 1, label: 'Single artwork', detail: 'One complete illustration' },
  { layers: 2, label: 'Two layers', detail: 'Background + subject' },
  { layers: 3, label: 'Three layers', detail: 'Background + subject + foreground' },
  { layers: 4, label: 'Four layers', detail: 'Background + atmosphere + subject + foreground' },
];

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

function classReference(slot: string | null) {
  const root = slot?.split('/')[0];
  if (!root) return 'Class art direction: not selected. Do not infer a class from the example card or its preview; wait for the author to choose a class or explicitly mark the card independent.';
  if (root === 'C1_4') return 'EXPERIMENTAL Arcanist / Mage concept: a precise spellcaster; violet, indigo and warm-gold accents are provisional. The grimoire-shaped rules frame is a placeholder scheduled for redesign, not approved art. Optional arcane rings are procedural Flair only when enabled in this card recipe; current support is CSS and Unity support is pending. Keep face, rules and mana socket readable. Never bake book UI, runes, rings or crystal into the artwork.';
  if (root === 'C1_10') return 'EXPERIMENTAL Bushi concept: indigo and lavender lacquer, wrapped cord, restrained gold, torii / katana geometry, poised silhouette, controlled movement and deliberate negative space. Treat the frame and class styling as placeholders, not approved art. Do not bake frame ornaments, blossoms, petals or procedural Flair into the illustration; Sakura-petal particles remain on standby.';
  if (root === 'C1_0') return 'EXPERIMENTAL Fighter concept: crimson cloth, steel and stone, shield geometry, battlements, a clear defensive gesture and grounded materials. Treat frame ornaments as placeholders. Keep shields raised for a Hold the Line scene; do not invent a final frame design or bake card UI into artwork.';
  if (root === 'C1_1') return 'EXPERIMENTAL Barbarian concept: hammered metal, wood and leather, a strong diagonal and a clearly readable point of impact. Treat frame ornaments as placeholders, not approved art.';
  return 'No approved class-specific visual profile is recorded for this family yet. Use the selected class name plus the author’s explicit scene, subject, palette and finish directions. Do not invent a class palette, frame silhouette, emblem, props or exclusive Flair; ask for a motif only when it changes the requested composition. Current class marks and frame concepts may be placeholders, not approved art direction.';
}

export function CardCreationBrief({ card, rules, flavour, sceneSettings, planeCount, onPlaneCountChange, direction, onDirectionChange,
  classOptions, classChoice, classChoiceLocked = false, onClassChoiceChange }: {
  card: CardRow;
  rules: string;
  flavour: string;
  sceneSettings: SceneSettings;
  planeCount: number;
  onPlaneCountChange: (count: number) => void;
  direction: ArtBrief;
  onDirectionChange: (patch: Partial<ArtBrief>) => void;
  classOptions: ClassChoiceOption[];
  classChoice: string;
  classChoiceLocked?: boolean;
  onClassChoiceChange: (choice: string) => void;
}) {
  const { scene, gesture, subject, palette, finishFocus, extraPlaneNames } = direction;
  const [copyStatus, setCopyStatus] = useState('');
  const promptDisclosureRef = useRef<HTMLDetailsElement>(null);
  const promptFieldRef = useRef<HTMLTextAreaElement>(null);
  const sceneLabelId = useId();
  const plan = planForCount(planeCount, sceneSettings, extraPlaneNames);
  const directionAnchors = [Boolean(scene.trim()), Boolean(subject.trim())];
  const readyAnchors = directionAnchors.filter(Boolean).length;
  const activeExtraPlanes = plan.ids.filter(({ id }) => id.startsWith('extra-'));
  const activeExtraPlaneNames = activeExtraPlanes.map(({ id }) => extraPlaneNames[Number(id.slice(-2)) - 5]?.trim() ?? '').filter(Boolean);
  const hasForegroundPlane = plan.ids.some(({ id }) => id === 'front');
  const selectedEffects = activeArtEffectRecipes(sceneSettings, plan.ids);
  const particlePlanes = activeParticleRecipes(sceneSettings, plan.ids);
  const frameFoil = (sceneSettings.back?.frameFoil ?? 0) > 0;
  const selectedClass = classOptions.find(option => option.id === classChoice) ?? null;
  const linkedClass = Boolean(card.ownerId || card.layoutClassId);
  const classSlot = classChoice === 'independent' ? null : selectedClass?.slot ?? (linkedClass ? card.ownerSlot : null);
  const className = classChoice === 'independent' ? null : selectedClass?.name ?? (linkedClass ? card.ownerName : null);
  const classTier = classChoice === 'independent' ? null : selectedClass?.tier ?? (linkedClass ? card.ownerTier : null);
  const classChoiceComplete = classChoice === 'independent' || Boolean(classSlot);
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
      ? !gesture.trim() ? 'what crosses the selected foreground plane, or confirm that it should remain transparent and empty' : null
      : gesture.trim() ? 'whether to add a separate foreground plane for the requested breakout' : null,
    ...activeExtraPlanes.flatMap(({ id }) => {
      const planeIndex = Number(id.slice(-2)) - 5;
      return extraPlaneNames[planeIndex]?.trim() ? [] : [`what belongs on depth plane ${String(planeIndex + 5).padStart(2, '0')}`];
    }),
  ].filter(Boolean);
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
        mayOverlapRules: sceneSettings.front?.breakoutOverRules ?? false,
        authoredOffset: { x: sceneSettings.front?.x ?? 0, y: sceneSettings.front?.y ?? 0, zoom: sceneSettings.front?.zoom ?? 100 },
      } : null,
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
    `What crosses the frame in the foreground: ${gesture.trim() || (hasForegroundPlane ? '(not provided; ask whether an object should cross the frame or whether this selected plane should remain transparent and empty)' : '(not provided; do not add a foreground breakout)')}`,
    `Focal subject and placement: ${subject.trim() || '(ask before locking the composition)'}`,
    `Palette and visual style: ${palette.trim() || '(use the class direction as the starting point)'}`,
    `Which surface or detail should catch the finish: ${finishFocus.trim() || '(none specified)'}`,
    ...activeExtraPlanes.map(({ id }) => {
      const planeIndex = Number(id.slice(-2)) - 5;
      return `Depth plane ${String(planeIndex + 5).padStart(2, '0')} — ${extraPlaneNames[planeIndex]?.trim() || '(ask the author what this plane contains; do not invent a subject)'}`;
    }),
    ...(!hasForegroundPlane && gesture.trim() ? ['The current plan has no foreground slot. Keep the gesture inside the illustration, and ask whether to add a foreground plane before delivering a separate cutout.'] : []),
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

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyStatus('Prompt copied. Paste it into your image generator.');
    } catch {
      setCopyStatus('Clipboard unavailable. The prompt is open and selected below for manual copy.');
      if (promptDisclosureRef.current) promptDisclosureRef.current.open = true;
      requestAnimationFrame(() => {
        promptFieldRef.current?.focus();
        promptFieldRef.current?.select();
      });
    }
  }

  return <section className={styles.creationBrief} aria-labelledby="art-brief-title">
    <header className={styles.briefIntro}>
      <span className="eyebrow">STEP 01 · ART DIRECTION</span>
      <h4 id="art-brief-title">Shape the artwork</h4>
      <p>Choose the depth, describe the scene, then copy a brief that carries your choices into the image prompt and file checklist.</p>
    </header>
    <div className={styles.briefBody} onChange={() => setCopyStatus('')}>
      <label className={styles.field}><span>Which class and frame should guide the artwork?</span>
        <select aria-label="Class that guides the artwork" value={classChoice} disabled={classChoiceLocked}
          onChange={event => onClassChoiceChange(event.currentTarget.value)}>
          <option value="">Choose a class…</option>
          {classOptions.map(option => <option value={option.id} key={option.id}>{option.tier} · {option.name} · {option.slot}</option>)}
          <option value="independent">Independent card / no class</option>
        </select>
        <small>This adds class direction to the prompt. The Veyr preview never selects a class for you.</small>
      </label>
      <section className={styles.briefPlanPicker} aria-labelledby="plane-plan-heading">
        <header className={styles.briefPlanHeading}>
          <div><strong id="plane-plan-heading">Choose the artwork depth</strong><small>More layers create richer parallax. You can tune each layer later.</small></div>
          <span>{planeCount} {planeCount === 1 ? 'layer' : 'layers'}</span>
        </header>
        <div className={styles.briefPlanChoices} role="group" aria-label="Artwork depth plan">
        {scenePlans.map(({ layers, label, detail }) => <button key={layers} type="button" aria-pressed={planeCount === layers}
          className={styles.briefPlan} onClick={() => { onPlaneCountChange(layers); setCopyStatus(''); }}>
          <span className={styles.briefPlanVisual} data-count={layers} aria-hidden="true">
            {Array.from({ length: layers }, (_, index) => <i data-layer={index + 1} key={index} />)}
            <b>{layers}</b>
          </span>
          <span className={styles.briefPlanCopy}><strong>{label}</strong><small>{detail}</small></span>
        </button>)}
        <div className={styles.expandedPlanePlan} data-selected={planeCount > 4}>
          <button type="button" className={styles.briefPlan} aria-pressed={planeCount > 4}
            onClick={() => { onPlaneCountChange(Math.max(5, planeCount)); setCopyStatus(''); }}>
            <span className={styles.briefPlanVisual} data-count={5} aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <i data-layer={index + 1} key={index} />)}
              <b>{planeCount > 4 ? planeCount : '+'}</b>
            </span>
            <span className={styles.briefPlanCopy}><strong>Expanded depth stack</strong><small>5–11 named planes for finer control</small></span>
          </button>
          {planeCount > 4 && <div className={styles.expandedPlaneStepper} aria-label="Expanded stack size">
            <button type="button" aria-label="Remove one depth layer" disabled={planeCount <= 5}
              onClick={() => { onPlaneCountChange(Math.max(5, planeCount - 1)); setCopyStatus(''); }}>−</button>
            <span>{planeCount} / 11 layers</span>
            <button type="button" aria-label="Add one depth layer" disabled={planeCount >= 11}
              onClick={() => { onPlaneCountChange(Math.min(11, planeCount + 1)); setCopyStatus(''); }}>＋</button>
          </div>}
        </div>
      </div>
      </section>
      <section className={styles.briefReadiness} aria-label="Art direction readiness">
        <div><span>{readyAnchors === 2 ? 'SCENE BRIEF READY' : 'SCENE BRIEF IN PROGRESS'}</span><strong>{readyAnchors}/2 scene anchors</strong></div>
        <progress value={readyAnchors} max={2} aria-label="Scene and focal subject provided" />
        <small>The image prompt follows your scene moment and focal subject. Optional style notes can come later.</small>
      </section>
      <label className={styles.field}><span id={sceneLabelId}>What is happening in the scene?</span>
        <textarea aria-labelledby={sceneLabelId} rows={3} maxLength={artBriefLimits.scene} value={scene} onChange={event => onDirectionChange({ scene: event.target.value })} placeholder="Ex.: Veyr raises his blade as mist parts between the trees…" />
      </label>
      <label className={styles.field}><span>What crosses the frame in the foreground?</span>
        <input maxLength={artBriefLimits.gesture} value={gesture} onChange={event => onDirectionChange({ gesture: event.target.value })} placeholder="Ex.: the katana tip breaks the lower-left border; the arm stays on the subject plane" />
        <small>{hasForegroundPlane ? 'This plan requires foreground.png. Describe what crosses the frame, or say “leave this plane empty.”' : 'This depth plan has no foreground.png. Choose 3 or 4 layers if you want a separate breakout.'}</small>
      </label>
      <label className={styles.field}><span>What is the focal subject and where should it sit?</span>
        <input maxLength={artBriefLimits.subject} value={subject} onChange={event => onDirectionChange({ subject: event.target.value })} placeholder="Ex.: face and sword hand, in the upper center" />
      </label>
      <label className={styles.field}><span>Palette and art style <em>Optional</em></span>
        <input maxLength={artBriefLimits.palette} value={palette} onChange={event => onDirectionChange({ palette: event.target.value })} placeholder="Ex.: violet lacquer, warm lantern light and cool blue rain" />
      </label>
      <label className={styles.field}><span>Which detail should catch the finish? <em>Optional</em></span>
        <input maxLength={artBriefLimits.finishFocus} value={finishFocus} onChange={event => onDirectionChange({ finishFocus: event.target.value })} placeholder="Ex.: bronze reflections on the blade and guard only" />
      </label>
      {activeExtraPlanes.length > 0 && <fieldset className={styles.extraPlaneBrief}>
        <legend>Name each extra depth layer</legend>
        <p>Describe one subject per layer so the image model keeps the cutouts separate and in the right depth order.</p>
        {activeExtraPlanes.map(({ id }) => {
          const planeIndex = Number(id.slice(-2)) - 5;
          const planeNumber = planeIndex + 5;
          return <label className={styles.field} key={id}>
            <span>Layer {String(planeNumber).padStart(2, '0')}</span>
            <input maxLength={extraPlaneNameLimit} value={extraPlaneNames[planeIndex] ?? ''}
              onChange={event => {
                const names = Array.from({ length: Math.max(extraPlaneNames.length, planeIndex + 1) }, (_, index) => extraPlaneNames[index] ?? '');
                names[planeIndex] = event.target.value;
                onDirectionChange({ extraPlaneNames: names });
              }}
              placeholder={planeNumber === 5 ? 'Ex.: a cape fragment close to the camera' : 'Ex.: the trailing sash between subject and background'} />
          </label>;
        })}
      </fieldset>}
      <section className={styles.assetPack} aria-label="Art asset delivery kit">
        <header className={styles.assetPackHead}>
          <div><strong>Art asset kit</strong><small>Keep every layer aligned to the same canvas.</small></div>
          <span>{plan.files.length + (plan.layers > 1 ? 1 : 0)} {plan.layers === 1 ? 'file' : 'files'}</span>
        </header>
        <ol className={styles.assetPackList} aria-label="Files to request from the image generator">
          {plan.files.map((file, index) => <li key={file.plane}>
            <span className={styles.assetOrder}>{String(index + 1).padStart(2, '0')}</span>
            <div><strong>{file.filename}</strong><small>{file.content}</small></div>
            <span className={styles.assetFormat}>{file.expectedAlpha === 'opaque' ? 'PNG · opaque' : 'PNG · alpha'}</span>
          </li>)}
          {plan.layers > 1 && <li>
            <span className={styles.assetOrder}>{String(plan.files.length + 1).padStart(2, '0')}</span>
            <div><strong>composition-proof.png</strong><small>Flattened proof to check the alignment before upload.</small></div>
            <span className={styles.assetFormat}>PNG · review</span>
          </li>}
          {finishFocus.trim() && <li className={styles.assetOptional}>
            <span className={styles.assetOrder}>+</span>
            <div><strong>Localized coverage mask</strong><small>Only needed when the finish covers a smaller area than its source plane.</small></div>
            <span className={styles.assetFormat}>PNG · mask</span>
          </li>}
        </ol>
        <p className={styles.assetPackSpec}><strong>Canvas spec</strong><span>1000 × 1400 px</span><span>5:7 portrait</span><span>Same crop &amp; scale</span><span>PNG with real alpha on cutouts</span></p>
        {(selectedEffects.length > 0 || frameFoil || particlePlanes.length > 0) && <ul className={styles.assetPackNotes}>
          {selectedEffects.flatMap(effect => effect.authorInputs.map((input, index) => <li key={`${effect.id}-${index}`}>{effect.label}: {input}</li>))}
          {frameFoil && <li>The game frame supplies its own foil mask; do not export another one.</li>}
          {particlePlanes.length > 0 && <li>Living Flair is generated by the game. Spirit motes are the only active particle shape; other particle styles are on standby for redesign.</li>}
        </ul>}
      </section>
      <div className={styles.briefActions}>
        <button type="button" className="button button-primary" onClick={() => void copyBrief()}>Copy art prompt</button>
        <small role="status">{copyStatus || 'Your scene, depth transforms, class direction and selected finish settings are included.'}</small>
      </div>
      <details ref={promptDisclosureRef} className={styles.generatedBrief}>
        <summary>Inspect the full prompt and project references</summary>
        <textarea ref={promptFieldRef} aria-label="Full image-generation prompt" readOnly rows={14} value={brief} onFocus={event => event.currentTarget.select()} />
      </details>
    </div>
  </section>;
}
