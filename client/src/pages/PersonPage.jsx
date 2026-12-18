import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { peopleApi } from '../api/index.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { LoanCard } from '../components/LoanCard.jsx';
import { PersonFormDialog } from '../components/PersonFormDialog.jsx';
import { Reliability } from '../components/Reliability.jsx';
import { Stamp } from '../components/Stamp.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { formatDate, wasReturnedLate } from '../utils/dates.js';
import { plural } from '../utils/plural.js';
import table from '../components/RuledTable.module.css';
import styles from './DetailPage.module.css';

function summary(name, stats) {
  const first = name.split(' ')[0];
  if (stats.total === 0) return `${first} hasn’t borrowed anything yet.`;
  const returnedPart = stats.returned
    ? ` and returned ${stats.returnedOnTime} of ${stats.returned} on time`
    : '';
  return `${first} has borrowed ${plural(stats.total, 'thing')}${returnedPart}.`;
}

export function PersonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { openLend, refresh } = useLedger();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data, error } = useApi(() => peopleApi.get(id), [id]);
  useDocumentTitle(data?.person.name ?? 'Person');

  if (error && !data) return <div className="page"><ErrorState error={error} onRetry={error.status !== 404 ? refresh : undefined} /></div>;
  if (!data) return <div className="page"><Loading /></div>;

  const { person, loans } = data;
  const active = loans.filter((l) => l.status === 'active');
  const past = loans.filter((l) => l.status === 'returned');

  const remove = async () => {
    await peopleApi.remove(person._id);
    toast(`Removed ${person.name}`);
    navigate('/people');
  };

  return (
    <div className="page">
      <Link to="/people" className={styles.back}>People</Link>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{person.name}</h1>
          <p className={styles.meta}>{summary(person.name, person.stats)}</p>
          {person.contact && <p className={styles.notes}>{person.contact}</p>}
          {person.notes && <p className={styles.notes}>{person.notes}</p>}
        </div>
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => openLend({ personId: person._id })}>
            Lend to {person.name.split(' ')[0]}
          </Button>
          <Button onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="danger" onClick={() => setDeleting(true)}>Remove</Button>
        </div>
      </header>

      <section aria-labelledby="has-now">
        <h2 id="has-now" className={styles.sectionTitle}>Has now</h2>
        {active.length ? (
          <div className={styles.cardGrid}>
            {active.map((loan) => (
              <LoanCard key={loan._id} loan={{ ...loan, person }} showPerson={false} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing of yours right now" />
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past" className={styles.spaced}>
          <div className={styles.sectionRow}>
            <h2 id="past" className={styles.sectionTitle}>Returned</h2>
            <Reliability stats={person.stats} />
          </div>
          <div className={table.wrap}>
            <table className={`${table.table} ${table.stack}`}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Out</th>
                  <th>Due</th>
                  <th>Back</th>
                  <th className={table.right}>Timing</th>
                </tr>
              </thead>
              <tbody>
                {past.map((loan) => (
                  <tr key={loan._id}>
                    <td><Link className={table.primary} to={`/shelf/${loan.item?._id}`}>{loan.item?.name}</Link></td>
                    <td data-label="Out" className={table.muted}>{formatDate(loan.lentAt)}</td>
                    <td data-label="Due" className={table.muted}>{formatDate(loan.dueAt)}</td>
                    <td data-label="Back">{formatDate(loan.returnedAt)}</td>
                    <td className={table.right}>
                      {wasReturnedLate(loan) ? <Stamp size="sm" tone="overdue">Late</Stamp> : <Stamp size="sm" tone="returned">On time</Stamp>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <PersonFormDialog open={editing} person={person} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={deleting}
        title={`Remove ${person.name}?`}
        description="Their borrowing history will be deleted too. This can’t be undone."
        confirmLabel="Remove person"
        onConfirm={remove}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
