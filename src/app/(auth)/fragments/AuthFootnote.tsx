import type { ReactNode } from 'react';

interface IAuthFootnoteProps {
  children: ReactNode;
}

export const AuthFootnote = ({ children }: IAuthFootnoteProps) => (
  <p className="mt-6 text-center font-grotesk text-sm text-[color:var(--hero-ground-muted)] compact:mt-4">{children}</p>
);
