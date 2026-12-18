import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const LedgerContext = createContext(null);

/**
 * App-wide actions that several screens share:
 *  - `version` goes up after any change (lend, return, edit) so every screen refetches.
 *  - `openLend(preset)` opens the Lend dialog from anywhere (header, item page, person page).
 */
export function LedgerProvider({ children }) {
  const [version, setVersion] = useState(0);
  const [lendPreset, setLendPreset] = useState(null);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const openLend = useCallback((preset = {}) => setLendPreset(preset), []);
  const closeLend = useCallback(() => setLendPreset(null), []);

  const value = useMemo(
    () => ({ version, refresh, lendPreset, openLend, closeLend }),
    [version, refresh, lendPreset, openLend, closeLend],
  );
  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
}

export function useLedger() {
  const ctx = useContext(LedgerContext);
  if (!ctx) throw new Error('useLedger must be used inside <LedgerProvider>');
  return ctx;
}
