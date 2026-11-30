// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import type { CardRow } from './types';
import { emptyArtBrief } from '../../../shared/card-art-brief.js';
import { CardCreationBrief } from './CardCreationBrief';

const { retrieveCardKnowledgeMock } = vi.hoisted(() => ({
  retrieveCardKnowledgeMock: vi.fn((_query: string, _limit?: number) => []),
}));
vi.mock('../../../shared/card-knowledge.js', () => ({ retrieveCardKnowledge: retrieveCardKnowledgeMock }));

const card: CardRow = {
  id: 'bushi-brief-test', name: 'Veyr test', category: 'class', type: 'Skill', element: 'Neutral', cost: '1',
  status: 'RASCUNHO', workflowStatus: 'draft', ruleTextPreview: 'Mark an enemy.', artPath: null,
  ownerId: null, layoutClassId: null, slot: 10, ownerName: 'Bushi', ownerTier: 'C1', ownerSlot: 'C1_10',
  ownerIcon: null, ownerArtwork: null,
};

function BriefHarness() {
  const [planeCount, setPlaneCount] = useState(4);
  const [direction, setDirection] = useState(emptyArtBrief);
  return <CardCreationBrief card={card} rules="Mark an enemy." flavour="" sceneSettings={{}}
    planeCount={planeCount} onPlaneCountChange={setPlaneCount} direction={direction}
    onDirectionChange={patch => setDirection(current => ({ ...current, ...patch }))} />;
}

afterEach(() => {
  cleanup();
  retrieveCardKnowledgeMock.mockClear();
});

describe('CardCreationBrief extra plane prompts', () => {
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
});
