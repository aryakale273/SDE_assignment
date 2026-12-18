import { Link } from 'react-router-dom';
import { loansApi } from '../api/index.js';
import { Button } from '../components/Button.jsx';
import { LoanCard } from '../components/LoanCard.jsx';
import { ShelfStrip } from '../components/ShelfStrip.jsx';
import { Stamp } from '../components/Stamp.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { daysUntil, formatDate, wasReturnedLate } from '../utils/dates.js';
import { plural } from '../utils/plural.js';
import table from '../components/RuledTable.module.css';
import styles from './LedgerPage.module.css';

/** The headline sentence: the whole state of your lending in plain words. */
function headline({ items, out, borrowers, overdue, dueThisWeek }) {
  if (items === 0) return ['Your shelf is empty.', 'Add the things you lend out, then track who has them.'];
  if (out === 0) return ['Everything is home.', `All ${plural(items, 'thing')} on your shelf are with you.`];

  const first = `${plural(out, 'thing')} ${out === 1 ? 'is' : 'are'} out with ${plural(borrowers, 'person', 'people')}.`;
  const parts = [];
  if (overdue) parts.push(`${overdue} overdue`);
  if (dueThisWeek) parts.push(`${dueThisWeek} due back this week`);
  return [first, parts.length ? `${parts.join(', ')}.` : 'Nothing is due back this week.'];
}

function LoanGroup({ title, loans }) {
  if (!loans.length) return null;
  return (
    <section className={styles.group} aria-labelledby={`group-${title}`}>
      <h2 id={`group-${title}`} className={styles.groupTitle}>
        {title} <span className={styles.count}>{loans.length}</span>
      </h2>
      <div className={styles.cards}>
        {loans.map((loan) => (
          <LoanCard key={loan._id} loan={loan} />
        ))}
      </div>
    </section>
  );
}

export function LedgerPage() {
  useDocumentTitle('Ledger');
  const { openLend, refresh } = useLedger();
  const { data, error, loading } = useApi(() => loansApi.summary(), []);

  if (error && !data) return <div className="page"><ErrorState error={error} onRetry={refresh} /></div>;
  if (!data) return <div className="page"><Loading /></div>;

  const { counts, active, recentReturns } = data;
  const [line1, line2] = headline(counts);
  const overdue = active.filter((l) => daysUntil(l.dueAt) < 0);
  const thisWeek = active.filter((l) => daysUntil(l.dueAt) >= 0 && daysUntil(l.dueAt) <= 7);
  const later = active.filter((l) => daysUntil(l.dueAt) > 7);

  return (
    <div className="page" aria-busy={loading}>
      <section className={styles.hero}>
        <div>
          <h1 className={styles.headline}>{line1}</h1>
          <p className={styles.subline}>{line2}</p>
        </div>
        {counts.items > 0 && <ShelfStrip total={counts.items} out={counts.out} overdue={counts.overdue} />}
      </section>

      {counts.items === 0 && (
        <EmptyState title="Start with one thing you often lend" action={<Button variant="primary" to="/shelf?add=1">Add an item</Button>}>
          A book, a drill, a board game. Once it’s on your shelf you can lend it and set a due date.
        </EmptyState>
      )}
      {counts.items > 0 && active.length === 0 && (
        <EmptyState title="Nothing is out right now" action={<Button variant="primary" onClick={() => openLend()}>Lend something</Button>}>
          When you lend something, it appears here with its due date.
        </EmptyState>
      )}

      <LoanGroup title="Overdue" loans={overdue} />
      <LoanGroup title="Due in the next 7 days" loans={thisWeek} />
      <LoanGroup title="Out for longer" loans={later} />

      {recentReturns.length > 0 && (
        <section className={styles.group} aria-labelledby="recent">
          <h2 id="recent" className={styles.groupTitle}>Recently back</h2>
          <div className={table.wrap}>
            <table className={`${table.table} ${table.stack}`}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>From</th>
                  <th>Returned</th>
                  <th className={table.right}>Timing</th>
                </tr>
              </thead>
              <tbody>
                {recentReturns.map((loan) => (
                  <tr key={loan._id}>
                    <td><Link className={table.primary} to={`/shelf/${loan.item?._id}`}>{loan.item?.name}</Link></td>
                    <td data-label="From"><Link to={`/people/${loan.person?._id}`}>{loan.person?.name}</Link></td>
                    <td data-label="Returned" className={table.muted}>{formatDate(loan.returnedAt)}</td>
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
    </div>
  );
}
