import { useEffect, useState } from 'react';
import { LocalShippingOutlined, Print } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { FormSelectField, FormTextField } from '../../components/common/FormFields';
import { Feedback, Page, SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { resources } from '../../i18n/resources';
import { getApiErrorMessage } from '../../services/api';
import { billingApi, serviceOrderApi } from '../../services/garageApi';
import {
  InvoiceModel,
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from '../../types';

type CreateInvoiceForm = {
  order: string;
  description: string;
  quantity: string;
  price: string;
  discount: string;
};

type RecordPaymentForm = {
  invoice: string;
  amount: string;
  method: PaymentMethod;
};

const INVOICE_DEFAULTS: CreateInvoiceForm = {
  order: '',
  description: '',
  quantity: '1',
  price: '',
  discount: '0',
};

const PAYMENT_DEFAULTS: RecordPaymentForm = {
  invoice: '',
  amount: '',
  method: 'CASH',
};

export default function BillingPage() {
  const { t } = useLanguage();
  const gu = resources.gu;
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId') || '';
  const [printInvoice, setPrintInvoice] = useState<InvoiceModel | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['invoices'],
    queryFn: billingApi.listInvoices,
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: serviceOrderApi.list,
  });

  const invoiceForm = useForm<CreateInvoiceForm>({
    defaultValues: {
      ...INVOICE_DEFAULTS,
      order: preselectedOrderId,
    },
    mode: 'onBlur',
  });

  const paymentForm = useForm<RecordPaymentForm>({
    defaultValues: PAYMENT_DEFAULTS,
    mode: 'onBlur',
  });

  useEffect(() => {
    if (preselectedOrderId) {
      invoiceForm.setValue('order', preselectedOrderId);
    }
  }, [preselectedOrderId, invoiceForm]);

  const selectedInvoiceId = paymentForm.watch('invoice');
  useEffect(() => {
    if (!selectedInvoiceId || !invoicesQuery.data) return;
    const match = invoicesQuery.data.find(
      (inv) => String(inv.invoice_id) === selectedInvoiceId
    );
    if (match && match.remainingBalance > 0) {
      paymentForm.setValue('amount', String(match.remainingBalance));
    }
  }, [selectedInvoiceId, invoicesQuery.data, paymentForm]);

  const createInvoiceMutation = useMutation({
    mutationFn: (values: CreateInvoiceForm) =>
      billingApi.createInvoice({
        serviceOrderId: Number(values.order),
        discount: Number(values.discount || 0),
        items: [
          {
            description: values.description.trim(),
            quantity: Number(values.quantity),
            unitPrice: Number(values.price),
          },
        ],
      }),
    onSuccess: async () => {
      invoiceForm.reset(INVOICE_DEFAULTS);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const recordPaymentMutation = useMutation({
    mutationFn: (values: RecordPaymentForm) =>
      billingApi.recordPayment(Number(values.invoice), {
        amount: Number(values.amount),
        paymentMethod: values.method,
      }),
    onSuccess: async () => {
      paymentForm.reset(PAYMENT_DEFAULTS);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const deliverBikeMutation = useMutation({
    mutationFn: (serviceOrderId: number) =>
      serviceOrderApi.updateStatus(serviceOrderId, 'DELIVERED'),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const orderOptions = (ordersQuery.data ?? []).map((order) => ({
    value: String(order.service_order_id),
    label: `#${order.service_order_id} · ${order.full_name} (${order.registration_number})`,
  }));

  const unpaidInvoiceOptions = (invoicesQuery.data ?? [])
    .filter((invoice) => !invoice.isFullyPaid)
    .map((invoice) => ({
      value: String(invoice.invoice_id),
      label: `${invoice.invoice_number} · ${invoice.customer_name || ''} · ${t('balance')}: ₹${invoice.balance}`,
    }));

  const paymentOptions = PAYMENT_METHOD_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <Page title="billing">
      <Stack spacing={2.5}>
        <Feedback
          loading={invoicesQuery.isLoading}
          error={invoicesQuery.isError}
          empty={invoicesQuery.isSuccess && invoicesQuery.data.length === 0}
        />

        {invoicesQuery.data?.map((invoice) => {
          const isDelivered = invoice.order_status === 'DELIVERED';
          const isReady = invoice.isReadyForDelivery;

          return (
            <Paper key={invoice.invoice_id} sx={{ p: 2.5 }}>
              <Stack spacing={1.25}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Typography fontWeight={700}>
                    {invoice.invoice_number}
                    {invoice.customer_name ? ` · ${invoice.customer_name}` : ''}
                    {invoice.registration_number
                      ? ` (${invoice.registration_number})`
                      : ''}
                  </Typography>

                  {invoice.order_status && (
                    <Chip
                      size="small"
                      color={
                        isDelivered
                          ? 'success'
                          : isReady
                            ? 'primary'
                            : 'default'
                      }
                      label={
                        isDelivered
                          ? t('delivered')
                          : isReady
                            ? t('readyForDelivery')
                            : invoice.order_status
                      }
                    />
                  )}
                </Stack>

                {invoice.customer_mobile && (
                  <Typography variant="body2" color="text.secondary">
                    {t('mobile')}: {invoice.customer_mobile}
                    {invoice.vehicle_brand || invoice.vehicle_model
                      ? ` · ${invoice.vehicle_brand || ''} ${invoice.vehicle_model || ''}`
                      : ''}
                  </Typography>
                )}

                <Typography>
                  {t('total')}: ₹{invoice.total} · {t('paid')}: ₹{invoice.paid} ·{' '}
                  {t('balance')}: ₹{invoice.balance}
                </Typography>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Print />}
                    onClick={() => setPrintInvoice(invoice)}
                  >
                    {t('printInvoice')}
                  </Button>

                  {isReady && invoice.service_order_id && (
                    <Button
                      variant="contained"
                      size="small"
                      color="success"
                      startIcon={<LocalShippingOutlined />}
                      disabled={deliverBikeMutation.isPending}
                      onClick={() =>
                        deliverBikeMutation.mutate(invoice.service_order_id!)
                      }
                    >
                      {t('markDelivered')}
                    </Button>
                  )}
                </Stack>
              </Stack>
            </Paper>
          );
        })}

        <Paper
          component="form"
          noValidate
          onSubmit={invoiceForm.handleSubmit((values) => {
            createInvoiceMutation.reset();
            createInvoiceMutation.mutate(values);
          })}
          sx={{ p: 3 }}
        >
          <Stack spacing={2}>
            <Typography variant="h3">{t('createInvoice')}</Typography>

            <FormSelectField
              name="order"
              control={invoiceForm.control}
              required
              label={t('selectOrder')}
              emptyLabel={t('selectOrder')}
              options={orderOptions}
              rules={{
                validate: (value) => Number(value) >= 1 || t('selectOrder'),
              }}
            />

            <FormTextField
              name="description"
              control={invoiceForm.control}
              required
              label={t('description')}
              inputProps={{ maxLength: 200 }}
              rules={{
              