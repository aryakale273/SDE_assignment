import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { itemsApi } from '../api/index.js';
import { Button } from '../components/Button.jsx';
import { ItemFormDialog } from '../components/ItemFormDialog.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ReturnDialog } from '../components/ReturnDialog.jsx';
import { Stamp } from '../components/Stamp.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { CATEGORIES, categoryLabel } from '../utils/categories.js';
import { dueLabel, dueTone } from '../utils/dates.js';
import { plural } from '../utils/plural.js';
import table from '../components/RuledTable.module.css';
import styles from './ShelfPage.module.css';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'available', label: 'On the shelf' },
  { value: 'lent', label: 'Lent out' },
];

/** Filters live in the URL (?q=&category=&status=) so they survive refresh and can be shared. */
export function ShelfPage() {
  useDocumentTitle('Shelf');
  const { openLend, refresh } = useLedger();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const status = params.get('status') ?? '';

  const [search, setSearch] = useState(q);
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [returning, setReturning] = useState(null);

  // Wait until typing pauses before searching, instead of a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => updateParam('q', search.trim()), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function updateParam(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('add');
        return next;
      },
      { replace: true },
    );
  }

  const { data, error, loading } = useApi(() => itemsApi.list({ q, category, status }), [q, category, status]);
  const items = data?.items ?? [];
  const filtered = Boolean(q || category || status);

  return (
    <div className="page">
      <PageHeader title="Shelf" actions={<Button variant="primary" onClick={() => setAdding(true)}>Add item</Button>}>
        Everything you own that you might lend. Items stay here while they’re out, marked with who has them.
      </PageHeader>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span className="visually-hidden">Search items</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input type="search" value={search} placeholder="Search by name" onChange={(e) => setSearch(e.target.value)} />
        </label>

        <div className={styles.tabs} role="radiogroup" aria-label="Show">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="radio"
              aria-checked={status === tab.value}
              className={styles.tab}
              onClick={() => updateParam('status', tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className={styles.category}>
          <span className="visually-hidden">Category</span>
          <select value={category} onChange={(e) => updateParam('category', e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
      </div>

      {error && !data && <ErrorState error={error} onRetry={refresh} />}
      {!data && !error && <Loading />}

      {data && items.length === 0 && (
        filtered ? (
          <EmptyState title="No items match" action={<Button onClick={() => { setSearch(''); setParams({}); }}>Clear filters</Button>}>
            Try a different name, or show all categories.
          </EmptyState>
        ) : (
          <EmptyState title="Your shelf is empty" action={<Button variant="primary" onClick={() => setAdding(true)}>Add your first item</Button>}>
            Add the things friends tend to borrow: books, tools, games, gear.
          </EmptyState>
        )
      )}

      {items.length > 0 && (
        <>
          <p className={styles.count} aria-live="polite">{loading ? 'Updating…' : plural(items.length, 'item')}</p>
          <div className={table.wrap}>
            <table className={`${table.table} ${table.stack}`}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Where it is</th>
                  <th className={table.right}><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const loan = item.activeLoan;
                  const tone = loan ? dueTone(loan.dueAt) : null;
                  return (
                    <tr key={item._id}>
                      <td>
                        <Link className={table.primary} to={`/shelf/${item._id}`}>{item.name}</Link>
                        {item.notes && <span className={table.sub}>{item.notes}</span>}
                      </td>
                      <td data-label="Category" className={table.muted}>{categoryLabel(item.category)}</td>
                      <td>
                        {loan ? (
                          <span className={styles.where}>
                            <Stamp size="sm" tone={tone === 'ok' ? 'out' : tone}>{dueLabel(loan.dueAt)}</Stamp>
                            <span>with <Link to={`/people/${loan.person?._id}`}>{loan.person?.name}</Link></span>
                          </span>
                        ) : (
                          <span className={styles.home}>On the shelf</span>
                        )}
                      </td>
                      <td className={table.right}>
                        {loan ? (
                          <Button size="sm" onClick={() => setReturning({ ...loan, item })}>Mark returned</Button>
                        ) : (
                          <Button size="sm" onClick={() => openLend({ itemId: item._id })}>Lend</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ItemFormDialog open={adding} onClose={() => setAdding(false)} />
      <ReturnDialog
        loan={returning}
        onClose={() => setReturning(null)}
        onReturned={() => {
          setReturning(null);
          refresh();
        }}
      />
    </div>
  );
}
