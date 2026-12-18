import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from './States.jsx';

/** Sends signed-out visitors to /login, remembering where they were going. */
export function RequireAuth({ children }) {
  const { status, retrySession } = useAuth();
  const location = useLocation();

  if (status === 'checking') return <Loading label="Checking your session" />;
  if (status === 'unreachable') {
    return (
      <div className="page">
        <ErrorState
          error={{ message: 'Can’t reach the server. Check that the API is running, then try again.' }}
          onRetry={retrySession}
        />
      </div>
    );
  }
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
