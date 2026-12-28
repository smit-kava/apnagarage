import { useState } from 'react';
import { Alert, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Feedback, Page } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { serviceOrderApi } from '../../services/garageApi';
import {
  ORDER_STATUS_OPTIONS,
  type OrderData,
  type OrderStatus,
} from '../../types';

function OrderCard({ order }: { order: OrderData }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(order.status);

  const mutation = useMutation({
    mutationFn: () => serviceOrderApi.updateStatus(order.service_order_id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  return (
    <Paper sx={{ p: 2.5 }}>
      <Stack spacing={1.5}>
        <Typography fontWeight={700}>
          {order.full_name}
        </Typography>
        <Typography color="text.secondary">
          {order.registration_number} · {order.brand} {order.model}
        </Typography>
        {order.complaint && <Typography>{order.complaint}</Typography>}
        {order.bike_image && (
          <Box
            component="img"
            src={order.bike_image}
            alt={t('bikePhoto')}
            sx={{
              width: '100%',
              maxWidth: 240,
              maxHeight: 160,
              objectFit: 'cover',
              borderRadius: 2,
              border: 1,
              borderColor: 'divider',
            }}
          />
        )}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            select
            label={t('status')}
            value={status}
            onChange={(event) => setStatus(event.target.value as OrderStatus)}
          >
            {ORDER_STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            disabled={mutation.isPending || status === order.status}
            onClick={() => mutation.mutate()}
          >
            {t('update')}
          </Button>
          <Button
            component={Link}
            to={`/billing?orderId=${order.service_order_id}`}
            variant="contained"
          >
            {t('createInvoice')}
          </Button>
        </Stack>
        {mutation.isError && <Alert severity="error">{t('error')}</Alert>}
      </Stack>
    </Paper>
  );
}

export default function OrdersPage() {
  const { t } = useLanguage();
  const result = useQuery({
    queryKey: ['orders'],
    queryFn: serviceOrderApi.list,
  });

  return (
    <Page title="services">
      <Stack spacing={2}>
        <Button
          component={Link}
          to="/new"
          variant="contained"
          sx={{ alignSelf: 'flex-start' }}
        >
          {t('newService')}
        </Button>

        <Feedback
          loading={result.isLoading}
          error={result.isError}
          empty={result.isSuccess && result.data.length === 0}
        />

        {result.data?.map((order) => (
          <OrderCard key={order.service_order_id} order={order} />
        ))}
      </Stack>
    </Page>
  );
}
