import { Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { BookingQrCard } from '../../components/common/BookingQrCard';
import { Feedback, Page } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { bookingApi } from '../../services/garageApi';

export default function BookingsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const result = useQuery({
    queryKey: ['bookings'],
    queryFn: bookingApi.listBookings,
  });

  return (
    <Page title="bookings">
      <Stack spacing={2.5}>
        <BookingQrCard />

        <Feedback
          loading={result.isLoading}
          error={result.isError}
          empty={result.isSuccess && result.data.length === 0}
        />

        {result.data?.map((booking) => {
          const isPendingOtp = booking.isPendingOtp;
          const preferredDate = booking.formattedPreferredDate;

          return (
            <Paper key={booking.booking_id} sx={{ p: 2.5 }}>
              <Stack spacing={1.25}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Typography fontWeight={700}>
                    #{booking.booking_id} · {booking.customer_name}
                  </Typography>
                  <Chip
                    size="small"
                    color={
                      isPendingOtp
                        ? 'warning'
                        : booking.otp_verified
                          ? 'success'
                          : 'default'
                    }
                    label={
                      isPendingOtp
                        ? t('pendingOtp')
                        : booking.otp_verified
                          ? `${booking.status} · ${t('verified')}`
                          : booking.status
                    }
                  />
                </Stack>

                <Typography color="text.secondary">
                  {booking.customer_mobile}
                  {booking.vehicle_registration
                    ? ` · ${booking.vehicle_registration}`
                    : ''}
                  {booking.vehicle_type ? ` · ${booking.vehicle_type}` : ''}
                </Typography>

                {preferredDate && (
                  <Typography variant="body2" color="text.secondary">
                    {t('preferredDate')}: {preferredDate}
                  </Typography>
                )}

                {booking.complaint && (
                  <Typography variant="body2">{booking.complaint}</Typography>
                )}

                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() =>
                      navigate('/new', {
                        state: {
                          bookingId: booking.booking_id,
                          name: booking.customer_name,
                          mobile: booking.customer_mobile,
                          registration: booking.vehicle_registration,
                          type: booking.vehicle_type || 'BIKE',
                          complaint: booking.complaint || '',
                        },
                      })
                    }
                  >
                    {t('startService')}
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          );
        })}
      </Stack>
    </Page>
  );
}
