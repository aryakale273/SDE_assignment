import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryLabel } from '../utils/categories.js';
import { dueLabel, dueTone, formatDate } from '../utils/dates.js';
import { useLedger } from '../context/LedgerContext.jsx';
import { Button } from './Button.jsx';
import { ExtendDialog } from './ExtendDialog.jsx';
import { ReturnDialog } from './ReturnDialog.jsx';
import { Stamp } from './Stamp.jsx';
import styles from './LoanCard.module.css';

/**
 * An active loan drawn as a library checkout card: who has it, since when, when it's due,
 * and a stamp with the due status. After "Mark returned" a RETURNED stamp lands on the card
 * before the list refreshes.
 */
export function LoanCard({ loan, showPerson = true }) {
  const { refresh } = useLedger();
  const [dialog, setDialog] = useState(null); // 'return' | 'extend' | null
  const [justReturned, setJustReturned] = useState(false);
  const tone = justReturned ? 'returned' : dueTone(loan.dueAt);

  const handleReturned = () => {
    setDialog(null);
    setJustReturned(true);
    // Let the stamp animation play, then reload so the card moves to "returned".
    setTimeout(refresh, 1100);
  };

  return (
    <article className={`${styles.card} ${styles[tone]}`} aria-label={`${loan.item?.name}, ${dueLabel(loan.dueAt)}`}>
      <header className={styles.head}>
        <span className={styles.hole} aria-hidden="true" />
        <h3 className={styles.name}>
          <Link to={`/shelf/${loan.item?._id}`}>{loan.item?.name ?? 'Deleted item'}</Link>
        </h3>
        <span className={styles.category}>{categoryLabel(loan.item?.category)}</span>
      </header>

      <dl className={styles.rows}>
        {showPerson && (
          <div className={styles.row}>
            <dt>With</dt>
            <dd>
              <Link to={`/people/${loan.person?._id}`}>{loan.person?.name}</Link>
            </dd>
          </div>
        )}
        <div className={styles.row}>
          <dt>Since</dt>
          <dd>{formatDate(loan.lentAt)}</dd>
        </div>
        <div className={styles.row}>
          <dt>Due back</dt>
          <dd>
            {formatDate(loan.dueAt)}
            {loan.extensions > 0 && <span className={styles.extended}> (extended)</span>}
          </dd>
        </div>
      </dl>

      {loan.note && <p className={styles.note}>“{loan.note}”</p>}

      <div className={styles.stamp}>
        {justReturned ? (
          <Stamp tone="returned" pressed>
            Returned
          </Stamp>
        ) : (
          <Stamp tone={tone === 'ok' ? 'out' : tone}>{dueLabel(loan.dueAt)}</Stamp>
        )}
      </div>

      <footer className={styles.actions}>
        <Button size="sm" onClick={() => setDialog('return')} disabled={justReturned}>
          Mark returned
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setDialog('extend')} disabled={justReturned}>
          Extend
        </Button>
      </footer>

      <ReturnDialog loan={dialog === 'return' ? loan : null} onClose={() => setDialog(null)} onReturned={handleReturned} />
      <ExtendDialog loan={dialog === 'extend' ? loan : null} onClose={() => setDialog(null)} />
    </article>
  );
}
