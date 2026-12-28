import {
  AddCircleOutline,
  EventNoteOutlined,
  PeopleAltOutlined,
  ReceiptLongOutlined,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';
import { BookingQrCard } from '../../components/common/BookingQrCard';
import { AddCustomerCard, CustomerTable } from '../../components/common/CustomerSection';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { billingApi, bookingApi, customerApi } from '../../services/garageApi';

export function MechanicDashboard() {
  const w = useWorkshopText();
  const { t } = useLanguage();
  const { user } = useAuth();

  const customersQuery = useQuery({
    queryKey: ['customers', 'list'],
    queryFn: customerApi.list,
  });

  const bookingsQuery = useQuery({
    queryKey: ['bookings'],
    queryFn: bookingApi.listBookings,
  });

  const invoicesQuery = useQuery({
    queryKey: ['invoices'],
    queryFn: billingApi.listInvoices,
  });

  const customers = customersQuery.data ?? [];
  const bookings = bookingsQuery.data ?? [];
  const invoices = invoicesQuery.data ?? [];

  const summaryCards = [
    {
      label: t('customers'),
      value: customersQuery.isLoading ? '—' : customers.length,
      to: '/customers',
      icon: PeopleAltOutlined,
      color: '#365d93',
      bg: '#e8effa',
    },
    {
      label: t('bookings'),
      value: bookingsQuery.isLoading ? '—' : bookings.length,
      to: '/bookings',
      icon: EventNoteOutlined,
      color: '#685394',
      bg: '#f0eafa',
    },
    {
      label: t('billing'),
      value: invoicesQuery.isLoading ? '—' : invoices.length,
      to: '/billing',
      icon: ReceiptLongOutlined,
      color: '#216b60',
      bg: '#e4f2ed',
    },
  ];

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        gap={2}
      >
        <Box>
          <Typography fontSize={11} letterSpacing=".16em" fontWeight={800} color="primary.main">
            {w('mechanic').toUpperCase()}
          </Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, mt: 0.5 }}>
            {w('mechanicDashboard')}
          </Typography>
          <Typography color="text.secondary" mt={0.75}>
            {user?.fullName} · {w('mechanicWelcome')}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap">
          <Button component={Link} to="/book" variant="outlined">
            {t('publicBooking')}
          </Button>
          <Button
            component={Link}
            to="/new"
            variant="contained"
            startIcon={<AddCircleOutline />}
          >
            {t('newService')}
          </Button>
          <Button component={Link} to="/billing" variant="outlined">
            {t('createInvoice')}
          </Button>
        </Stack>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        {summaryCards.map(({ label, value, to, icon: Icon, color, bg }) => (
          <Card key={to} sx={{ borderRadius: 2.5 }}>
            <CardActionArea component={Link} to={to} sx={{ p: 2.5 }}>
              <Box
                sx={{
                  width: 43,
                  height: 43,
                  bgcolor: bg,
                  color,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Icon />
              </Box>
              <Typography sx={{ fontSize: 34, lineHeight: 1.2, fontWeight: 800, mt: 2 }}>
                {value}
              </Typography>
              <Typography color="text.secondary" fontSize={14} fontWeight={600}>
                {label}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>

      <BookingQrCard />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', xl: 'minmax(0, 1.6fr) minmax(320px, 1fr)' },
          gap: 2.5,
          alignItems: 'start',
        }}
      >
        <Stack spacing={2}>
          <Paper sx={{ p: 2.5, border: '1px solid #dce3e7', borderRadius: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography variant="h3">{t('myCustomers')}</Typography>
              <Button component={Link} to="/customers" size="small">
                {t('search')}
              </Button>
            </Stack>

            {customersQuery.isLoading && (
              <Box sx={{ pt: 2 }}>
                <CircularProgress size={26} aria-label={t('loading')} />
              </Box>
            )}

            {customersQuery.isError && (
              <Box sx={{ pt: 2 }}>
                <Alert severity="error">{t('error')}</Alert>
              </Box>
            )}

            {customersQuery.isSuccess && customers.length === 0 && (
              <Box sx={{ pt: 2 }}>
                <Alert severity="info">{t('empty')}</Alert>
              </Box>
            )}
          </Paper>

          <CustomerTable customers={customers} />
        </Stack>

        <AddCustomerCard isOwner={false} />
      </Box>
    </Stack>
  );
}
