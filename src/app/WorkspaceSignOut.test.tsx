// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WorkspaceSignOut } from './WorkspaceSignOut';

afterEach(cleanup);

describe('WorkspaceSignOut', () => {
  it('clears the team session through the team logout route', () => {
    const { container } = render(<WorkspaceSignOut session={{ email: 'team@example.test', admin: false, provider: 'team' }} className="logout">Sign out</WorkspaceSignOut>);
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/auth/logout');
    expect(form?.getAttribute('method')).toBe('post');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('uses the Access logout route for Access sessions', () => {
    const { container } = render(<WorkspaceSignOut session={{ email: 'access@example.test', admin: false, provider: 'access' }} className="logout">Sign out</WorkspaceSignOut>);
    const form = container.querySelector('form');

    expect(form?.getAttribute('action')).toBe('/auth/logout?provider=access');
    expect(form?.getAttribute('method')).toBe('post');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('does not offer logout for the loopback development identity', () => {
    const { container } = render(<WorkspaceSignOut session={{ email: 'dev@loknite.local', admin: true, local: true }} className="logout">Sign out</WorkspaceSignOut>);

    expect(container.firstChild).toBeNull();
  });
});
