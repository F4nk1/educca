import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { Login } from '../pages/auth/Login';
import { CoordinatorHome } from '../pages/coordinator/CoordinatorHome';
import { VenuesList } from '../pages/coordinator/VenuesList';
import { WorkshopsList } from '../pages/coordinator/WorkshopsList';
import { WorkshopCreate } from '../pages/coordinator/WorkshopCreate';
import { UsersList } from '../pages/coordinator/UsersList';
import { SessionsList } from '../pages/coordinator/SessionsList';
import { GlobalAttendances } from '../pages/coordinator/GlobalAttendances';
import { TrainerQRPanel } from '../pages/trainer/TrainerQRPanel';
import { TrainerAttendances } from '../pages/trainer/TrainerAttendances';
import { MaterialsPage } from '../pages/trainer/MaterialsPage';
import { EvaluationsPage } from '../pages/trainer/EvaluationsPage';
import { VerifyCertificate } from '../pages/public/VerifyCertificate';
import { MyCertificates } from '../pages/student/MyCertificates';
import { MyMaterials } from '../pages/student/MyMaterials';
import { MyEvaluations } from '../pages/student/MyEvaluations';
import { useAuth } from '../hooks/useAuth';

const AdminGuard: React.FC = () => {
  const { isAdmin, isCoordinator, isTrainer } = useAuth();
  if (!isAdmin) {
    return (
      <Navigate
        to={
          isCoordinator
            ? '/coordinator'
            : isTrainer
              ? '/trainer/qr'
              : '/mi-portal/certificados'
        }
        replace
      />
    );
  }
  return <Outlet />;
};

const CoordinatorGuard: React.FC = () => {
  const { isCoordinator, isTrainer } = useAuth();
  if (!isCoordinator) {
    return <Navigate to={isTrainer ? '/trainer/qr' : '/mi-portal/certificados'} replace />;
  }
  return <Outlet />;
};

const TrainerGuard: React.FC = () => {
  const { isTrainer, isCoordinator } = useAuth();
  if (!isTrainer) {
    return <Navigate to={isCoordinator ? '/coordinator' : '/mi-portal/certificados'} replace />;
  }
  return <Outlet />;
};

export const AppRouter: React.FC = () => {
  const { user, isLoading, isCoordinator, isTrainer } = useAuth();

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
        }}
      >
        <div style={{ textAlign: 'center', color: '#176B53', fontWeight: 600 }}>
          <span>Iniciando plataforma EDUCCA Cusco...</span>
        </div>
      </div>
    );
  }

  const defaultRoute = isCoordinator
    ? '/coordinator'
    : isTrainer
      ? '/trainer/qr'
      : '/mi-portal/certificados';

  return (
    <BrowserRouter>
      <Routes>
        {/* Public certificate verification route (QR target) */}
        <Route path="/verificar/:codigo" element={<VerifyCertificate />} />

        {/* Auth Route (W01) */}
        <Route
          path="/login"
          element={user ? <Navigate to={defaultRoute} replace /> : <Login />}
        />

        {/* Protected Application Routes */}
        <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
          {/* Student / Participant Portal */}
          <Route path="/mi-portal/certificados" element={<MyCertificates />} />
          <Route path="/mi-portal/materiales" element={<MyMaterials />} />
          <Route path="/mi-portal/evaluaciones" element={<MyEvaluations />} />

          {/* Coordinator Routes (protected by CoordinatorGuard) */}
          <Route element={<CoordinatorGuard />}>
            <Route path="/coordinator" element={<CoordinatorHome />} />
            <Route path="/coordinator/venues" element={<VenuesList />} />
            <Route path="/coordinator/workshops" element={<WorkshopsList />} />
            <Route path="/coordinator/workshops/create" element={<WorkshopCreate />} />
            <Route path="/coordinator/sessions" element={<SessionsList />} />
            <Route path="/coordinator/attendances" element={<GlobalAttendances />} />
          </Route>

          {/* Admin-only Routes (protected by AdminGuard) */}
          <Route element={<AdminGuard />}>
            <Route path="/coordinator/users" element={<UsersList />} />
          </Route>

          {/* Trainer Routes (protected by TrainerGuard) */}
          <Route element={<TrainerGuard />}>
            <Route path="/trainer/qr" element={<TrainerQRPanel />} />
            <Route path="/trainer/attendances" element={<TrainerAttendances />} />
            <Route path="/trainer/materials" element={<MaterialsPage />} />
            <Route path="/trainer/evaluations" element={<EvaluationsPage />} />
          </Route>
        </Route>

        {/* Fallback route */}
        <Route
          path="*"
          element={<Navigate to={user ? defaultRoute : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
};
