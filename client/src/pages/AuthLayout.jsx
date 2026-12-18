import { Logo } from '../components/Logo.jsx';
import { Stamp } from '../components/Stamp.jsx';
import styles from './AuthPage.module.css';

const SAMPLE = [
  { who: 'Aarav M.', out: '2 Mar', due: '16 Mar', back: <Stamp size="sm" tone="returned">On time</Stamp> },
  { who: 'Riya S.', out: '1 Apr', due: '15 Apr', back: <Stamp size="sm" tone="overdue">Late</Stamp> },
  { who: 'Kabir S.', out: '9 May', due: '23 May', back: <Stamp size="sm" tone="out">Out</Stamp> },
];

/** Two-column frame for sign in / sign up: what the app does on the left, the form on the right. */
export function AuthLayout({ title, children }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <Logo inverted />
        <div className={styles.pitch}>
          <h1 className={styles.pitchTitle}>Remember who has your things.</h1>
          <p className={styles.pitchText}>
            Boomerang is a ledger for what you lend: books, tools, games. Log who borrowed it, set a due date and see
            what’s overdue at a glance.
          </p>
        </div>
        <div className={styles.sampleCard} aria-hidden="true">
          <div className={styles.sampleHead}>
            <span>Cordless drill</span>
            <span>Tool</span>
          </div>
          <table>
            <tbody>
              {SAMPLE.map((row) => (
                <tr key={row.who}>
                  <td>{row.who}</td>
                  <td>{row.out}</td>
                  <td>{row.due}</td>
                  <td>{row.back}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </aside>
      <main className={styles.main}>
        <div className={styles.formWrap}>
          <h2 className={styles.formTitle}>{title}</h2>
          {children}
        </div>
      </main>
    </div>
  );
}
