import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, Link } from 'react-router-dom';
import { Button, CircularProgress, Stack, Typography } from '@mui/material';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../../i18n/LanguageProvider';
import { WorkshopPage } from '../../features/workshop/WorkshopPage';
import DirectoryPage from '../../features/workshop/DirectoryPage';
import DirectoryFormPage from '../../features/workshop/DirectoryFormPage';

const Login = lazy(() => import('../../features/auth/LoginPage'));
const Customers = lazy(() => import('../../features/customers/CustomersPage'));
const NewService = lazy(() => import('../../features/services/NewServicePage'));
const Orders = lazy(() => import('../../features/services/OrdersPage'));
const Booking = lazy(() => import('../../features/bookings/BookingPage'));
const Bookings = lazy(() => import('../../features/bookings/BookingsPage'));
const Billing = lazy(() => import('../../features/billing/BillingPage'));

function Protected({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return user?.role === 'OWNER' ? children : <Navigate to="/" replace />;
}

function NotFound() {
  const { t } = useLanguage();
  return (
    <Stack spacing={2}>
      <Typography variant="h2">{t('notFound')}</Typography>
      <Button component={Link} to="/">
        {t('home')}
      </Button>
    </Stack>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<CircularProgress />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Protected><WorkshopPage /></Protected>} />
          <Route path="login" element={<Login />} />
          <Route path="users" element={<AdminOnly><DirectoryPage /></AdminOnly>} />
          <Route path="users/new" element={<AdminOnly><DirectoryFormPage /></AdminOnly>} />
          <Route path="users/:kind/:id/edit" element={<AdminOnly><DirectoryFormPage /></AdminOnly>} />
          <Route path="workshop/mechanics" element={<AdminOnly><WorkshopPage section="mechanics" /></AdminOnly>} />
          <Route path="workshop/machines" element={<AdminOnly><WorkshopPage section="machines" /></AdminOnly>} />
          <Route path="workshop/jobs" element={<AdminOnly><WorkshopPage section="jobs" /></AdminOnly>} />
          <Route path="book" element={<Booking />} />
          <Route path="customers" element={<Protected><Customers /></Protected>} />
          <Route path="new" element={<Protected><NewService /></Protected>} />
          <Route path="work" element={<Protected><Orders /></Protected>} />
          <Route path="bookings" element={<Protected><Bookings /></Protected>} />
          <Route path="billing" element={<Protected><Billing /></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
