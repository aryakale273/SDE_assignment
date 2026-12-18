import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { itemsApi } from '../api/index.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ItemFormDialog } from '../components/ItemFormDialog.jsx';
import { LoanCard } from '../components/LoanCard.jsx';
import { Stamp } from '../components/Stamp.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { categoryLabel } from '../utils/categories.js';
import { formatDate, wasReturnedLate } from '../utils/dates.js';
import { plural } from '../utils/plural.js';
import styles from './DetailPage.module.css';

/** One item, with its whole lending history written out like a library book's card. */
export function ItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { openLend, refresh } = useLedger();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data, error } = useApi(() => itemsApi.get(id), [id]);
  useDocumentTitle(data?.item.name ?? 'Item');

  if (error && !data) return <div className="page"><ErrorState error={error} onRetry={error.status !== 404 ? refresh : undefined} /></div>;
  if (!data) return <div className="page"><Loading /></div>;

  const { item, loans } = data;
  const active = item.activeLoan;
  const returned = loans.filter((l) => l.status === 'returned');
  const onTime = returned.filter((l) => !wasReturnedLate(l)).length;

  const remove = async () => {
    await itemsApi.remove(item._id);
    toast(`Deleted ${item.name}`);
    navigate('/shelf');
  };

  return (
    <div className="page">
      <Link to="/shelf" className={styles.back}>Shelf</Link>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{item.name}</h1>
          <p className={styles.meta}>
            {categoryLabel(item.category)}. {loans.length ? `Lent ${plural(loans.length, 'time')}` : 'Never lent yet'}
            {returned.length > 0 && `, back on time ${onTime} of ${returned.length}`}.
          </p>
          {item.notes && <p className={styles.notes}>{item.notes}</p>}
        </div>
        <div className={styles.actions}>
          {!active && <Button variant="primary" onClick={() => openLend({ itemId: item._id })}>Lend this</Button>}
          <Button onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="danger" onClick={() => setDeleting(true)}>Delete</Button>
        </div>
      </header>

      <div className={styles.columns}>
        {active && (
          <section aria-labelledby="now">
            <h2 id="now" className={styles.sectionTitle}>Right now</h2>
            <LoanCard loan={{ ...active, item }} />
          </section>
        )}

        <section aria-labelledby="history" className={styles.historySection}>
          <h2 id="history" className={styles.sectionTitle}>Lending card</h2>
          <div className={styles.libraryCard}>
            <div className={styles.cardTitle}>
              <span>{item.name}</span>
              <span>{categoryLabel(item.category)}</span>
            </div>
            <table className={styles.cardTable}>
              <thead>
                <tr>
                  <th>Borrowed by</th>
                  <th>Out</th>
                  <th>Due</th>
                  <th>Back</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => (
                  <tr key={loan._id}>
                    <td><Link to={`/people/${loan.person?._id}`}>{loan.person?.name ?? 'Removed'}</Link></td>
                    <td>{formatDate(loan.lentAt)}</td>
                    <td>{formatDate(loan.dueAt)}</td>
                    <td>
                      {loan.status === 'active' ? (
                        <Stamp size="sm" tone={loan.isOverdue ? 'overdue' : 'out'}>{loan.isOverdue ? 'Overdue' : 'Out'}</Stamp>
                      ) : (
                        <span className={styles.returnedCell}>
                          {formatDate(loan.returnedAt)}
                          {wasReturnedLate(loan) && <Stamp size="sm" tone="overdue">Late</Stamp>}
                          {loan.returnCondition && loan.returnCondition !== 'good' && (
                            <span className={styles.condition}>{loan.returnCondition}</span>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {/* Blank ruled lines, like an unused library card. */}
                {Array.from({ length: Math.max(0, 5 - loans.length) }).map((_, i) => (
                  <tr key={`blank-${i}`} aria-hidden="true" className={styles.blank}>
                    <td colSpan={4}>{i === 0 && loans.length === 0 ? 'No one has borrowed this yet.' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <ItemFormDialog open={editing} item={item} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={deleting}
        title={`Delete ${item.name}?`}
        description="It will be removed from your shelf along with its lending history. This can’t be undone."
        confirmLabel="Delete item"
        onConfirm={remove}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
