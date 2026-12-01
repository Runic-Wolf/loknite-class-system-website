/**
 * Curated production notes extracted from the card-effect studies and CEDEC
 * reference supplied for the Lok'nite studio. These are retrieval facts, not
 * instructions that outrank the card author's brief.
 */
export const cardProductionKnowledge = [
  {
    id: 'asset-contract', source: 'guia-foil-cartas.html · Do CSS pro shader',
    tags: ['canvas', 'dimensions', '1000', '1400', '5:7', 'alpha', 'transparent', 'aligned', 'registration', 'export', 'prompt', 'file', 'tamanho', 'dimensoes', 'transparencia', 'fundo', 'personagem'],
    text: 'Use one 1000×1400 px (5:7) canvas and identical camera, crop, scale and registration for every art plane and auxiliary map. The background is a complete plate; cutout planes use real alpha. Never bake card UI, frame, foil, particles or animation into the artwork.',
  },
  {
    id: 'two-layer-recipe', source: 'guia-foil-cartas.html · O motor e Receitas',
    tags: ['background', 'character', 'subject', 'mask', 'silhouette', 'holo', 'foil', 'phase', 'metallic', 'glint', 'light', 'recipe', 'layer', 'fundo', 'personagem', 'mascara', 'brilho', 'efeito'],
    text: 'The original two-plane Veyr demo establishes the core: a complete background plus a separate transparent subject. Each finish is an independent recipe. Reuse the subject alpha for silhouette effects; keep foil coverage masks separate from tileable grayscale phase textures. Drive reflections from the bounded viewing pose so they settle back to the same front-facing state.',
  },
  {
    id: 'depth-composition', source: 'guia-foil-cartas-parte-2.html · Laboratório de planos',
    tags: ['planes', 'layers', 'parallax', 'depth', 'focus', 'distance', 'blur', 'atmosphere', 'overscan', 'perspective', 'shadow', 'planos', 'camadas', 'paralaxe', 'profundidade', 'foco', 'distancia', 'desfoque', 'sombra'],
    text: 'Give each visual plane a signed depth relative to a focus plane. The focus plane stays still; farther planes shift against the viewing angle and nearer planes shift with it. Paint backgrounds beyond the trim so motion does not reveal empty edges. Use restrained cutout shadows, atmospheric color and depth of field to communicate distance instead of exaggerated movement.',
  },
  {
    id: 'expanded-plane-stack', source: 'guia-foil-cartas-parte-2.html · experimento de 11 planos',
    tags: ['11', 'eleven', 'multiplane', 'multi-plane', 'expanded', 'stack', 'independent', 'occlusion', 'depth', 'camadas', 'planos', 'pilha', 'empilhamento', 'independentes', 'oclusao'],
    text: 'The 11-plane prototype demonstrates a dense image stack. Treat each plane as a separate asset only when it needs its own depth, overlap, motion or material; keep the shared canvas and focus anchor consistent. The author may choose a simpler stack when the scene does not benefit from more separation.',
  },
  {
    id: 'breakout-and-stencil', source: 'guia-foil-cartas.html · Stencil + guia-foil-cartas-parte-3.html · Stencil real',
    tags: ['breakout', 'frame', 'stencil', 'foreground', 'cross', 'crossing', 'mask', 'occlusion', 'cutout', 'alpha', 'petal', 'petals', 'weapon', 'borda', 'cruzar', 'sair', 'ultrapassar', 'recorte', 'mascara', 'petala', 'petalas', 'espada', 'katana', 'galho'],
    text: 'Only an authored cutout should cross the frame. Keep the main subject behind the frame and place the crossing object on a separate transparent foreground plane. Interior scene planes stay clipped to the rounded aperture; loose rectangular atmosphere planes must not render outside the aperture.',
  },
  {
    id: 'map-separation', source: 'guia-foil-cartas-parte-3.html · Relevo 64×64',
    tags: ['depthmap', 'depth', 'relief', 'actor', 'background', 'mask', 'maps', 'occlusion', 'perspective', '64x64', 'mapa', 'relevo', 'personagem', 'fundo', 'mascara'],
    text: 'If true relief is enabled, use separate architectural depth for the background and subject-only relief for the character. Never combine the character silhouette into the background depth map. Preserve exact canvas registration and keep each plane in a disjoint depth range.',
  },
  {
    id: 'ui-and-frame', source: 'pokemon-pocket-cedec (3).html · Face composition + guia-foil-cartas-parte-3-v2.html',
    tags: ['ui', 'frame', 'interface', 'canvastexture', 'text', 'rules', 'legibility', 'mask', 'foil', 'layer', 'texto', 'regra', 'legibilidade', 'moldura', 'mascara'],
    text: 'The card face separates interface, frame, reusable background and card-specific illustration. Keep UI sharp above the scene; give frame foil its own frame mask. Leave negative space for rules and title, and keep faces, weapon tips and other key details away from small text.',
  },
  {
    id: 'effect-coverage', source: 'guia-foil-cartas.html · O que produzir no lugar do Houdini',
    tags: ['mask', 'coverage', 'silhouette', 'alpha', 'outline', 'gold', 'contour', 'phase', 'prism', 'effect', 'author', 'mascara', 'cobertura', 'silhueta', 'contorno', 'efeito', 'autor'],
    text: 'Artwork coverage masks are card-specific: export opaque white where the effect applies and transparency elsewhere, aligned to the same 1000×1400 canvas. A silhouette/contour mask, a selective foil-coverage mask and a tileable phase texture have different jobs and must remain separate assets.',
  },
  {
    id: 'motion-separation', source: 'guia-foil-cartas.html · O motor: ponteiro vira variáveis CSS + Lok’nite Living Flair',
    tags: ['motion', 'animation', 'particle', 'particles', 'flair', 'petals', 'snow', 'feather', 'wind', 'parallax', 'reduced', 'pointer', 'tilt', 'movimento', 'animacao', 'particula', 'particulas', 'petala', 'petalas', 'neve', 'floco', 'flocos', 'pena', 'penas', 'vento', 'cristal', 'cristais', 'cinza', 'brasa', 'fagulha'],
    text: 'View-reactive foil follows the bounded pointer pose; ambient Living Flair is a separate procedural animation. Place particle streams between depth planes and in a dedicated foreground pass when they cross the card edge. Never animate the entire artwork cutout to imitate particles; honor reduced-motion preferences.',
  },
  {
    id: 'living-flair-catalog-state-v1', source: 'Lok’nite Studio · current Living Flair catalog status · 2026-11-30',
    status: 'current',
    tags: ['particle', 'particles', 'flair', 'living flair', 'spirit motes', 'petals', 'sakura', 'leaves', 'maple', 'ash', 'embers', 'snow', 'snowflakes', 'feathers', 'crystals', 'wind', 'ribbons', 'particula', 'particulas', 'petalas', 'folhas', 'cinza', 'brasas', 'neve', 'penas', 'cristais', 'vento'],
    text: 'Current editor status: Spirit motes are the only active procedural particle shape. Sakura petals, autumn leaves, volcanic ash, embers, snowflakes, feathers, orbiting crystals and wind ribbons are on standby pending visual redesign; never request these standby shapes as active effects or as author-provided particle art. Keep the layer, depth and color controls for Spirit motes. Re-enable a shape only after its visual remake and independent review.',
  },
  {
    id: 'bushi-registered-blade-v1', source: 'Lok’nite Studio · Bushi art direction',
    status: 'experimental',
    tags: ['C1_10', 'bushi', 'before the cut', 'katana', 'blade', 'lamina', 'bainha', 'laca', 'metallic', 'foreground'],
    text: 'Experimental Bushi art direction, not an approved final frame: plan a complete environment, a transparent subject with the hands in pose, and a separate foreground cutout only where the same prop crosses the frame. Test their join on the neutral proof. For metal limited to the blade and guard, use a coverage PNG aligned to the plane that owns the metal. Treat Living Flair as optional and use Spirit motes only when the card recipe enables it; no other procedural particle silhouette is active. Sakura-petal particles stay on standby until their visual remake passes independent review. Fixed blossoms on a selected frame are placeholder frame decoration, not a particle asset. Keep the name and rules clear of the gesture.',
  },
  {
    id: 'arcanist-runic-orbits-v1', source: 'Lok’nite Studio · Arcanist class flair',
    status: 'experimental',
    tags: ['C1_4', 'arcanist', 'mage', 'wizard', 'magus', 'arcane', 'magic', 'circle', 'circles', 'ring', 'rings', 'orbit', 'orbits', 'mana', 'crystal', 'grimoire', 'book', 'rune', 'runes', 'circulo', 'circulos', 'anel', 'orbita', 'mago', 'grimorio'],
    text: 'Experimental Arcanist/Mage concept, not an approved final frame: an optional class-exclusive procedural Flair lets runes orbit the art in separate rear and front passes, with a small rune ring around the fixed mana-crystal socket. Include it only when enabled in the card recipe. The Studio controls orbit speed; the current implementation is CSS motion, disabled by reduced-motion preference; Unity support is pending. The grimoire-shaped rules frame is a visual placeholder scheduled for redesign. The circles are generated by the frame and need no raster art or mask. Keep the focal face and rules readable, leave the mana socket clear, and do not bake circles, runes, book UI or crystal into artwork.',
  },
  {
    id: 'webgl-limitations', source: 'guia-foil-cartas-parte-3-v2.html · Arquitetura + CEDEC render pipeline',
    tags: ['webgl', 'shader', 'stencil', 'render', 'css', '3d', 'shadowbox', 'depth', 'limitation', 'capability', 'limite', 'capacidade', 'mascara', 'relevo'],
    text: 'True 64×64 displaced relief, GPU stencil apertures, offscreen render targets and per-disc indexed OkLab prisms require a WebGL renderer. CSS can provide layered parallax, alpha-masked finish recipes and procedural flairs, but must label those 3D techniques as future renderer capabilities rather than claim they are already active.',
  },
];

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function retrieveCardKnowledge(query = '', limit = 6) {
  // Keep underscores so structured identifiers such as C1_4 remain atomic.
  // Otherwise every C1 family can match the same generic "c1" token.
  const terms = [...new Set(normalize(query).split(/[^\p{L}\p{N}_]+/u).filter(term => term.length > 1))];
  const ranked = cardProductionKnowledge.map((record, order) => {
    const haystack = normalize([record.id, record.source, record.text, ...record.tags].join(' '));
    const score = terms.reduce((total, term) => total + (record.tags.some(tag => normalize(tag) === term) ? 3 : haystack.includes(term) ? 1 : 0), 0);
    return { record, score, order };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || a.order - b.order);
  const base = cardProductionKnowledge[0];
  const selected = ranked.slice(0, Math.max(0, limit)).map(({ record }) => record);
  return base && !selected.some(record => record.id === base.id) ? [base, ...selected].slice(0, limit) : selected;
}
