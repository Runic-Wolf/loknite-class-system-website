import { describe, expect, it } from 'vitest';
import { hrefWithParams, withoutRecordParams } from './urls';

describe('card record URL helpers', () => {
  it('leaves a new-card flow when discarding its draft and preserves gallery filters', () => {
    const params = new URLSearchParams('view=cards&category=class&family=10&create=1&focus=finish');

    const next = withoutRecordParams(params);

    expect(next.get('create')).toBeNull();
    expect(next.get('focus')).toBeNull();
    expect(next.get('view')).toBe('cards');
    expect(next.get('category')).toBe('class');
    expect(next.get('family')).toBe('10');
    expect(hrefWithParams(next, { view: 'cards' })).toBe('/?view=cards&category=class&family=10');
  });
});
