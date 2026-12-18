import { Button } from '../components/Button.jsx';
import { EmptyState } from '../components/States.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="page">
      <EmptyState title="This page doesn’t exist" action={<Button variant="primary" to="/">Go to the ledger</Button>}>
        The link may be old, or the item or person was deleted.
      </EmptyState>
    </div>
  );
}
