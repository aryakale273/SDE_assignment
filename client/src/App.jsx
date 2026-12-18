import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { RequireAuth } from './components/RequireAuth.jsx';
import { ItemPage } from './pages/ItemPage.jsx';
import { LedgerPage } from './pages/LedgerPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PeoplePage } from './pages/PeoplePage.jsx';
import { PersonPage } from './pages/PersonPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ShelfPage } from './pages/ShelfPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<LedgerPage />} />
        <Route path="shelf" element={<ShelfPage />} />
        <Route path="shelf/:id" element={<ItemPage />} />
        <Route path="people" element={<PeoplePage />} />
        <Route path="people/:id" element={<PersonPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
