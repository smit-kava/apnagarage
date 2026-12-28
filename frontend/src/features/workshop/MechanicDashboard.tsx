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
  Chip,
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
  const unpaidCount = invoices.filter((i) => !i.isFullyPaid).length;

  const summaryCards = [
    {
      label: t('customers'),
      value: customersQuery.isLoading ? '—' : customers.length,
      pill: `${customers.length} ${t('allCustomers').toLowerCase()}`,
      to: '/customers',
      icon: PeopleAltOutlined,
      iconColor: '#60a5fa',
      iconBg: 'rgba(59, 130, 246, 0.16)',
    },
    {
      label: t('bookings'),
      value: bookingsQuery.isLoading ? '—' : bookings.length,
      pill: bookings.length === 0 ? t('empty') : `${bookings.length} ${t('bookings').toLowerCase()}`,
      to: '/bookings',
      icon: EventNoteOutlined,
      iconColor: '#fbbf24',
      iconBg: 'rgba(245, 158, 11, 0.16)',
    },
    {
      label: t('billing'),
      value: invoicesQuery.isLoading ? '—' : invoices.length,
      pill: unpaidCount === 0 ? t('paid') : `${unpaidCount} ${t('balance')}`,
      to: '/billing',
      icon: ReceiptLongOutlined,
      iconColor: '#34d399',
      iconBg: 'rgba(16, 185, 129, 0.16)',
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
          <Typography
            fontSize={11}
            letterSpacing=".16em"
            fontWeight={800}
            color="primary.main"
          >
            {w('mechanic').toUpperCase()}
          </Typography>
          <Typography
            variant="h1"
            sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' }, mt: 0.5 }}
          >
            {w('mechanicDashboard')}
          </Typography>
          <Typography color="text.secondary" mt={0.75}>
            {user?.fullName} · {w('mechanicWelcome')}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
          <Button
            component={Link}
            to="/book"
            variant="outlined"
            startIcon={<EventNoteOutlined />}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
          >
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
          <Button
            component={Link}
            to="/billing?tab=create"
            variant="outlined"
            startIcon={<ReceiptLongOutlined />}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
          >
            {t('createInvoice')}
          </Button>
        </Stack>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        {summaryCards.map(({ label, value, pill, to, icon: Icon, iconColor, iconBg }) => (
          <Card key={to} sx={{ borderRadius: 2.5 }}>
            <CardActionArea component={Link} to={to} sx={{ p: 2.5 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  bgcolor: iconBg,
                  color: iconColor,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Icon fontSize="small" />
              </Box>

              <Stack
                direction="row"
                alignItems="flex-end"
                justifyContent="space-between"
                gap={1}
                mt={2}
              >
                <Box>
                  <Typography sx={{ fontSize: 32, lineHeight: 1.15, fontWeight: 800 }}>
                    {value}
                  </Typography>
                  <Typography color="text.secondary" fontSize={14} fontWeight={600} mt={0.25}>
                    {label}
                  </Typography>
                </Box>

                <Chip
                  size="small"
                  variant="outlined"
                  label={pill}
                  sx={{ borderColor: 'divider', color: 'text.secondary' }}
                />
              </Stack>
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
          <Paper sx={{ p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2.5 }}>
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
