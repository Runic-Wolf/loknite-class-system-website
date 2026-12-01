// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import type { CardRow } from './types';
import type { ClassRow } from '../classes/types';
import { emptyArtBrief } from '../../../shared/card-art-brief.js';
import type { SceneSettings } from './card-scene';
import { CardCreationBrief } from './CardCreationBrief';

const { retrieveCardKnowledgeMock } = vi.hoisted(() => ({
  retrieveCardKnowledgeMock: vi.fn((_query: string, _limit?: number) => []),
}));
vi.mock('../../../shared/card-knowledge.js', () => ({ retrieveCardKnowledge: retrieveCardKnowledgeMock }));

const card: CardRow = {
  id: 'bushi-brief-test', name: 'Veyr test', category: 'class', type: 'Skill', element: 'Neutral', cost: '1',
  status: 'RASCUNHO', workflowStatus: 'draft', ruleTextPreview: 'Mark an enemy.', artPath: null,
  ownerId: 'bushi-id', layoutClassId: 'bushi-id', slot: 10, ownerName: 'Bushi', ownerTier: 'C1', ownerSlot: 'C1_10',
  ownerIcon: null, ownerArtwork: null,
};

const classOptions: ClassRow[] = [
  { id: 'fighter-id', name: 'Fighter', tier: 'C1', slot: 'C1_0', parentId: null, concept: null, tags: [], icon: null },
  { id: 'bushi-id', name: 'Bushi', tier: 'C1', slot: 'C1_10', parentId: null, concept: null, tags: [], icon: null },
];
const unassignedDemoCard: CardRow = {
  ...card, ownerId: null, layoutClassId: null, ownerName: 'Fighter', ownerTier: 'C1', ownerSlot: 'C1_0', slot: 0,
};

function BriefHarness({ sceneSettings = {}, row = card }: { sceneSettings?: SceneSettings; row?: CardRow }) {
  const [planeCount, setPlaneCount] = useState(4);
  const [direction, setDirection] = useState(emptyArtBrief);
  const [classChoice, setClassChoice] = useState(row.ownerId ?? '');
  return <CardCreationBrief card={row} rules="Mark an enemy." flavour="" sceneSettings={sceneSettings}
    planeCount={planeCount} onPlaneCountChange={setPlaneCount} direction={direction}
    onDirectionChange={patch => setDirection(current => ({ ...current, ...patch }))}
    classOptions={classOptions} classChoice={classChoice} onClassChoiceChange={setClassChoice}
    onForegroundBreakoutChange={() => {}} />;
}

afterEach(() => {
  cleanup();
  retrieveCardKnowledgeMock.mockClear();
});

describe('CardCreationBrief extra plane prompts', () => {
  it('does not borrow Fighter class direction from the demo preview when no class is selected', async () => {
    const user = userEvent.setup();
    render(<BriefHarness row={unassignedDemoCard} />);

    await user.click(screen.getByText('Ver prompt completo e contexto RAG'));
    const prompt = (screen.getByLabelText('Prompt completo para IA') as HTMLTextAreaElement).value;

    expect(prompt).toContain('"class": null');
    expect(prompt).toContain('target class or an explicit choice that the card is independent');
    expect(prompt).toContain('Do not infer a class from the example card or its preview');
    expect(prompt).not.toContain('Fighter art direction:');
  });

  it('uses the selected class for the prompt and RAG context', async () => {
    const user = userEvent.setup();
    render(<BriefHarness row={unassignedDemoCard} />);

    await user.selectOptions(screen.getByLabelText('Classe que orienta a arte'), 'bushi-id');
    await user.click(screen.getByText('Ver prompt completo e contexto RAG'));
    const prompt = (screen.getByLabelText('Prompt completo para IA') as HTMLTextAreaElement).value;

    expect(prompt).toContain('"class": "Bushi"');
    expect(prompt).toContain('"tier": "C1"');
    expect(prompt).toContain('Bushi art direction:');
    expect(prompt).not.toContain('Fighter art direction:');
    expect(retrieveCardKnowledgeMock.mock.calls.at(-1)?.[0]).toContain('C1_10');
    expect(retrieveCardKnowledgeMock.mock.calls.at(-1)?.[0]).not.toContain('C1_0');
  });

  it('accepts an explicit independent-card choice without asking for a target class', async () => {
    const user = userEvent.setup();
    render(<BriefHarness row={unassignedDemoCard} />);

    await user.selectOptions(screen.getByLabelText('Classe que orienta a arte'), 'independent');
    await user.click(screen.getByText('Ver prompt completo e contexto RAG'));
    const prompt = (screen.getByLabelText('Prompt completo para IA') as HTMLTextAreaElement).value;

    expect(prompt).toContain('"class": null');
    expect(prompt).not.toContain('target class or an explicit choice that the card is independent');
  });

  it('maps sparse author names to matching files and excludes hidden names from RAG', async () => {
    const user = userEvent.setup();
    render(<BriefHarness />);

    await user.click(screen.getByRole('button', { name: /Expanded stack/ }));
    await user.click(screen.getByRole('button', { name: 'Add one depth plane' }));
    await user.click(screen.getByRole('button', { name: 'Add one depth plane' }));
    await user.type(screen.getByLabelText('Plano 05'), 'bruma frontal violeta');
    await user.type(screen.getByLabelText('Plano 07'), 'pétalas-neon-xqz-07');

    await user.click(screen.getByText('Ver prompt completo e contexto RAG'));
    const promptField = screen.getByLabelText('Prompt completo para IA') as HTMLTextAreaElement;
    expect(promptField.value).toContain('extra-05.png');
    expect(promptField.value).toContain('extra-06.png');
    expect(promptField.value).toContain('extra-07.png');
    expect(promptField.value).toContain('Depth plane 07: pétalas-neon-xqz-07');
    expect(promptField.value).toContain('what belongs on depth plane 06');
    expect(retrieveCardKnowledgeMock.mock.calls.at(-1)?.[0]).toContain('pétalas-neon-xqz-07');

    await user.click(screen.getByRole('button', { name: /Four planes/ }));
    expect(retrieveCardKnowledgeMock.mock.calls.at(-1)?.[0]).not.toContain('pétalas-neon-xqz-07');
    expect(promptField.value).not.toContain('pétalas-neon-xqz-07');
  });

  it('resolves a legacy particle shape to Spirit motes and keeps standby shapes out of prompt cues', async () => {
    const user = userEvent.setup();
    render(<BriefHarness sceneSettings={{ mid: {
      x: 0, y: 0, zoom: 100, opacity: 1, depth: 40, visible: true,
      particles: true, particleTexture: 'petals', particleColor: '#e99ac8',
    } }} />);

    await user.click(screen.getByText('Ver prompt completo e contexto RAG'));
    const prompt = (screen.getByLabelText('Prompt completo para IA') as HTMLTextAreaElement).value;

    expect(prompt).toContain('"texture": "Spirit motes"');
    expect(prompt).toContain('Prompt cues: living full art depth-aware Spirit motes');
    expect(prompt).toContain('Other particle silhouettes are unavailable');
    expect(prompt).not.toMatch(/Prompt cues:[^\n]*(petals|snowflakes|feathers|crystals|wind ribbons|embers|volcanic ash)/i);
  });

  it('copies every author choice into the generated art prompt', async () => {
    const user = userEvent.setup();
    const previousClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      render(<BriefHarness />);

      await user.type(screen.getByLabelText('O que está acontecendo na cena?'), 'A shield wall holds beneath the storm.');
      await user.type(screen.getByLabelText('O que cruza o frame em primeiro plano?'), 'The katana point breaks the lower-right edge.');
      await user.type(screen.getByLabelText('Qual é o foco da ilustração?'), 'A broad Juggernaut in a full helmet.');
      await user.type(screen.getByLabelText('Paleta e estilo'), 'Slate steel, garnet cloth, amber stormlight.');
      await user.type(screen.getByLabelText('Qual detalhe recebe o acabamento?'), 'A narrow gold highlight along the blade.');

      await user.click(screen.getByRole('button', { name: 'Copiar prompt para IA' }));

      expect(writeText).toHaveBeenCalledOnce();
      const prompt = writeText.mock.calls[0]?.[0] as string;
      expect(prompt).toContain('A shield wall holds beneath the storm.');
      expect(prompt).toContain('The katana point breaks the lower-right edge.');
      expect(prompt).toContain('A broad Juggernaut in a full helmet.');
      expect(prompt).toContain('Slate steel, garnet cloth, amber stormlight.');
      expect(prompt).toContain('A narrow gold highlight along the blade.');
      expect(prompt).toContain('"title": "Veyr test"');
      expect(prompt).toContain('"class": "Bushi"');
      expect(prompt).toContain('"rules": "Mark an enemy."');
      expect(prompt).toContain('composition-proof.png');
    } finally {
      if (previousClipboard) Object.defineProperty(navigator, 'clipboard', previousClipboard);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});
