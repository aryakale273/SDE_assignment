import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLedger } from '../context/LedgerContext.jsx';
import { renderWithProviders } from '../test/renderWithProviders.jsx';
import { LendDialog } from './LendDialog.jsx';

// jsdom doesn't implement <dialog>.showModal(), so give it a minimal version.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
});

afterEach(() => vi.restoreAllMocks());

function OpenOnMount() {
  const { openLend } = useLedger();
  useEffect(() => openLend(), [openLend]);
  return <LendDialog />;
}

function mockApi(responses) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
    const path = new URL(url).pathname;
    const handler = responses[`${options.method ?? 'GET'} ${path}`];
    const [status, body] = handler ? handler(options) : [404, { error: { message: 'Not mocked' } }];
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
}

const lists = {
  'GET /api/items': () => [200, { items: [{ _id: 'i1', name: 'Dune' }] }],
  'GET /api/people': () => [200, { people: [{ _id: 'p1', name: 'Aarav' }] }],
};

describe('<LendDialog>', () => {
  it('shows validation errors before calling the API', async () => {
    const fetchMock = mockApi(lists);
    renderWithProviders(<OpenOnMount />);
    await screen.findByRole('option', { name: 'Dune' });

    await userEvent.click(screen.getByRole('button', { name: 'Lend it' }));

    expect(screen.getByText('Choose what you’re lending.')).toBeInTheDocument();
    expect(screen.getByText('Choose who is borrowing it.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(0);
  });

  it('asks for a name when lending to someone new, then sends newPersonName', async () => {
    let sent;
    mockApi({
      ...lists,
      'POST /api/loans': (options) => {
        sent = JSON.parse(options.body);
        return [201, { loan: { item: { name: 'Dune' }, person: { name: 'Riya' }, dueAt: '2030-01-01T00:00:00.000Z' } }];
      },
    });
    renderWithProviders(<OpenOnMount />);
    await screen.findByRole('option', { name: 'Dune' });

    await userEvent.selectOptions(screen.getByLabelText('What are you lending?'), 'i1');
    await userEvent.selectOptions(screen.getByLabelText('Who’s borrowing it?'), '__new');
    await userEvent.type(screen.getByLabelText('Their name'), 'Riya');
    await userEvent.click(screen.getByRole('button', { name: 'Lend it' }));

    await waitFor(() => expect(sent).toBeDefined());
    expect(sent).toMatchObject({ itemId: 'i1', newPersonName: 'Riya' });
    expect(sent.personId).toBeUndefined();
    expect(await screen.findByText(/Lent Dune to Riya/)).toBeInTheDocument();
  });

  it('shows the server’s message when the API rejects the loan', async () => {
    mockApi({
      ...lists,
      'POST /api/loans': () => [409, { error: { code: 'CONFLICT', message: 'Dune is already lent out.' } }],
    });
    renderWithProviders(<OpenOnMount />);
    await screen.findByRole('option', { name: 'Dune' });

    await userEvent.selectOptions(screen.getByLabelText('What are you lending?'), 'i1');
    await userEvent.selectOptions(screen.getByLabelText('Who’s borrowing it?'), 'p1');
    await userEvent.click(screen.getByRole('button', { name: 'Lend it' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Dune is already lent out.');
  });
});
