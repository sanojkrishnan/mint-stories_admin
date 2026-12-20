import { RewardsPage } from './pages/RewardsPage';
import { SupportPage } from './pages/SupportPage';
import { DramasPage } from './pages/DramasPage';
import { DramaEditorPage } from './pages/DramaEditorPage';
import { DashboardPage } from './pages/DashboardPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { SessionExpiryListener } from './components/layout/SessionExpiryListener';
import { LoginPage } from './pages/LoginPage';
import { EpisodesPage } from './pages/EpisodesPage';

/** Defines public login and authenticated admin application routes. */
export function AppRouter() {
  return (
    <>
      <SessionExpiryListener />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="earnings" element={<DashboardPage earnings />} />
            <Route path="dramas" element={<DramasPage />} />
            <Route path="dramas/new" element={<DramaEditorPage />} />
            <Route path="dramas/:dramaId/analytics" element={<DashboardPage />} />
            <Route path="dramas/:dramaId/edit" element={<DramaEditorPage />} />
            <Route path="dramas/:dramaId/episodes" element={<EpisodesPage />} />
            <Route path="dramas/:dramaId/episodes/new" element={<EpisodesPage upload />} />
            <Route path="dramas/:dramaId/episodes/:episodeId/edit" element={<EpisodesPage upload />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
