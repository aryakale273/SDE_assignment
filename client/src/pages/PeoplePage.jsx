import { useState } from 'react';
import { Link } from 'react-router-dom';
import { peopleApi } from '../api/index.js';
import { Button } from '../components/Button.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { PersonFormDialog } from '../components/PersonFormDialog.jsx';
import { Reliability } from '../components/Reliability.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useLedger } from '../context/LedgerContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import table from '../components/RuledTable.module.css';
import styles from './PeoplePage.module.css';

export function PeoplePage() {
  useDocumentTitle('People');
  const { refresh } = useLedger();
  const [adding, setAdding] = useState(false);
  const { data, error } = useApi(() => peopleApi.list(), []);
  const people = data?.people ?? [];

  return (
    <div className="page">
      <PageHeader title="People" actions={<Button variant="primary" onClick={() => setAdding(true)}>Add person</Button>}>
        Everyone you lend to. “On time” is the share of returned things that came back by their due date.
      </PageHeader>

      {error && !data && <ErrorState error={error} onRetry={refresh} />}
      {!data && !error && <Loading />}

      {data && people.length === 0 && (
        <EmptyState title="No one here yet" action={<Button variant="primary" onClick={() => setAdding(true)}>Add a person</Button>}>
          People are also added automatically when you lend something to someone new.
        </EmptyState>
      )}

      {people.length > 0 && (
        <div className={table.wrap}>
          <table className={`${table.table} ${table.stack}`}>
            <thead>
              <tr>
                <th>Name</th>
                <th className={table.num}>Has now</th>
                <th className={table.num}>Borrowed</th>
                <th className={`${table.right} ${styles.onTimeHead}`}>On time</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person._id}>
                  <td>
                    <Link className={table.primary} to={`/people/${person._id}`}>{person.name}</Link>
                    {person.contact && <span className={table.sub}>{person.contact}</span>}
                  </td>
                  <td data-label="Has now" className={table.num}>
                    {person.stats.active}
                    {person.stats.overdue > 0 && <span className={styles.overdue}> ({person.stats.overdue} overdue)</span>}
                  </td>
                  <td data-label="Borrowed" className={`${table.num} ${table.muted}`}>{person.stats.total}</td>
                  <td className={table.right}>
                    <Reliability stats={person.stats} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PersonFormDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
