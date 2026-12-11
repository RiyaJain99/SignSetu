import { createContext, useContext, useState, type ReactNode } from 'react';

export type Mode = 'child' | 'parent';
const Ctx = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({ mode: 'child', setMode: () => {} });

/** "Child Turn" / "Parent Coach" toggle shared by every screen. */
export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('child');
  return <Ctx.Provider value={{ mode, setMode }}>{children}</Ctx.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export const useMode = () => useContext(Ctx);
