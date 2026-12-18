import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LedgerProvider } from '../context/LedgerContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

/** Renders a component inside the router and app contexts it expects. */
export function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <LedgerProvider>{ui}</LedgerProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}
