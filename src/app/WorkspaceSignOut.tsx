import type { ReactNode } from 'react';
import type { Session } from '../features/classes/types';

type WorkspaceSignOutProps = {
  session: Session;
  className: string | undefined;
  children: ReactNode;
};

/** Use the logout endpoint owned by the identity provider for this session. */
export function WorkspaceSignOut({ session, className, children }: WorkspaceSignOutProps) {
  if (session.local) return null;

  if (session.provider === 'team') {
    return <form action="/auth/logout" method="post">
      <button className={className} aria-label="Sign out" title="Sign out" type="submit">{children}</button>
    </form>;
  }

  return <form action="/auth/logout?provider=access" method="post">
    <button className={className} aria-label="Sign out" title="Sign out" type="submit">{children}</button>
  </form>;
}
